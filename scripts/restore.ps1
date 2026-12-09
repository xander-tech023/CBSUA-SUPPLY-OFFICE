param(
  [Parameter(Mandatory)]
  [string]$FullBackup,
  [string]$HostName = '127.0.0.1',
  [int]$Port = 3306,
  [string]$Database = 'cbsua_supply_office',
  [string]$UserName = 'root'
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $FullBackup)) {
  throw "Backup file not found: $FullBackup"
}

$securePassword = Read-Host "Password for database user '$UserName'" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  $env:MYSQL_PWD = $password
  $mysql = Get-Command mysql.exe -ErrorAction Stop

  & $mysql.Source --host=$HostName --port=$Port --user=$UserName `
    --execute="CREATE DATABASE IF NOT EXISTS ``$Database`` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
  if ($LASTEXITCODE -ne 0) { throw 'Could not create the restore database.' }

  $sqlFile = [IO.Path]::Combine([IO.Path]::GetTempPath(),
    "cbsua_restore_$([Guid]::NewGuid().ToString('N')).sql")
  $inputStream = [IO.File]::OpenRead($FullBackup)
  $gzipStream = [IO.Compression.GZipStream]::new(
    $inputStream,
    [IO.Compression.CompressionMode]::Decompress
  )
  $outputStream = [IO.File]::Create($sqlFile)
  try {
    $gzipStream.CopyTo($outputStream)
  } finally {
    $outputStream.Dispose()
    $gzipStream.Dispose()
    $inputStream.Dispose()
  }

  Get-Content -LiteralPath $sqlFile -Raw |
    & $mysql.Source --host=$HostName --port=$Port --user=$UserName --database=$Database
  if ($LASTEXITCODE -ne 0) { throw 'Full backup restore failed.' }

  Write-Host "Restore completed from $FullBackup"
  Write-Host 'Verify tables, procedures, inventory totals, and run application smoke tests.'
} finally {
  if ($sqlFile -and (Test-Path -LiteralPath $sqlFile)) {
    Remove-Item -LiteralPath $sqlFile -Force
  }
  Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
  $password = $null
}
