# Erzeugt die Abgabe-PDFs (Anforderungen, Design, Implementierung, Testen, Management, Feedback) und das Gesamtdokument im Ordner abgabe\.
# Aufruf im Repository-Ordner:  .\scripts\pdf\build_pdfs.ps1
# Voraussetzungen: backend\.venv (Python), frontend\node_modules (Playwright), Microsoft Edge, Internet fÃ¼r Mermaid.
$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Push-Location $root
try {
    $env:PYTHONIOENCODING = "utf-8"
    & "backend\.venv\Scripts\python.exe" "scripts\pdf\build_reports.py"
    if ($LASTEXITCODE -ne 0) { throw "build_reports.py fehlgeschlagen" }
    node "scripts\pdf\render_pdf.mjs"
    if ($LASTEXITCODE -ne 0) { throw "render_pdf.mjs fehlgeschlagen" }
} finally {
    Pop-Location
}
