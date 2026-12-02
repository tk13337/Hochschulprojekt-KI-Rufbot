<#
.SYNOPSIS
  Richtet die Online-Datenbank (Neon PostgreSQL) einmalig ein: Tabellen anlegen + Testdaten laden.

.DESCRIPTION
  Liest REMOTE_DATABASE_URL aus der .env im Projektordner (direkter oder gepoolter Neon-String).
  Ein gepoolter String wird automatisch in den direkten umgewandelt, denn Migrationen sollen laut
  Neon nicht über den Pooler laufen. Der Wert wird nur für diesen Prozess gesetzt und nicht ausgegeben.

  Das Admin-Passwort für die Online-Version wird zufällig erzeugt und in
  backend\.local_admin_password.txt gespeichert (nicht im Git).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\init_remote_db.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env'

$line = Select-String -Path $envFile -Pattern '^\s*REMOTE_DATABASE_URL\s*=' | Select-Object -First 1
if (-not $line) { throw 'REMOTE_DATABASE_URL fehlt in der .env.' }
$url = ($line.Line -split '=', 2)[1].Trim().Trim('"').Trim("'")
if (-not $url.StartsWith('postgres')) { throw 'REMOTE_DATABASE_URL muss mit postgresql:// beginnen.' }
# Migrationen laufen laut Neon über die direkte Verbindung. Der direkte Hostname ist der
# gepoolte ohne "-pooler" (https://neon.com/docs/connect/connection-pooling).
if ($url -match '-pooler\.') {
    $url = $url -replace '-pooler\.', '.'
    Write-Host 'Hinweis: gepoolter String erkannt – für die Einrichtung wird die direkte Verbindung verwendet.'
}

$python = Join-Path $root 'backend\.venv\Scripts\python.exe'
$alembic = Join-Path $root 'backend\.venv\Scripts\alembic.exe'

Push-Location (Join-Path $root 'backend')
try {
    $env:DATABASE_URL = $url
    $env:ADMIN_PASSWORD = ''          # immer ein neues Zufallspasswort für die Online-Version
    Write-Host '1/2 Tabellen anlegen (alembic upgrade head) ...'
    & $alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw 'Migration fehlgeschlagen.' }
    Write-Host '2/2 Testdaten NordWerk laden ...'
    & $python -m app.seed
    if ($LASTEXITCODE -ne 0) { throw 'Seeding fehlgeschlagen.' }
    Write-Host 'Fertig. Online-Datenbank ist eingerichtet.'
}
finally {
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
    Pop-Location
}
