param(
  [ValidateSet('Full', 'BinaryLogs')]
  [string]$Mode = 'Full',
  [string]$HostName = '127.0.0.1',
  [int]$Port = 3306,
  [string]$Database = 'cbsua_supply_office',
  [string]$UserName = 'cbsua_admin',
  [string]$BackupDirectory = "$PSScriptRoot\..\backups",
  [string]$BinaryLogDirectory,
  [int]$RetentionHours = 24
)

$ErrorActionPreference = 'Stop'

$securePassword = Read-Host "Password for database user '$UserName'" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  $env:MYSQL_PWD = $password

  $mysqldump = Get-Command mysqldump.exe -ErrorAction Stop
  $mysql = Get-Command mysql.exe -ErrorAction Stop
  New-Item -ItemType Directory -Force -Path $BackupDirectory | Out-Null
  $timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'

  if ($Mode -eq 'Full') {
    $fullDirectory = Join-Path $BackupDirectory 'daily'
    New-Item -ItemType Directory -Force -Path $fullDirectory | Out-Null
    $sqlFile = Join-Path $fullDirectory "$Database`_$timestamp.sql"
    $gzipFile = "$sqlFile.gz"

    & $mysqldump.Source --host=$HostName --port=$Port --user=$UserName `
      --single-transaction --routines --triggers --events --databases $Database |
      Set-Content -Path $sqlFile -Encoding UTF8
    if ($LASTEXITCODE -ne 0) { throw 'mysqldump failed.' }

    $inputStream = [IO.File]::OpenRead($sqlFile)
    $outputStream = [IO.File]::Create($gzipFile)
    $gzipStream = [IO.Compression.GZipStream]::new(
      $outputStream,
      [IO.Compression.CompressionLevel]::Optimal
    )
    try {
      $inputStream.CopyTo($gzipStream)
    } finally {
      $gzipStream.Dispose()
      $outputStream.Dispose()
      $inputStream.Dispose()
    }
    Remove-Item -LiteralPath $sqlFile

    Get-ChildItem $fullDirectory -Filter '*.sql.gz' |
      Sort-Object LastWriteTime -Descending |
      Select-Object -Skip 7 |
      Remove-Item -Force
    Write-Host "Full backup created: $gzipFile"
  } else {
    if ([string]::IsNullOrWhiteSpace($BinaryLogDirectory)) {
      throw 'BinaryLogDirectory is required for binary-log backups.'
    }
    New-Item -ItemType Directory -Force -Path $BinaryLogDirectory | Out-Null
    & $mysql.Source --host=$HostName --port=$Port --user=$UserName `
      --execute='FLUSH BINARY LOGS'
    if ($LASTEXITCODE -ne 0) { throw 'Could not flush MySQL binary logs.' }

    $archiveDirectory = Join-Path $BackupDirectory 'binlogs'
    New-Item -ItemType Directory -Force -Path $archiveDirectory | Out-Null
    Get-ChildItem $BinaryLogDirectory -File |
      Where-Object { $_.Name -match '.*\.\d+$' -and $_.LastWriteTime -ge (Get-Date).AddHours(-$RetentionHours) } |
      Copy-Item -Destination $archiveDirectory -Force

    Get-ChildItem $archiveDirectory -File |
      Where-Object { $_.LastWriteTime -lt (Get-Date).AddHours(-$RetentionHours) } |
      Remove-Item -Force
    Write-Host "Hourly binary-log archive updated: $archiveDirectory"
  }
} finally {
  Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
  $password = $null
}
