---
type: project-context
updated: 2026-12-07
---

# Project context

> Required reading for every agent before every task (see `AGENTS.md`).

## The idea
**Product name:** Attic

**One-liner:** A private document archive on your own computer. Drop in a document, the local AI names it and files it in the right folder, and later you find it again by simply asking.

- **Users:** households, freelancers and small businesses with lots of paperwork (invoices, contracts, warranties, bank and insurance letters, terms and conditions).
- **Problem:** Important documents end up scattered and badly named. When you need one (e.g. a warranty claim), you can't find it. Cloud tools could help, but people don't want to upload bank, health or rental documents.
- **Why local:** The archive and model stay on a device you control. Lemonade processes documents on that device, and the desktop workflow works offline. Remote access sends files between the owner's devices over a private connection.

### Core flow (demo)
1. **Upload** a document (PDF with text, scan or photo).
2. **Analyse:** the local model extracts structured facts (type, date, sender, amount, product, deadlines) and suggests a file name and folder. The UI shows a **preview** with a short reason; the user confirms.
3. **File:** the file is renamed (e.g. `2025-03-14_MediaMarkt_Invoice_WashingMachine.pdf`) and moved into the folder; missing folders are created.
4. **Ask:** *"I bought a washing machine about a year ago and it broke. Find the invoice."* → the assistant returns the document with the relevant passage and page.

### Scope
| Priority | Feature |
|---|---|
| Must | Upload, field extraction, name + folder suggestion with preview, file operation |
| Must | Natural-language search with source (document + page) |
| Should | Scan and photo text extraction through the same ingestion pipeline; ask the user when fields are uncertain |
| Should | Photo quality traffic light before filing: deterministic sharpness/corner/exposure check → "retake photo"; missing invoice fields + net + VAT = gross check → user confirms (see [[image-quality|Image quality check]]) |
| Could | One-click local model selection after the Windows demo works; deadline radar (warranty end, cancellation periods, due dates) |
| Product requirement for remote access | Native Android app to upload and view archived photos over mobile data through Tailscale |
| Longer-term vision | Always-on in Docker, open interface for own tools |

**Not building:** folder watching, cloud sync, user accounts, own OCR, fine-tuning.

### Demo model and document pipeline

