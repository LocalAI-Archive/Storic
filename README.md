# Attic – private document archive with local AI

> Built at **LOCAL HACK | Copernicus Berlin × AMD** on 11 Dec 2026. The main AI model runs locally via AMD Lemonade.

## Problem
_[One sentence: who has which problem, and why they won't upload their documents to a cloud AI.]_

## Solution
Drop in a document (PDF, scan or photo). The local AI reads it, gives it a clear name and files it in the right folder. Later you just ask, e.g. *"Find the invoice for the washing machine I bought last year"*, and get the document plus the relevant passage. Nothing leaves your device.

## Demo
_[Screenshot / GIF, link to pitch video, link to slides PDF]_

## Which model runs locally and what it does
| Model | Server / backend | Device | Role in the app |
|---|---|---|---|
| Qwen3-4B-Instruct-2507-GGUF | Lemonade v2026.50.5, llama.cpp Vulkan | _[iGPU/NPU]_ | **Main model / orchestrator:** extracts document facts, picks name and folder, answers search questions |
| _[Qwen3-VL-4B-Instruct-GGUF]_ | Lemonade | _[iGPU]_ | _[reads scans and photos]_ |
| _[Qwen3-Embedding-0.6B-GGUF]_ | Lemonade | _[…]_ | _[search index]_ |

Measured on _[laptop, CPU]_: _[X]_ tok/s, _[Y]_ s per document. The app works without internet (Wi-Fi-off test).

## Setup (Windows 11)
Requirements: Python 3.12, Node.js 24, Git, [Lemonade](https://github.com/lemonade-sdk/lemonade/releases/tag/v2026.50.5) (`lemonade.msi`).

```powershell
git clone <repo-url> C:\dev\localhack-team
cd C:\dev\localhack-team
Copy-Item .env.example .env
lemonade pull Qwen3-4B-Instruct-2507-GGUF
.\start.ps1
```
`start.ps1` creates `.venv`, installs `requirements.txt`, checks `http://localhost:13305/api/v1/health`, starts the FastAPI backend on `http://localhost:8000`, and starts the React + Vite frontend on `http://localhost:5173`.

## Architecture
```
React + Vite UI (app/ :5173) ──┐
                               ├──► FastAPI Backend (backend/api.py :8000) ──► Lemonade localhost:13305/api/v1
Native Android App (Tailscale) ┘                                                (no internet path)
```

## Built today vs. prepared
| Part | Status | When | Details |
|---|---|---|---|
| Project scaffold, `docs/`, `AGENTS.md`, `start.ps1`, Figma UI | prepared | before 11 Dec | no main app logic |
| _[main feature …]_ | **built today** | 11 Dec, _[time]_ | from `docs/hackathon-log.md` |

Libraries used: React, TypeScript, Vite, Tailwind CSS, Framer Motion (`app/`), fastapi, uvicorn, python-multipart, openai 3.65.0 (only as a client for the local server), pypdf 7.2.0, numpy 2.5.5, pydantic 2.14.4, pytest 9.2.0.
_[List any templates adopted on the day, as logged in `docs/hackathon-log.md`.]_

## Team
| Name | Role |
|---|---|
| Julius | Frontend, pitch, slides |
| Robin | Backend, Lemonade integration |
| _[…]_ | Backend generalist / prompts & quality |
| Nodir | Pitch & demo |

## Model licences
| Model | Licence |
|---|---|
| Qwen3-4B-Instruct-2507 | Apache-2.0 |
| _[add other models used, e.g. Qwen3-VL-4B-Instruct: Apache-2.0 ⚠️ verify]_ | |
