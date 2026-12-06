# start.ps1 - create/activate venv, install dependencies, check Lemonade, start Streamlit.
# Run in the project folder:  .\start.ps1
# Optional:  .\start.ps1 -Offline   (installs from .\wheelhouse instead of the internet)
param(
    [switch]$Offline,
    [string]$App = "app\app.py"
)

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

# 1. Load .env (if present), otherwise use defaults
$envFile = Join-Path $PSScriptRoot ".env"
if (Test-Path $envFile) {
    foreach ($line in Get-Content $envFile) {
        $t = $line.Trim()
        if ($t -eq "" -or $t.StartsWith("#") -or -not $t.Contains("=")) { continue }
        $k, $v = $t.Split("=", 2)
        [System.Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), "Process")
    }
} else {
    Write-Host "Note: no .env found, using defaults (template: .env.example)." -ForegroundColor Yellow
}
if (-not $env:LEMONADE_BASE_URL) { $env:LEMONADE_BASE_URL = "http://localhost:13305/api/v1" }
# Template code reads LOCAL_AI_*; map the .env values
$env:LOCAL_AI_BASE_URL = $env:LEMONADE_BASE_URL
if ($env:MODEL_CHAT)   { $env:LOCAL_AI_CHAT_MODEL   = $env:MODEL_CHAT }
if ($env:MODEL_STT)    { $env:LOCAL_AI_STT_MODEL    = $env:MODEL_STT }
if ($env:MODEL_EMBED)  { $env:LOCAL_AI_EMBED_MODEL  = $env:MODEL_EMBED }
if ($env:MODEL_RERANK) { $env:LOCAL_AI_RERANK_MODEL = $env:MODEL_RERANK }

# 2. Create venv
$py = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) {
    Write-Host "Creating .venv with Python 3.12 ..." -ForegroundColor Cyan
    py -3.12 -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw "py -3.12 not found. Please install Python 3.12." }
}

# 3. Install dependencies
Write-Host "Installing dependencies ..." -ForegroundColor Cyan
if ($Offline) {
    & $py -m pip install --no-index --find-links wheelhouse -r requirements.txt --quiet
} else {
    & $py -m pip install -r requirements.txt --quiet
}
if ($LASTEXITCODE -ne 0) { throw "pip install failed." }

# 4. Check Lemonade health
$health = "$($env:LEMONADE_BASE_URL.TrimEnd('/'))/health"
try {
    $h = Invoke-RestMethod -Uri $health -TimeoutSec 5
    Write-Host "Lemonade reachable: $health" -ForegroundColor Green
    if ($h.all_models_loaded) {
        foreach ($m in $h.all_models_loaded) { Write-Host ("  loaded: {0}  device={1}  recipe={2}" -f $m.model_name, $m.device, $m.recipe) }
    } else {
        Write-Host "  (no model loaded yet - the first call loads it)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "WARNING: Lemonade not reachable at $health" -ForegroundColor Red
    Write-Host "  Start Lemonade from the Start menu/tray, then: curl.exe $health" -ForegroundColor Red
}

# 5. Start Streamlit
if (-not (Test-Path $App)) {
    Write-Host "No app at $App yet. (The main feature is built on 11 Dec.)" -ForegroundColor Yellow
    Write-Host "Start another file:  .\start.ps1 -App path\to\app.py"
    exit 0
}
& $py -m streamlit run $App
