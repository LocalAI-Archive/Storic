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
| Qwen3-4B-Instruct-2507-GGUF | Lemonade | Record the actual runtime on Julius's RTX 5070 laptop | Extract fields and search terms, suggest a filename and folder, answer from cited pages |

Record the model, backend, and measured offline results in [tested setups](docs/setup/tested-setups.md).

## Setup (Windows 11)

Run these steps after the frontend and backend entry points have been built. Follow the [laptop checklist](docs/setup/laptop-checklist.md) to prepare the offline wheelhouse, the npm cache for the committed lockfile, and the model.

Requirements: Python 3.12, Node.js 24, Git, [Lemonade](https://github.com/lemonade-sdk/lemonade/releases/tag/v2026.50.5) (`lemonade.msi`).

```powershell
git clone https://github.com/LocalAI-Archive/Attic C:\dev\localhack-team
cd C:\dev\localhack-team
Copy-Item .env.example .env
lemonade pull Qwen3-4B-Instruct-2507-GGUF
.\start.ps1 -Offline
```
The launcher installs Python wheels and frontend packages from the prepared local caches. It binds the frontend to `http://127.0.0.1:5173` and the API to `http://127.0.0.1:8000` by default. See the [offline rehearsal](docs/setup/offline-test.md) for the full check.

Use only synthetic files in the demo archive. Git ignores the default `archive/` directory, including Inbox and SQLite. Keep any archive containing real documents outside the checkout.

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
| Robin | Backend, Lemonade integration, merges into `main` |
| Julius | Frontend, Windows demo laptop, pitch, slides |
| Amir | Prompts & quality gates, test data, quality report |
| Nodir | Pitch & demo, timekeeper, submission |

## Model licences
| Model | Licence |
|---|---|
| Qwen3-4B-Instruct-2507 | Apache-2.0 |
