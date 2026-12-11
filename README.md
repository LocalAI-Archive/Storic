# Storic – private document archive with local AI

> Built at **LOCAL HACK | Copernicus Berlin × AMD**, 11 Dec 2026. Documents, the search index and the model all stay on the owner's Windows PC. Inference runs locally through Lemonade.

## Problem
Households and freelancers often have to search through poorly named PDFs to find a receipt or contract.

## Solution
Drop in a PDF or an XML e-invoice (UBL/CII). A local model reads the sender, date, amounts and type, suggests a clean filename and one of seven folders, and checks the extracted values against the document text (net + VAT = gross). Confident results are filed automatically; anything with a warning waits for review. Corrections can be made after filing and are reused as examples for similar documents. Ask a question in plain language and Storic answers with the cited document and page.

The Windows desktop app (Electron) is the main client. An Android app (Capacitor) uses the same backend over the owner's own Tailscale network, so files never pass through a cloud service.

## Demo
The pitch video and PDF slides are submitted on the hackathon platform. Pitch material lives in [`docs/pitch/`](docs/pitch/) and the video plan in [`demo/video-brief.md`](demo/video-brief.md).

## Which model runs locally and what it does
| Model | Server / backend | Device | Role in the app |
|---|---|---|---|
| Qwen3-VL-4B-Instruct-GGUF (Q4_K_M) | Lemonade 2026.50.5, llama.cpp CUDA | NVIDIA GeForce RTX 5070 Laptop GPU (8 GB), about 5.3 GB VRAM | Extract fields and search terms, suggest a filename and folder, answer from cited pages |

Measured offline on the demo laptop (Wi-Fi off): first text call including model load 4.5 s, invoice photo 1.2 s. On the first 40 real-life digital invoices, date and total were read correctly in 40 of 40 files and the filing decision matched the expected result in 28 of 40 (70 %); all 12 misses came from shipping or fee lines in the totals check, which has since been fixed. Details: [tested setups](docs/setup/tested-setups.md). The test suite (149 offline tests) and the test documents were left out of this submission to stay under the 50 MB size limit.

## Windows 11 backend installation

