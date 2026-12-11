---
type: project-context
updated: 2026-12-10
---

# Project context

> Required reading for every agent before every task (see `AGENTS.md`).

## The idea
**Product name:** Storic

**One-liner:** A private document archive on your own computer. Drop in a document, the local AI names it and files it in the right folder, and later you find it again by simply asking.

- **Users:** households, freelancers and small businesses with lots of paperwork (invoices, contracts, warranties, bank and insurance letters, terms and conditions).
- **Problem:** Important documents end up scattered and badly named. When you need one (e.g. a warranty claim), you can't find it. Cloud tools could help, but people don't want to upload bank, health or rental documents.
- **Why local:** The archive and model stay on a device you control. Lemonade processes documents on that device, and the desktop workflow works offline. Remote access sends files between the owner's devices over a private connection.

### Core flow (demo)
1. **Upload** a PDF with selectable text.
2. **Analyse & auto-file (optimistic UX):** the local model extracts structured facts (type, date, sender, amount, product), picks a generated filename and folder, and automatically files confident uploads (`confidence >= 0.6` and passing quality checks) via `POST /api/documents/analyze` → `POST /api/documents/file`. The Home screen highlights the green **`Auto-filed`** result with its reason (`Open PDF` / **`Edit`** to fix name or folder anytime) and lists the latest uploads under **`Recently added`** (Mobile, replacing the redundant Home folders grid) / **`Recently filed`** (Desktop). It only pauses to flag `Needs review` if `confidence < 0.6` or a post-demo photo quality check fails.
3. **File:** the file is renamed (e.g. `2025_03_14_MediaMarkt_WashingMachine.pdf`) and moved into the folder; missing folders are created.
4. **Ask:** *"I bought a washing machine about a year ago and it broke. Find the invoice."* → the assistant returns the document with the relevant passage and page.

### Scope
| Priority | Feature |
|---|---|
| Demo | Text PDF upload, extracted fields, automatic naming & optimistic auto-filing (`Auto-filed` highlight + `Recently added` / `Edit`, flagging only low confidence `< 0.6`) |
| Demo | Natural-language search with document and page, folder navigation, and local model status |
| Post-demo | Photos and scans with the local vision model and deterministic image checks |
| Post-demo | Deadline radar, model selector, and optional Windows Docker comparison |
| Post-demo | Native Android access to the owner's archive over authorized Tailscale HTTPS |
| Longer-term vision | Always-on hosting and an open interface for the owner's tools |

