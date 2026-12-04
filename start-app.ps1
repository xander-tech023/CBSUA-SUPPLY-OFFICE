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
if (-not (Test-Path (Join-Path $frontendRoot 'node_modules'))) {
  throw 'Frontend dependencies are missing. Run npm --prefix vite-cbsua_supply_office install first.'
}

$null = Get-Command npm.cmd -ErrorAction Stop
$mysqlUser = Read-Host 'MySQL username [root]'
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
  $env:PORT = '3001'
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
}

Write-Host 'Checking the MySQL Workbench server connection...'
$connectionCheckOutput = & node (Join-Path $repositoryRoot 'database\check-connection.js') 2>&1
$connectionCheckExitCode = $LASTEXITCODE
if ($connectionCheckExitCode -ne 0) {
  $connectionCheckOutput | ForEach-Object { Write-Host $_ }
  throw 'MySQL connection check failed. Verify the Workbench username/password and database access.'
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
      $apiReady = $true
      break
    }
  } catch {
    Start-Sleep -Seconds 1
  }
}
if (-not $apiReady) {
  throw 'The API did not confirm a database connection within 45 seconds. Check the API console and MySQL Server.'
}

$env:DB_PASSWORD = $null
$env:DB_PASSWORD_CONFIGURED = $null
$env:ADMIN_PASSWORD = $null
$env:STAFF_PASSWORD = $null
$viteProcess = Start-Process -FilePath $env:ComSpec `
  -ArgumentList @('/c', 'npm.cmd --prefix vite-cbsua_supply_office run dev -- --host 127.0.0.1 --port 5173 --strictPort') `
  -WorkingDirectory $repositoryRoot -PassThru
$viteReady = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
  $viteProcess.Refresh()
  if ($viteProcess.HasExited) {
    throw 'The Vite server stopped before becoming ready. Check the Vite console.'
  }
  try {
    $null = Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 2
    $viteReady = $true
    break
  } catch {
    Start-Sleep -Seconds 1
  }
}
if (-not $viteReady) {
  throw 'Vite did not become ready within 30 seconds. Check the Vite console.'
}

Write-Host 'MySQL database connected and both app servers are running.'
Write-Host 'Open http://127.0.0.1:5173/ in your browser.'
Write-Host 'Close the API and Vite console windows to stop the app.'
Start-Process 'http://127.0.0.1:5173/'
