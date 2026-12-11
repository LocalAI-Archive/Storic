# Storic – private document archive with local AI

> Prepared for **LOCAL HACK | Copernicus Berlin × AMD**, 11 Dec 2026. The Windows demo uses a local chat model via Lemonade. Build and measurement results will be filled in after rehearsal.

## Problem
Households and freelancers often have to search through poorly named PDFs to find a receipt or contract.

## Solution
Upload a text PDF and review the name and folder suggested by the local model. Confirm to file it, then ask for it in plain language and open the cited page. The desktop workflow keeps documents and inference on the Windows host. Native phone access is a post-demo feature that would transfer files over the owner's authorized Tailscale connection.

## Demo
_[Screenshot / GIF, link to pitch video, link to slides PDF]_

## Which model runs locally and what it does
| Model | Server / backend | Device | Role in the app |
|---|---|---|---|
| Qwen3-VL-4B-Instruct-GGUF | Lemonade | Record the actual runtime on Julius's RTX 5070 laptop | Extract fields and search terms, suggest a filename and folder, answer from cited pages |

Record the model, backend, and measured offline results in [tested setups](docs/setup/tested-setups.md).

## Windows 11 backend installation

For Julius’s agent, use a separate checkout outside OneDrive. This branch has the FastAPI backend and frontend manifests only. Keep Julius’s frontend checkout intact. Run the commands in **PowerShell 7** from the repository root after cloning. Install Git, Python 3.12 with the Windows launcher, and [Lemonade 2026.50.5](https://github.com/lemonade-sdk/lemonade/releases/tag/v2026.50.5) first. Node.js 24 is needed only for a checkout with the Vite app.

### 1. Prepare once while online

Use an unused destination. For an existing backend checkout, verify the branch and clean working tree before updating it with `git pull --ff-only`.

```powershell
git clone --branch backend_mvp --single-branch https://github.com/LocalAI-Archive/Storic.git C:\dev\storic-backend
Set-Location C:\dev\storic-backend
git rev-parse --short HEAD
if (!(Test-Path .env)) { Copy-Item .env.example .env }
py -3.12 -m venv .venv
$py = '.\.venv\Scripts\python.exe'
& $py -m pip download --only-binary=:all: -r requirements.txt -d wheelhouse
& $py -m pip install --no-index --only-binary=:all: --find-links wheelhouse -r requirements.txt
& $py -m pip check
& $py -m pytest -v
```

Stop on any failed command. The offline suite uses synthetic documents and mocked inference. Check that the local `.env` has `VITE_USE_MOCK=false`, `BACKEND_HOST=127.0.0.1`, `BACKEND_PORT=8000`, `FRONTEND_PORT=5173`, `LEMONADE_BASE_URL=http://127.0.0.1:13305/api/v1` and `MODEL_CHAT=Qwen3-VL-4B-Instruct-GGUF`. Use the default `./archive` only for synthetic files. Staging a new document clears unfiled drafts older than 24 hours.

Start Lemonade from the Start menu. Select llama.cpp CUDA on the RTX 5070, cache the model and run a short chat in Lemonade once to prepare the runtime.

```powershell
lemonade pull Qwen3-VL-4B-Instruct-GGUF
Invoke-RestMethod http://127.0.0.1:13305/api/v1/health
```

### 2. Start offline

Disconnect networking, restart Lemonade and run `.\start.ps1 -Offline`. Leave this terminal open. The launcher uses the local wheelhouse and starts Uvicorn on loopback. No browser window is expected on this branch. Use Ctrl+C to stop it.

### 3. Verify storage and live inference

Open a second PowerShell 7 terminal. The first check needs no model. It files a synthetic XML invoice and verifies the downloaded original.

```powershell
Set-Location C:\dev\storic-backend
$api = 'http://127.0.0.1:8000/api'
$headers = @{ Origin = 'http://127.0.0.1:5173' }
function Submit-StoricFixture($path) {
    $preview = Invoke-RestMethod "$api/documents/analyze" -Method Post -Headers $headers -Form @{ file = Get-Item $path }
    $draft = $preview.result
    $draft | Select-Object title, amount, suggested_filename, suggested_folder | Out-Host
    $body = @{ upload_id = $draft.upload_id; filename = $draft.suggested_filename; folder = $draft.suggested_folder } | ConvertTo-Json
    (Invoke-RestMethod "$api/documents/file" -Method Post -Headers $headers -ContentType 'application/json' -Body $body).result
}
$xml = '.\testdata\xml\ubl_FT114.xml'
$file = Submit-StoricFixture $xml
$copy = New-TemporaryFile
try {
    Invoke-WebRequest "$api/documents/$($file.document_id)/file" -OutFile $copy.FullName
    if ((Get-FileHash $xml).Hash -ne (Get-FileHash $copy.FullName).Hash) { throw 'Download mismatch' }
} finally { Remove-Item -LiteralPath $copy.FullName }
(Invoke-RestMethod "$api/folders").result
```

Next, test Qwen with the two-page PDF. Run this once in a clean demo archive to avoid duplicate results. Expect the answer to cite page 2 and show 595 EUR.

```powershell
$pdf = Submit-StoricFixture '.\testdata\pdfs\NB451.pdf'
$body = @{ question = 'What did the WQ7742 washing machine cost?' } | ConvertTo-Json
$reply = Invoke-RestMethod "$api/ask" -Method Post -Headers $headers -ContentType 'application/json' -Body $body
$reply.result | ConvertTo-Json -Depth 5
(Invoke-RestMethod "$api/health").result
if (!($reply.result.sources | Where-Object { $_.document_id -eq $pdf.document_id -and $_.page -eq 2 })) { throw 'Expected the filed PDF on page 2' }
```

Report the commit, test count, active model, device, timing and cited page. For a timeout, check GPU use and model loading in Lemonade first. CPU inference exceeded 120 seconds on the Linux development laptop. For HTTP 403, check the exact Origin above. For frontend integration, use `http://127.0.0.1:5173` and set `VITE_API_BASE_URL=http://127.0.0.1:8000/api` and `VITE_USE_MOCK=false` in the frontend environment. See the [backend guide](backend/README.md) and [API contract](docs/interface.md).

## Architecture

```
Electron Desktop App (React + Vite :5173) → FastAPI :8000 → Lemonade :13305
                                               └─ Local archive + SQLite FTS5
```

All three services stay on loopback for the desktop demo.

## Built today vs. prepared
| Part | Status | When | Details |
|---|---|---|---|
| Project scaffold, `docs/`, `AGENTS.md`, `start.ps1`, frontend manifests, Figma UI | prepared | before 11 Dec | no main app logic |
| _[main feature …]_ | **built today** | 11 Dec, _[time]_ | from `docs/hackathon-log.md` |

Libraries used: Electron, React, TypeScript, Vite, fastapi, uvicorn, python-multipart, openai 3.65.0 (only as a client for the local server), pypdf 7.2.0, numpy 2.5.5, pydantic 2.14.4, pytest 9.2.0.
_[List any templates adopted on the day, as logged in `docs/hackathon-log.md`.]_

## Team

See the [team merge plan](CONTRIBUTING.md) for branch assignments, pull requests and Windows demo checks.

| Name | Role |
|---|---|
| Julius | Frontend, pitch, slides |
| Robin | Backend, Lemonade integration |
| _[…]_ | Backend generalist / prompts & quality |
| Nodir | Pitch & demo |

## Model licences
| Model | Licence |
|---|---|
| Qwen3-VL-4B-Instruct | Apache-2.0 |
