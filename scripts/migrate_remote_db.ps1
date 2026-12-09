<#
.SYNOPSIS
  Bringt das Schema der Online-Datenbank (Neon) auf den neuesten Stand – ohne Testdaten zu laden.

.DESCRIPTION
  Für Updates nach der Ersteinrichtung (init_remote_db.ps1). Liest REMOTE_DATABASE_URL aus der .env,
  nutzt die direkte (nicht gepoolte) Verbindung und führt nur "alembic upgrade head" aus.
  Der Verbindungs-String wird nicht ausgegeben und nur für diesen Prozess gesetzt.
  Migrationen sind additiv (neue Tabellen/Spalten); bestehende Daten bleiben erhalten.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\migrate_remote_db.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$line = Select-String -Path (Join-Path $root '.env') -Pattern '^\s*REMOTE_DATABASE_URL\s*=' | Select-Object -First 1
if (-not $line) { throw 'REMOTE_DATABASE_URL fehlt in der .env.' }
$url = ($line.Line -split '=', 2)[1].Trim().Trim('"').Trim("'")
if (-not $url.StartsWith('postgres')) { throw 'REMOTE_DATABASE_URL muss mit postgresql:// beginnen.' }
# Migrationen laufen laut Neon über die direkte Verbindung (Hostname ohne "-pooler").
$url = $url -replace '-pooler\.', '.'

$alembic = Join-Path $root 'backend\.venv\Scripts\alembic.exe'
Push-Location (Join-Path $root 'backend')
try {
    $env:DATABASE_URL = $url
    Write-Host 'Schema aktualisieren (alembic upgrade head) ...'
    & $alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw 'Migration fehlgeschlagen.' }
    Write-Host 'Aktueller Stand:'
    & $alembic current
}
finally {
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    Pop-Location
}
