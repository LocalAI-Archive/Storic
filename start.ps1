# start.ps1 - create/activate venv, install dependencies, check Lemonade, start FastAPI backend & React/Vite frontend.
# Run in the project folder:  .\start.ps1
# Optional:  .\start.ps1 -Offline   (installs Python wheels from .\wheelhouse and skips npm install if node_modules exists)
param(
    [switch]$Offline,
    [string]$BackendModule = "backend.api:app",
    [string]$BackendFile = "backend\api.py",
    [string]$FrontendDir = "app"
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
if (-not $env:BACKEND_PORT)      { $env:BACKEND_PORT      = "8000" }
if (-not $env:FRONTEND_PORT)     { $env:FRONTEND_PORT     = "5173" }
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

# 3. Install Python dependencies
Write-Host "Installing Python dependencies ..." -ForegroundColor Cyan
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

# 5. Start FastAPI backend & React/Vite frontend
$hasBackend = Test-Path $BackendFile
$pkgJson = Join-Path $FrontendDir "package.json"
$hasFrontend = Test-Path $pkgJson

if (-not $hasBackend -and -not $hasFrontend) {
    Write-Host "No $BackendFile or $pkgJson yet. (Main features are built on 11 Dec.)" -ForegroundColor Yellow
    exit 0
}

$backendProc = $null
try {
    if ($hasBackend) {
        Write-Host "Starting FastAPI backend on http://localhost:$($env:BACKEND_PORT) ..." -ForegroundColor Cyan
        $backendProc = Start-Process -FilePath $py -ArgumentList "-m", "uvicorn", $BackendModule, "--host", "0.0.0.0", "--port", $env:BACKEND_PORT -PassThru -NoNewWindow
    } else {
        Write-Host "Note: $BackendFile not found yet; running frontend only (use VITE_USE_MOCK=true if needed)." -ForegroundColor Yellow
    }

    if ($hasFrontend) {
        $npmCmd = "npm.cmd"
        $nodeModules = Join-Path $FrontendDir "node_modules"
        if (-not (Test-Path $nodeModules)) {
            if ($Offline) {
                Write-Host "Installing frontend npm dependencies offline in $FrontendDir ..." -ForegroundColor Cyan
                Push-Location $FrontendDir
                & $npmCmd ci --offline
                Pop-Location
            } else {
                Write-Host "Installing frontend npm dependencies in $FrontendDir ..." -ForegroundColor Cyan
                Push-Location $FrontendDir
                & $npmCmd install
                Pop-Location
            }
            if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
        }
        Write-Host "Starting React + Vite frontend on http://localhost:$($env:FRONTEND_PORT) ..." -ForegroundColor Cyan
        Push-Location $FrontendDir
        & $npmCmd run dev -- --host --port $env:FRONTEND_PORT
        Pop-Location
    } elseif ($backendProc) {
        Wait-Process -Id $backendProc.Id
    }
} finally {
    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force -ErrorAction SilentlyContinue
    }
}
