param(
  [string]$HostName = '127.0.0.1',
  [int]$Port = 3306,
  [string]$RootUser = 'root'
)

$ErrorActionPreference = 'Stop'

function Read-StrongPassword([string]$Prompt) {
  while ($true) {
    $secure = Read-Host $Prompt -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
      $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    } finally {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
    $valid = $password.Length -ge 12 -and $password.Length -le 64 `
      -and [Text.Encoding]::UTF8.GetByteCount($password) -le 72 `
      -and [regex]::IsMatch($password, '[A-Za-z]') `
      -and [regex]::IsMatch($password, '[0-9]')
    if ($valid) { return $password }
    $password = $null
    Write-Host 'Password must be 12-64 characters and contain a letter and a number.'
  }
}

$adminPassword = Read-StrongPassword 'New cbsua_admin database password'
$staffPassword = Read-StrongPassword 'New cbsua_staff database password'
$endUserPassword = Read-StrongPassword 'New cbsua_user database password'

function EscapeSqlLiteral([string]$Value) {
  return $Value.Replace('\', '\\').Replace("'", "''")
}

$escapedAdminPassword = EscapeSqlLiteral $adminPassword
$escapedStaffPassword = EscapeSqlLiteral $staffPassword
$escapedEndUserPassword = EscapeSqlLiteral $endUserPassword
$securitySqlPath = (Resolve-Path (Join-Path $PSScriptRoot '..\database\security.sql')).Path

$sql = @"
SET @admin_password = '$escapedAdminPassword';
SET @staff_password = '$escapedStaffPassword';
SET @end_user_password = '$escapedEndUserPassword';
SOURCE $securitySqlPath;
"@

$mysql = Get-Command mysql.exe -ErrorAction Stop
$environmentPassword = Read-Host "Password for MySQL administrator '$RootUser'" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($environmentPassword)
try {
  $rootPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  $env:MYSQL_PWD = $rootPassword
  $sql | & $mysql.Source `
    --host=$HostName `
    --port=$Port `
    --user=$RootUser `
    --database=cbsua_supply_office
  if ($LASTEXITCODE -ne 0) { throw 'Database security configuration failed.' }
} finally {
  Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
  $rootPassword = $null
  $adminPassword = $null
  $staffPassword = $null
  $endUserPassword = $null
}

Write-Host 'Database accounts and role grants configured.'
