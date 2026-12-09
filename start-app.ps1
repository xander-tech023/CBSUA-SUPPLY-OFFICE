$ErrorActionPreference = 'Stop'

function Set-InitialAccountPassword {
  param(
    [string]$EnvironmentVariable,
    [string]$AccountRole
  )

  while ($true) {
    $securePassword = Read-Host "Set initial $AccountRole login password (12-64 characters, letters and numbers)" -AsSecureString
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    try {
      $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    } finally {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }

    $valid = $password.Length -ge 12 -and $password.Length -le 64 `
      -and [Text.Encoding]::UTF8.GetByteCount($password) -le 72 `
      -and [regex]::IsMatch($password, '[A-Za-z]') `
      -and [regex]::IsMatch($password, '[0-9]')
    if ($valid) {
      [Environment]::SetEnvironmentVariable($EnvironmentVariable, $password, 'Process')
      $password = $null
      return
    }
    $password = $null
    Write-Host 'Password does not meet the requirements. Please try again.'
  }
}

$repositoryRoot = $PSScriptRoot
$frontendRoot = Join-Path $repositoryRoot 'vite-cbsua_supply_office'
if (-not (Test-Path (Join-Path $repositoryRoot 'node_modules'))) {
  throw 'Root dependencies are missing. Run npm install from the repository root first.'
}
$hasFrontendDependencies = (Test-Path (Join-Path $frontendRoot 'node_modules')) `
  -or (Test-Path (Join-Path $repositoryRoot 'node_modules\vite'))
if (-not $hasFrontendDependencies) {
  throw 'Frontend dependencies are missing. Run npm install from the repository root first.'
}

$null = Get-Command npm.cmd -ErrorAction Stop
$activeApiListeners = @(Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue)
if ($activeApiListeners.Count -gt 0) {
  $ownerIds = @($activeApiListeners | Select-Object -ExpandProperty OwningProcess -Unique)
  $ownerIdList = $ownerIds -join ', '
  $restartChoice = Read-Host "Port 3001 is already in use by process ID(s) $ownerIdList. Stop them and continue? (y/N)"
  if ($restartChoice -notmatch '^(y|yes)$') {
    throw "Port 3001 is still in use. Stop the existing server, then run npm start again."
  }

  foreach ($ownerId in $ownerIds) {
    if (Get-Process -Id $ownerId -ErrorAction SilentlyContinue) {
      Stop-Process -Id $ownerId -ErrorAction Stop
    }
  }

  $portReleased = $false
  for ($attempt = 0; $attempt -lt 10; $attempt++) {
    if (@(Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue).Count -eq 0) {
      $portReleased = $true
      break
    }
    Start-Sleep -Seconds 1
  }
  if (-not $portReleased) {
    throw 'Port 3001 is still in use after stopping the existing process. Stop the remaining listener and try again.'
  }
}

Write-Host 'Building the application and Express API...'
& npm.cmd --prefix $repositoryRoot run build
if ($LASTEXITCODE -ne 0) {
  throw 'The frontend build failed. Fix the build errors before starting the API.'
}

$databaseUrlConfigured = ![string]::IsNullOrWhiteSpace($env:DATABASE_URL)
if (-not $databaseUrlConfigured) {
  $environmentFile = Join-Path $repositoryRoot '.env'
  if (Test-Path $environmentFile) {
    $databaseUrlConfigured = Select-String -Path $environmentFile `
      -Pattern '^\s*DATABASE_URL\s*=\s*\S{3,}' -Quiet
  }
}

if (-not $databaseUrlConfigured) {
  $mysqlUser = Read-Host 'MariaDB username [root]'
  if ([string]::IsNullOrWhiteSpace($mysqlUser)) {
    $mysqlUser = 'root'
  }
  $mysqlPassword = Read-Host 'MySQL password (leave blank only if the account has no password)' -AsSecureString
  $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($mysqlPassword)
  try {
    $env:DB_HOST = '127.0.0.1'
    $env:DB_PORT = '3306'
    $env:DB_NAME = 'cbsua_supply_office'
    $env:DB_USER = $mysqlUser
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    $env:DB_PASSWORD_CONFIGURED = '1'
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  }
} else {
  Write-Host 'Using the configured DATABASE_URL for the database connection.'
}
$env:PORT = '3001'

Write-Host 'Checking the configured MySQL database connection...'
$connectionCheckOutput = & node (Join-Path $repositoryRoot 'server-dist\database\check-connection.js') 2>&1
$connectionCheckExitCode = $LASTEXITCODE
if ($connectionCheckExitCode -ne 0) {
  $connectionCheckOutput | ForEach-Object { Write-Host $_ }
  throw 'MySQL connection check failed. Verify the database URL or DB_* settings and confirm the database is reachable.'
}
$connectionInfo = ($connectionCheckOutput | Out-String) | ConvertFrom-Json
Write-Host "Connected to MySQL at $($connectionInfo.host):$($connectionInfo.port)/$($connectionInfo.database)."
if ($connectionInfo.adminPasswordRequired) {
  Set-InitialAccountPassword -EnvironmentVariable 'ADMIN_PASSWORD' -AccountRole 'admin'
}
if ($connectionInfo.staffPasswordRequired) {
  Set-InitialAccountPassword -EnvironmentVariable 'STAFF_PASSWORD' -AccountRole 'staff'
}

$apiProcess = Start-Process -FilePath $env:ComSpec -ArgumentList @('/c', 'npm.cmd run api') `
  -WorkingDirectory $repositoryRoot -PassThru -NoNewWindow
$apiReady = $false
for ($attempt = 0; $attempt -lt 45; $attempt++) {
  $apiProcess.Refresh()
  if ($apiProcess.HasExited) {
    throw 'The API stopped before becoming ready. Check the API console for the MySQL connection error.'
  }
  try {
    $health = Invoke-RestMethod -Uri 'http://127.0.0.1:3001/api/health' -TimeoutSec 2
    if ($health.status -eq 'ok' -and $health.database -eq 'connected') {
      $recordsApiReady = $false
      try {
        $null = Invoke-WebRequest -Uri 'http://127.0.0.1:3001/api/records' -UseBasicParsing -TimeoutSec 2
      } catch {
        $recordsResponse = $_.Exception.Response
        $recordsApiReady = $recordsResponse `
          -and [int]$recordsResponse.StatusCode -eq 401 `
          -and $recordsResponse.ContentType -like 'application/json*'
      }
      $applicationPage = Invoke-WebRequest -Uri 'http://127.0.0.1:3001/' -UseBasicParsing -TimeoutSec 2
      if ($recordsApiReady -and $applicationPage.StatusCode -eq 200) {
        $apiReady = $true
        break
      }
    }
  } catch {
    Start-Sleep -Seconds 1
  }
}
if (-not $apiReady) {
  throw 'The API did not confirm database access, the records endpoint, and the frontend within 45 seconds. Check the API console, MariaDB Server, and frontend build.'
}

$env:DB_PASSWORD = $null
$env:DB_PASSWORD_CONFIGURED = $null
$env:ADMIN_PASSWORD = $null
$env:STAFF_PASSWORD = $null

Write-Host 'MySQL connected and the application API is running.'
Write-Host 'Open locally: http://127.0.0.1:3001/'
$networkInterfaces = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() |
  Where-Object {
    $_.OperationalStatus -eq [System.Net.NetworkInformation.OperationalStatus]::Up -and
    $_.NetworkInterfaceType -ne [System.Net.NetworkInformation.NetworkInterfaceType]::Loopback
  }
$preferredInterfaces = $networkInterfaces |
  Where-Object {
    $_.NetworkInterfaceType -eq [System.Net.NetworkInformation.NetworkInterfaceType]::Ethernet -or
    $_.NetworkInterfaceType -eq [System.Net.NetworkInformation.NetworkInterfaceType]::Wireless80211
  }
if ($preferredInterfaces) {
  $networkInterfaces = $preferredInterfaces
}
$addresses = $networkInterfaces |
  ForEach-Object { $_.GetIPProperties().UnicastAddresses } |
  Where-Object {
    $_.Address.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork
  } |
  ForEach-Object { $_.Address.IPAddressToString } |
  Where-Object { $_ -notmatch '^(127|169\.254)\.' }
$lanAddress = $addresses |
  Where-Object { $_ -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)' } |
  Select-Object -First 1
if (-not $lanAddress) {
  $lanAddress = $addresses | Select-Object -First 1
}
if ($lanAddress) {
  Write-Host "On another device on the same network: http://${lanAddress}:3001/"
} else {
  Write-Host 'No LAN IPv4 address was detected. Set up a reachable network address before connecting another device.'
}
Write-Host 'Allow the app through Windows Firewall on a trusted private network if prompted.'
Write-Host 'Close the API console window to stop the app.'
Start-Process 'http://127.0.0.1:3001/'