- **Start with one chat model.** `Qwen3-4B-Instruct-2507-GGUF` through local Lemonade extracts structured fields, suggests a filing category, and answers questions from retrieved passages. The backend builds safe paths, waits for confirmation before moving files, and attaches the page and source text.
- **Extract text by page before calling the chat model.** Use `pypdf` for pages with a usable text layer. For image-only pages, render the pages to images and pass them to local OCR such as Tesseract if that path is ready for the demo. Photo uploads can use the same OCR step. Preserve page numbers in both paths and show a clear message if a file cannot be read. Rehearse with a text PDF first. [pypdf extraction guide](https://pypdf.readthedocs.io/en/7.0.0/user/extract-text.html) · [Tesseract input formats](https://tesseract-ocr.github.io/tessdoc/InputFormats.html)
- **Start with local text and metadata search.** Retrieve a few relevant page passages and give those to the chat model. Keep the optional embedding model and reranker for cases where the demo questions reveal a retrieval gap.
- **Windows demo on Julius's RTX 5070 laptop.** Rehearse with the 4B model first. Try `Qwen3.5-9B-GGUF` only if time permits and use it on stage only if the offline demo is reliable and responsive on that exact machine. Try Lemonade's CUDA backend, with Vulkan as a fallback. Model fit, speed, and device are unverified until measured on the demo laptop. [Lemonade catalog](https://lemonade-server.ai/docs/models.html) · [Lemonade backend options](https://lemonade-server.ai/docs/guide/configuration/llamacpp/)
- **Demo packaging.** Rehearse the full flow natively on Windows first. If it passes and time remains before the feature freeze, try one app container with native Lemonade and compare setup effort and performance on the same laptop. [Backend rehearsal and Docker plan](../backend/README.md#demo-rehearsal-and-docker-trial)
- **Stretch goal: one-click model selection.** After the end-to-end Windows flow works, give the frontend a simple selector for supported chat models already downloaded locally. Keep model IDs and the default (`MODEL_CHAT`) in backend configuration. The backend validates the selection, routes the next request, and reports the active model and device after a successful response. If loading fails, keep the previous selection available. The chat model can change while the archive and search index stay usable. Agree on any frontend/backend interface change before implementing the selector.
- **Proof for the pitch.** Show the active model and device reported by Lemonade, then show the corresponding GPU load and dedicated GPU memory in Windows Task Manager during inference. A second run on a 16 GB laptop with integrated graphics or CPU would demonstrate support for that hardware. Record timings and device details for each machine that actually ran the flow in [[setup/tested-setups|tested setups]].

### Remote access on Android

- Install the native Attic APK on the Samsung. The app talks to the same Python backend used by the desktop UI. The host keeps the archive and runs Lemonade locally. [Backend rules](../backend/README.md#native-android-and-remote-access-rules)
- Connect the Samsung and the server to the same Tailscale network. Use a private HTTPS address for the API, such as one provided by Tailscale Serve. [Tailscale for Android](https://tailscale.com/docs/install/android) · [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve)
- Verify inside the installed app on the Samsung with Wi-Fi off and mobile data on. Open an existing test photo, upload a new one, and verify that it appears in Inbox and can be reopened after filing. Record the result in [[setup/tested-setups|tested setups]].

### Legal background for the pitch (not legal advice)
- **Businesses:** the GoBD explicitly allow capturing paper receipts with a smartphone (Rz. 130). The paper may then be destroyed if the process is documented, every image is checked for legibility/completeness, and colour is kept where it carries meaning. Only annual financial statements, opening balances and certain customs documents must stay on paper (§ 147(2) AO). Invoices must be kept **8 years** (since 2025, previously 10).
- **E-invoices** (XRechnung/ZUGFeRD) must be stored as the original file, not as an image.
- **Private persons:** almost no retention duty (exception: invoices for work on a property, 2 years, § 14b UStG, no paper form required). For warranty claims a photo or bank statement is valid proof. Thermal receipts fade, so a photo is actually safer.
- In court a photo/scan is weaker than a signed original, so keep signed contracts and certificates on paper.
- Pitch wording: say "your receipt fades, your archive doesn't", **not** "legally compliant" or "you can throw everything away".

### Open questions
- Team name.
- UI language: English (pitch is in English); demo documents may be German or English.

## Event
> Official rules: [[challenge-rules|Challenge rules]].

- **LOCAL HACK | Copernicus Berlin × AMD**, Fri **11 Dec 2026**, Berlin. Platform: localhack.copernicusberlin.org
- **Build window: 12:00–18:00 Berlin time (6 h)**, after check-in, the AMD workshop, and team formation.
- **Team submission target: 17:40** via the platform. Confirm the exact submission cutoff in the participant portal.
- **Task:** an AI app that helps people with a real task.
- **Must:** the **main AI model runs locally** (core feature or orchestrator). Show which model runs locally and its role. A local model as a small extra is not enough.
- **Recommended:** Lemonade, GAIA (AMD).
- **Allowed:** boilerplate, templates, libraries. **Main features must be built during the event build window**, otherwise disqualification.
- **Submission:** repo with setup instructions · README (what was built, which libraries/templates) · PDF slides and/or pitch video (problem, main feature, local model).
- **Stage:** max **2 min** demo + jury questions. No published criteria, the jury ranks.
- **Team size:** 4 people required (3 only in exceptional cases).

## Team
| Person | Role | Folder / branch |
|---|---|---|
| Julius | Frontend (React + Vite + Tailwind CSS + Framer Motion), pitch, slides | `app/`, `frontend` |
| _Teammate (name to follow)_ | Backend, Lemonade integration, merges into `main` | `backend/`, `backend` |
| _Person 3 (open)_ | Backend generalist / prompts & quality | `backend/prompts/`, `testdata/`, `prompts` |
| _Person 4 (open)_ | Pitch & demo, timekeeper | `demo/`, `README.md`, `demo` |

## Tech (details: [[decisions|Decisions]])
- Python 3.12 (`py -3.12`) & Node.js 24 (`npm.cmd` in Windows PowerShell), project in `C:\dev\localhack-team`.
- **Frontend (`app/`, port `5173`):** React + TypeScript + Vite + Tailwind CSS + Framer Motion + HTML5 Canvas (3D galaxy particle background & glass folder shards), strictly offline-capable (no CDN fonts/scripts). UI design reference: [Figma (`Page 4 - Fragments`)](https://www.figma.com/design/0DOf2E16cA3EQqdtXSNO4v/Hackathon-%E2%80%93-App-UI-Entwurf?node-id=52-504) and [app/README.md](../app/README.md).
- **Backend & HTTP API (`backend/api.py`, port `8000`):** FastAPI + Uvicorn + `python-multipart` wrapping the Python services (`openai 3.65.0`, `pypdf 7.2.0`, `numpy 2.5.5`, `pydantic 2.14.4`, `pytest 9.2.0`, plus `opencv-python-headless` for photo quality checks). Both the React web UI and the native Android app use this same HTTP API.
- Lemonade `http://localhost:13305/api/v1` (backup Ollama `http://localhost:11434/v1`).
- Thinking off: `extra_body={"enable_thinking": False}`. Agent without a framework (max. 5 steps). NumPy instead of a vector DB.
- NPU: whispercpp-NPU, FLM and ryzenai-llm are mutually exclusive.
- PDF and image ingestion follows the demo pipeline above. Local extraction tools preserve page numbers for citations.

## Collaboration
- One GitHub repo for code **and** docs (`docs/` can be opened as an Obsidian vault). **Everything in the repo is in English.**
- Julius owns `frontend` and `app/`. The backend owner works on `backend` and `backend/` from Linux and integrates into `main`.
- Agree on the FastAPI HTTP endpoints (`backend/api.py`) and underlying Python service functions (`analyze_document`, `file_document`, `ask_archive`, `list_folders`, `list_documents`, `list_deadlines`, `get_health`) in [[interface|interface]]. The frontend starts with matching mock responses (`VITE_USE_MOCK=true` via `app/src/mocks/fakeApi.ts`) while the backend connects Lemonade. Agree on interface changes together.
- Merge an early upload → preview → confirmed filing flow into `main`, then merge small working changes roughly hourly during the build window. Keep `main` runnable for Windows checks while search is in progress.
- On the Windows demo laptop, pull `main` with `git pull --ff-only` and launch with `.\start.ps1` once the app entry points are in place. Rehearse the full flow with Wi-Fi off, then tag the verified commit `demo-ready` for the pitch.
- Two agents per person (Claude, Antigravity): fixed areas or separate worktrees, never in the same file at the same time. Before every task, agents read `AGENTS.md`, `docs/context.md`, `docs/interface.md`, and their area README (`app/README.md` or `backend/README.md`).
- Every change on 11 Dec is logged with a timestamp in [[hackathon-log|hackathon log]].
