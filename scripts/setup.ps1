# Install everything needed to run, test and build the game (Windows PowerShell).
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error 'Node.js is missing. Install Node 22 from https://nodejs.org and run this script again.'
}

$major = [int](node -p "process.versions.node.split('.')[0]")
if ($major -lt 20) {
    Write-Error "Node $(node -v) is too old, version 20 or newer is required (22 recommended, see .nvmrc)."
}

npm ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ''
Write-Host 'Ready. Next steps:'
Write-Host '  npm run dev             # play in the browser (http://localhost:5173)'
Write-Host '  npm run electron:dev    # play in the desktop window'
Write-Host '  npm run electron:build  # build release/LevelUpRPG-Portable.exe'
Write-Host '  npm run check           # lint, format, tests with coverage, build'