Use a checkout outside OneDrive. It includes the FastAPI backend and the React desktop client. Run the commands in **PowerShell 7** from the repository root after cloning. Install Git, Python 3.12 with the Windows launcher, and [Lemonade 2026.50.5](https://github.com/lemonade-sdk/lemonade/releases/tag/v2026.50.5) first. Install Node.js 24 for the Vite app.

### 1. Prepare once while online

Use an unused destination. For an existing main checkout, verify the branch and clean working tree before updating it with `git pull --ff-only`.

```powershell
git clone --branch main https://github.com/LocalAI-Archive/Storic.git C:\dev\storic-demo
Set-Location C:\dev\storic-demo
git rev-parse --short HEAD
if (!(Test-Path .env)) { Copy-Item .env.example .env }
py -3.12 -m venv .venv
$py = '.\.venv\Scripts\python.exe'
& $py -m pip download --only-binary=:all: -r requirements.txt -d wheelhouse
& $py -m pip install --no-index --only-binary=:all: --find-links wheelhouse -r requirements.txt
& $py -m pip check
npm.cmd --prefix app ci --no-audit --no-fund
npm.cmd --prefix app run build
.\app\node_modules\.bin\electron.cmd --version
```

Stop on any failed command. The offline suite uses synthetic documents and mocked inference. Check that the local `.env` has `VITE_USE_MOCK=false`, `BACKEND_HOST=127.0.0.1`, `BACKEND_PORT=8000`, `FRONTEND_PORT=5173`, `LEMONADE_BASE_URL=http://127.0.0.1:13305/api/v1` and `MODEL_CHAT=Qwen3-VL-4B-Instruct-GGUF`. Use the default `./archive` only for synthetic files. Staging a new document clears unfiled drafts older than 24 hours.

Start Lemonade from the Start menu. Select llama.cpp CUDA on the RTX 5070, cache the model and run a short chat in Lemonade once to prepare the runtime.

```powershell
lemonade pull Qwen3-VL-4B-Instruct-GGUF
Invoke-RestMethod http://127.0.0.1:13305/api/v1/health
```

### 2. Start offline

Disconnect networking, restart Lemonade and run `.\start.ps1 -Offline`. Leave this terminal open. The launcher uses the wheelhouse and npm cache to start Uvicorn and Vite. Open `http://127.0.0.1:5173` in the browser. Use this exact origin for uploads. Use Ctrl+C to stop it.

For the optional Electron window, leave the launcher running and run `npm.cmd --prefix app run electron` from the repository root in a second PowerShell terminal. The launcher already runs Vite. The separate `desktop` script would try to start another Vite server on the same port. Verify the Electron binary while online and rehearse the offline launch before the demo.

### 3. Verify storage and live inference

Open a second PowerShell 7 terminal. The first check needs no model. It files a synthetic XML invoice and verifies the downloaded original.

```powershell
Set-Location C:\dev\storic-demo
$api = 'http://127.0.0.1:8000/api'
$headers = @{ Origin = 'http://127.0.0.1:5173' }
function Submit-StoricFixture($path) {
    $preview = Invoke-RestMethod "$api/documents/analyze" -Method Post -Headers $headers -Form @{ file = Get-Item $path }
    $draft = $preview.result
    $draft | Select-Object title, amount, suggested_filename, suggested_folder | Out-Host
    $body = @{ upload_id = $draft.upload_id; filename = $draft.suggested_filename; folder = $draft.suggested_folder } | ConvertTo-Json
    (Invoke-RestMethod "$api/documents/file" -Method Post -Headers $headers -ContentType 'application/json' -Body $body).result
}
$xml = '.\sample-invoice.xml'   # any UBL or CII e-invoice
$file = Submit-StoricFixture $xml
$copy = New-TemporaryFile
try {
    Invoke-WebRequest "$api/documents/$($file.document_id)/file" -OutFile $copy.FullName
    if ((Get-FileHash $xml).Hash -ne (Get-FileHash $copy.FullName).Hash) { throw 'Download mismatch' }
} finally { Remove-Item -LiteralPath $copy.FullName }
(Invoke-RestMethod "$api/folders").result
```

Next, test Qwen with an invoice PDF. Run this once in a clean demo archive to avoid duplicate results. Expect the answer to cite the filed PDF and show its total.

```powershell
$pdf = Submit-StoricFixture '.\sample-invoice.pdf'   # any invoice PDF with selectable text
$body = @{ question = 'What was the total of the invoice I just filed?' } | ConvertTo-Json
$reply = Invoke-RestMethod "$api/ask" -Method Post -Headers $headers -ContentType 'application/json' -Body $body
$reply.result | ConvertTo-Json -Depth 5
(Invoke-RestMethod "$api/health").result
if (!($reply.result.sources | Where-Object { $_.document_id -eq $pdf.document_id })) { throw 'Expected the filed PDF as a source' }
```

Report the commit, test count, active model, device, timing and cited page. For a timeout, check GPU use and model loading in Lemonade first. CPU inference exceeded 120 seconds on the Linux development laptop. For HTTP 403, check the exact Origin above. For frontend integration, use `http://127.0.0.1:5173` and set `VITE_API_BASE_URL=http://127.0.0.1:8000/api` and `VITE_USE_MOCK=false` in the frontend environment. See the [backend guide](backend/README.md) and [API contract](docs/interface.md).

## Architecture

```
Desktop app (Electron + React + Vite :5173) ─┐
                                             ├→ FastAPI :8000 → Lemonade :13305 (Qwen3-VL-4B on the GPU)
Android app (Capacitor) ── Tailscale serve ──┘        └─ Local archive + SQLite FTS5
```

All services bind to loopback. Phone access is opt-in: `tailscale serve` forwards the owner's tailnet to the loopback backend, and the backend only accepts the MagicDNS host listed in `TAILNET_HOSTS` (see [`.env.example`](.env.example) and the [backend guide](backend/README.md#native-android-and-remote-access-rules)).

## Phone app (optional)

The Android app lives in [`mobile/`](mobile/README.md). It can run against the mock API, or against the desktop backend over Tailscale. Build and install steps are in [`mobile/README.md`](mobile/README.md).

## Built today vs. prepared
| Part | Status | When | Details |
|---|---|---|---|
| Idea, API contract, decisions and setup docs (`docs/`, `AGENTS.md`, `CONTRIBUTING.md`) | prepared | 6–11 Dec | no app logic |
| Launcher `start.ps1`, `.env.example`, pinned Python and npm manifests, offline wheelhouse/npm checks | prepared | 8 Dec | no app logic |
| Figma mockups of all desktop and phone screens (`Page 4 - Fragments`) | prepared | before 11 Dec | design only, referenced in [`app/README.md`](app/README.md) |
| Backend: Lemonade client, PDF/XML extraction, safe filing, SQLite FTS5 search, cited answers, field and totals checks, correction memory, security tests | **built today** | 11 Dec, 12:21–15:48 | Robin, Julius |
| Desktop app: Electron window, Home auto-filing, Search with sources, Folders galaxy zoom, local PDF.js preview | **built today** | 11 Dec, 12:40–15:11 | Julius, Robin |
| Android app: phone screens, Capacitor shell, Tailscale backend option, branding | **built today** | 11 Dec, 12:55–14:35 | Julius |
| Test sets (181 benchmark + 175 synthetic invoices) and results | **built today** | 11 Dec, 14:21–16:15 | Almir, Julius |
| Pitch notes, team flow, quality report template, video brief | **built today** | 11 Dec, 12:54–15:51 | Nodir |

Every change is logged with time and author in [`docs/hackathon-log.md`](docs/hackathon-log.md).

Libraries used: React, TypeScript, Vite, Tailwind CSS 4.3.5, Framer Motion 15.0.2, Electron, PDF.js, Capacitor 9.1.1, fastapi, uvicorn, python-multipart, openai 3.65.0 (only as a client for the local server), pypdf 7.2.0, numpy 2.5.5, pydantic 2.14.4, pytest 9.2.0.
No starter templates were adopted; the build log lists none.

## Team

See the [team merge plan](CONTRIBUTING.md) for branch assignments, pull requests and Windows demo checks.

| Name | Role |
|---|---|
| Robin | Backend, Lemonade integration, merges into `main`, platform submission |
| Julius | Frontend, Windows demo laptop, pitch, slides |
| Almir | Prompts & quality gates, test data, quality report |
| Nodir | Pitch & demo, timekeeper, final demo video and pitch deck |

## Model licences
| Model | Licence |
|---|---|
| Qwen3-VL-4B-Instruct | Apache-2.0 |

Test data (not included in this submission because of the size limit): the real-life invoice set came from the invoice-extraction-benchmark corpus v1 (CC BY 4.0); all other test documents were synthetic.
