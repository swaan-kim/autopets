param([int]$Port = 41877)
$ErrorActionPreference = 'Stop'
$project = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
Push-Location $project
try {
  $cache = Join-Path $project '.local/arcade'
  $python = Join-Path $cache 'venv/Scripts/python.exe'
  if (-not (Test-Path $python)) {
    python -m venv (Join-Path $cache 'venv')
    if ($LASTEXITCODE) { throw 'Python venv setup failed.' }
  }
  & $python -m pip install --disable-pip-version-check vosk==0.3.45
  if ($LASTEXITCODE) { throw 'Speech decoder setup failed.' }
  $model = Join-Path $cache 'vosk-model-small-ko-0.22'
  if (-not (Test-Path (Join-Path $model 'am/final.mdl'))) {
    $zip = Join-Path $cache 'ko.zip'
    Invoke-WebRequest 'https://alphacephei.com/vosk/models/vosk-model-small-ko-0.22.zip' -OutFile $zip
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne 'EEA36124087FED26C59996A4761519458E3BD185E8EA9D9865AD8760C4A1D989') { throw 'Speech model checksum mismatch.' }
    & $python -m zipfile -e $zip $cache
    if ($LASTEXITCODE) { throw 'Speech model extraction failed.' }
  }
  if (-not (Test-Path 'apps/desktop/node_modules/vite')) {
    corepack.cmd pnpm install --frozen-lockfile
    if ($LASTEXITCODE) { throw 'Workspace dependency setup failed.' }
  }
  node prototypes/pet-arcade/build.mjs
  if ($LASTEXITCODE) { throw 'Exhibition build failed.' }
  Write-Host "http://127.0.0.1:$Port/"
  & $python prototypes/pet-arcade/server.py --port $Port
} finally { Pop-Location }
