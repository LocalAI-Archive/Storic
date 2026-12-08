# start.ps1 - create/activate venv, install dependencies, check Lemonade, start FastAPI backend & React/Vite frontend.
# Run in the project folder:  .\start.ps1
# Offline: .\start.ps1 -Offline (local wheelhouse and npm cache only; see docs/setup/offline-test.md)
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
if (-not $env:LEMONADE_BASE_URL) { $env:LEMONADE_BASE_URL = "http://127.0.0.1:13305/api/v1" }
if (-not $env:BACKEND_HOST)      { $env:BACKEND_HOST      = "127.0.0.1" }
if (-not $env:BACKEND_PORT)      { $env:BACKEND_PORT      = "8000" }
if (-not $env:FRONTEND_PORT)     { $env:FRONTEND_PORT     = "5173" }
if ($env:BACKEND_HOST -ne "127.0.0.1") {
    throw "The desktop launcher requires BACKEND_HOST=127.0.0.1."
}
foreach ($port in @($env:BACKEND_PORT, $env:FRONTEND_PORT)) {
    if ($port -notmatch '^[1-9][0-9]{0,4}$' -or [int]$port -gt 65535) {
        throw "BACKEND_PORT and FRONTEND_PORT must be integers between 1 and 65535."
    }
}
if ($env:BACKEND_PORT -eq $env:FRONTEND_PORT) {
    throw "BACKEND_PORT and FRONTEND_PORT must be different."
}
if (-not $env:CORS_ORIGINS) {
    $env:CORS_ORIGINS = "http://127.0.0.1:$($env:FRONTEND_PORT)"
}
if (-not $env:VITE_API_BASE_URL) {
    $env:VITE_API_BASE_URL = "http://127.0.0.1:$($env:BACKEND_PORT)/api"
}
if ($env:CORS_ORIGINS -ne "http://127.0.0.1:$($env:FRONTEND_PORT)" -or
    $env:VITE_API_BASE_URL -ne "http://127.0.0.1:$($env:BACKEND_PORT)/api") {
    throw "The desktop API URL and CORS origin must match the configured loopback ports."
}
$modelEndpoint = $null
if (-not [uri]::TryCreate($env:LEMONADE_BASE_URL, [UriKind]::Absolute, [ref]$modelEndpoint) -or
    $modelEndpoint.Scheme -notin @("http", "https") -or -not $modelEndpoint.IsLoopback -or
    $modelEndpoint.UserInfo -or $modelEndpoint.Query -or $modelEndpoint.Fragment) {
    throw "LEMONADE_BASE_URL must be a loopback HTTP or HTTPS URL with no credentials, query, or fragment."
}
# Template code reads LOCAL_AI_*; map the .env values
$env:LOCAL_AI_BASE_URL = $env:LEMONADE_BASE_URL
if ($env:MODEL_CHAT)   { $env:LOCAL_AI_CHAT_MODEL   = $env:MODEL_CHAT }
if ($Offline) { $env:npm_config_offline = "true" }

# Check entry points before trying to install dependencies.
$hasBackend = Test-Path $BackendFile
$pkgJson = Join-Path $FrontendDir "package.json"
$htmlEntry = Join-Path $FrontendDir "index.html"
$hasFrontend = (Test-Path $pkgJson) -and (Test-Path $htmlEntry)
if (-not $hasBackend -and -not $hasFrontend) {
    throw "No app entry points found ($BackendFile or $htmlEntry). Build the app before launching it."
}
if ($hasFrontend -and -not $hasBackend -and $env:VITE_USE_MOCK -ne "true") {
    throw "Backend entry point not found. Use VITE_USE_MOCK=true for frontend development."
}
if ($hasFrontend -and -not (Test-Path (Join-Path $FrontendDir "package-lock.json"))) {
    throw "The frontend requires a prepared package-lock.json."
}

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
    & $py -m pip --disable-pip-version-check install --no-index --only-binary=:all: --find-links wheelhouse -r requirements.txt --quiet
} else {
    & $py -m pip install -r requirements.txt --quiet
}
if ($LASTEXITCODE -ne 0) { throw "pip install failed." }

# 4. Check Lemonade health
$health = "$($env:LEMONADE_BASE_URL.TrimEnd('/'))/health"
try {
    $h = Invoke-RestMethod -Uri $health -TimeoutSec 5 -MaximumRedirection 0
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
$backendProc = $null
try {
    if ($hasBackend) {
        Write-Host "Starting FastAPI backend on http://$($env:BACKEND_HOST):$($env:BACKEND_PORT) ..." -ForegroundColor Cyan
        $backendProc = Start-Process -FilePath $py -ArgumentList "-m", "uvicorn", $BackendModule, "--host", $env:BACKEND_HOST, "--port", $env:BACKEND_PORT, "--no-proxy-headers" -PassThru -NoNewWindow
    } else {
        Write-Host "Note: $BackendFile not found yet; running frontend only (use VITE_USE_MOCK=true if needed)." -ForegroundColor Yellow
    }

    if ($hasFrontend) {
        Push-Location $FrontendDir
        try {
            Write-Host "Installing frontend dependencies from the lockfile ..." -ForegroundColor Cyan
            & npm.cmd ci --no-audit --no-fund
            if ($LASTEXITCODE -ne 0) { throw "npm ci failed. Check the lockfile and npm cache." }

            Write-Host "Starting React + Vite frontend on http://127.0.0.1:$($env:FRONTEND_PORT) ..." -ForegroundColor Cyan
            & npm.cmd run dev -- --host 127.0.0.1 --port $env:FRONTEND_PORT --strictPort
            if ($LASTEXITCODE -ne 0) { throw "Vite exited with code $LASTEXITCODE." }
        } finally {
            Pop-Location
        }
    } elseif ($backendProc) {
        Wait-Process -Id $backendProc.Id
    }
} finally {
    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force -ErrorAction SilentlyContinue
    }
}
