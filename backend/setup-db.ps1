# BizRescue — One-Step MySQL Database Setup Script
$ErrorActionPreference = "Stop"

$mysqlPaths = @(
  "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe",
  "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
  "C:\xampp\mysql\bin\mysql.exe"
)

$mysql = $mysqlPaths | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $mysql) {
  $cmd = Get-Command mysql -ErrorAction SilentlyContinue
  if ($cmd) { $mysql = $cmd.Source }
}

if (-not $mysql) {
  Write-Error "MySQL client not found. Please install MySQL Server 8.x first."
  exit 1
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$schemaSql = Get-Content (Join-Path $scriptDir "src\main\resources\schema.sql") -Raw
$seedSql   = Get-Content (Join-Path $scriptDir "src\main\resources\seed.sql") -Raw
$combined  = "$schemaSql`n$seedSql`nUSE bizrescue;`nSHOW TABLES;"

Write-Host "Using MySQL: $mysql" -ForegroundColor Cyan
Write-Host "Creating 'bizrescue' database, 10 tables & loading seed data..." -ForegroundColor Yellow
Write-Host "(Enter your MySQL root password when prompted)" -ForegroundColor Gray

$combined | & $mysql -u root -p

if ($LASTEXITCODE -ne 0) {
  Write-Error "Database setup failed. Make sure MySQL Server 8.4 service is running and password is correct."
  exit $LASTEXITCODE
}

Write-Host "`nSUCCESS! BizRescue MySQL database & tables are created!" -ForegroundColor Green