> **Figma UI placeholders:** The Figma mockups (`Page 4 - Fragments`) show the full visual target including secondary elements (Settings controls, model/runtime toggles, Tailscale phone card, microphone button, sort/filter pills, deadline & warranty badges). Unless remaining build-window time allows wiring them, implement and leave those as visual/read-only **UI placeholders** — see [app/README.md](../app/README.md#figma-screens--placeholder-features-important-for-all-agents).

**Not building:** folder watching, cloud sync, user accounts, own OCR, fine-tuning.

### Demo model and document pipeline

- **Run one single backend model (`Qwen3-VL-4B-Instruct-GGUF`).** For performance reasons, the backend runs only `Qwen3-VL-4B-Instruct-GGUF` through local Lemonade to extract structured fields, suggest a filing category, and answer questions from retrieved passages. The backend still exposes separate analyze and file endpoints (for auditability and low-confidence review when `confidence < 0.6`), builds safe paths, and attaches the page and source text, while the frontend auto-files confident uploads without manual confirmation and keeps `Edit` one tap away.
- **Convert PDFs with `pypdf` before calling the model.** PDF files are converted/extracted to text by page using `pypdf`, rejecting PDFs with no usable text. Preserve original page numbers and warn about skipped pages when extraction partially succeeds. Photo and scan support follows after the event. See [[interface|API contract]] for error handling.
- **Start with local text and metadata search.** SQLite FTS5 retrieves page passages from bilingual and original-question search terms. Approximate dates influence ranking, and an empty search gets one broader pass. Answers cite the pages that support them. See [[interface|API contract]] for fallback and citation rules.
- **Windows demo on Julius's RTX 5070 laptop.** Use the 4B chat model for rehearsal and the stage. Prepare CUDA first and Vulkan as fallback. Verify the actual model, runtime device, and timings on that laptop.
- **Demo packaging.** Rehearse the native Windows setup with `.\start.ps1 -Offline`. Docker evaluation and model selection follow after the event.
- **Proof for the pitch.** Show the active model and device reported by Lemonade, then show the corresponding GPU load and dedicated GPU memory in Windows Task Manager during inference. A second run on a 16 GB laptop with integrated graphics or CPU would demonstrate support for that hardware. Record timings and device details for each machine that actually ran the flow in [[setup/tested-setups|tested setups]].

### Post-demo remote access on Android

- Install the native Storic APK on the Samsung. The app talks to the same Python backend used by the desktop UI. The host keeps the archive and runs Lemonade locally. [Backend rules](../backend/README.md#native-android-and-remote-access-rules)
- Connect the Samsung and the server to the same Tailscale network. Use the owner's authorized Tailscale Serve HTTPS endpoint and keep the raw API on loopback. [Tailscale for Android](https://tailscale.com/docs/install/android) · [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve)
- Verify inside the installed app on the Samsung with Wi-Fi off and mobile data on. Open an existing test photo, upload a new one, and verify that it appears in Inbox and can be reopened after filing. Record the result in [[setup/tested-setups|tested setups]].

### Document review limits
- The demo checks whether key extracted fields are present and visible totals agree. These checks do not certify legal or tax compliance or determine when a physical original can be discarded.
- Preserve the original digital bytes. Use synthetic documents for setup, rehearsals, recordings, and the public demo. Keep real archives outside the Git checkout.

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
| Robin | Backend, Lemonade integration, merges into `main`, platform submission | `backend/`, `backend` |
| Julius | Frontend (React + TypeScript + Vite), Windows demo laptop, pitch, slides | `app/`, `frontend` |
| Almir | Prompts & quality gates: test data, scoring, [[quality-report\|quality report]] | `backend/prompts/`, `testdata/`, `prompts` |
| Nodir | Pitch & demo, timekeeper, final demo video and pitch deck | `demo/`, `README.md`, `demo` |

## Tech (details: [[decisions|Decisions]])
- Python 3.12 (`py -3.12`) & Node.js 24 (`npm.cmd` in Windows PowerShell), project in `C:\dev\localhack-team`.
- **Frontend (`app/`, port `5173`):** React + TypeScript + Vite + local CSS, strictly offline-capable (no CDN fonts/scripts). UI design reference: [Figma (`Page 4 - Fragments`)](https://www.figma.com/design/0DOf2E16cA3EQqdtXSNO4v/Hackathon-%E2%80%93-App-UI-Entwurf?node-id=52-504) and [app/README.md](../app/README.md).
- **Backend & HTTP API (`backend/api.py`, port `8000`):** FastAPI + Uvicorn + `python-multipart` wrapping the Python services (`openai 3.65.0`, `pypdf 7.2.0`, `numpy 2.5.5`, `pydantic 2.14.4`, `pytest 9.2.0`). The desktop frontend calls the loopback API. Android reuses it through an authorized proxy after the event.
- Lemonade `http://127.0.0.1:13305/api/v1` (rehearsed backup Ollama `http://127.0.0.1:11434/v1`).
- Thinking off: `extra_body={"enable_thinking": False}`. Search uses SQLite FTS5 and metadata, with model calls for search terms and evidence-based answers.
- The demo ingests text PDFs. Local extraction tools preserve page numbers for citations.

## Collaboration
- One GitHub repo for code **and** docs (`docs/` can be opened as an Obsidian vault). **Everything in the repo is in English.**
- Julius owns `frontend` and `app/`. Robin, the backend owner, works on `backend` and `backend/` from Linux and integrates into `main`.
- See the [[team-flow|team flow]] for pipeline ownership, quality gates and pitch handoffs.
- Follow the [team merge plan](../CONTRIBUTING.md). Check branch history before starting. Use a fresh task branch from `origin/main` if an old work branch has unfamiliar commits.
- Agree on the FastAPI HTTP endpoints (`backend/api.py`) and underlying Python service functions (`analyze_document`, `file_document`, `ask_archive`, `list_folders`, `list_documents`, `get_health`) in [[interface|interface]]. The frontend starts with matching mock responses (`VITE_USE_MOCK=true` via `app/src/mocks/fakeApi.ts`) while the backend connects Lemonade. Agree on interface changes together.
- Merge an early upload → optimistic auto-filing (with `Edit` override) into `main`, then merge small working changes roughly hourly during the build window. Keep `main` runnable for Windows checks while search is in progress.
- On the Windows demo laptop, pull `main` with `git pull --ff-only` and launch with `.\start.ps1 -Offline` once the app entry points are in place. Rehearse the full flow with Wi-Fi off, then tag the verified commit `demo-ready` for the pitch.
- Two agents per person (Claude, Antigravity): fixed areas or separate worktrees, never in the same file at the same time. Tentative frontend split: **Antigravity** starts on the Desktop app (`app/` desktop UI), while **Claude** starts on the Mobile app (`app/` mobile UI), both sharing `docs/interface.md`. Before every task, agents read `AGENTS.md`, `docs/context.md`, `docs/interface.md`, and their area README (`app/README.md` or `backend/README.md`).
- Every change on 11 Dec is logged with a timestamp in [[hackathon-log|hackathon log]].
