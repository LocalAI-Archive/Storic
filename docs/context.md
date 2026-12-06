---
type: project-context
updated: 2026-12-06
---

# Project context

> Required reading for every agent before every task (see `AGENTS.md`).

## The idea
**Working title:** _[product name – to be decided]_ (repo: `LocalAI-Archive/AEY`, renamed once the team name is set)

**One-liner:** A private document archive on your own computer. Drop in a document, the local AI names it and files it in the right folder, and later you find it again by simply asking.

- **Users:** households, freelancers and small businesses with lots of paperwork (invoices, contracts, warranties, bank and insurance letters, terms and conditions).
- **Problem:** Important documents end up scattered and badly named. When you need one (e.g. a warranty claim), you can't find it. Cloud tools could help, but people don't want to upload bank, health or rental documents.
- **Why local:** The documents are private. The main model runs on the laptop via Lemonade; nothing leaves the device and it works offline.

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
| Should | Scans/photos via the vision model; "unsure → ask the user" instead of filing wrongly |
| Could | Deadline radar (warranty end, cancellation periods, due dates) |
| Vision only (pitch, not built) | Always-on in Docker, access from phone, open interface for own tools |

**Not building:** folder watching, cloud sync, user accounts, own OCR, fine-tuning.

### Local model and its role
- **Main model / orchestrator:** `Qwen3-4B-Instruct-2507-GGUF` – extracts fields as JSON, decides name and folder, answers search questions.
- **Vision:** `Qwen3-VL-4B-Instruct-GGUF` – reads scans and photos.
- **Search:** `Qwen3-Embedding-0.6B-GGUF` + `bge-reranker-v2-m3-GGUF`, NumPy index.

### Open questions
- Product/team name.
- UI language: English (pitch is in English); demo documents may be German or English.
- Docker for the demo or native only (recommendation: native for the demo, Docker as next step).

## Event
> Official rules: [[challenge-rules|Challenge rules]].

- **LOCAL HACK | Copernicus Berlin × AMD**, Fri **11 Dec 2026**, Berlin. Platform: localhack.copernicusberlin.org
- 10:00 check-in → AMD workshop → team building → **5 h build time**.
- **Deadline approx. 18:00** via the platform, target: submitted by **17:40**.
- **Task:** an AI app that helps people with a real task.
- **Must:** the **main AI model runs locally** (core feature or orchestrator). Show which model runs locally and its role. A local model as a small extra is not enough.
- **Recommended:** Lemonade, GAIA (AMD).
- **Allowed:** boilerplate, templates, libraries. **Main features must be built during the 5 h**, otherwise disqualification.
- **Submission:** repo with setup instructions · README (what was built, which libraries/templates) · PDF slides and/or pitch video (problem, main feature, local model).
- **Stage:** max **2 min** demo + jury questions. No published criteria, the jury ranks.
- **Team size:** 4 people required (3 only in exceptional cases).

## Team
| Person | Role | Folder / branch |
|---|---|---|
| Julius | Frontend (Streamlit), pitch, slides | `app/`, `frontend` |
| _Teammate (name to follow)_ | Backend, Lemonade integration, merges into `main` | `backend/`, `backend` |
| _Person 3 (open)_ | Backend generalist / prompts & quality | `backend/prompts/`, `testdata/`, `prompts` |
| _Person 4 (open)_ | Pitch & demo, timekeeper | `demo/`, `README.md`, `demo` |

## Tech (details: [[decisions|Decisions]])
- Python 3.12 (`py -3.12`), project in `C:\dev\localhack-team`.
- Streamlit 1.68.0 (plan B Gradio 6.33.0), openai 3.65.0, pypdf 7.2.0, numpy 2.5.5, pydantic 2.14.4, pytest 9.2.0.
- Lemonade `http://localhost:13305/api/v1` (backup Ollama `http://localhost:11434/v1`).
- Thinking off: `extra_body={"enable_thinking": False}`. Agent without a framework (max. 5 steps). NumPy instead of a vector DB.
- NPU: whispercpp-NPU, FLM and ryzenai-llm are mutually exclusive.
- PDFs with a text layer → pypdf; scans/photos → vision model (no separate OCR).

## Collaboration
- One GitHub repo for code **and** docs (`docs/` can be opened as an Obsidian vault). **Everything in the repo is in English.**
- One branch per person, merge into `main` roughly every hour (backend).
- Change the interface only after agreement: [[interface|Interface]]. Until then the frontend works with fake responses in exactly this structure.
- Two agents per person (Claude, Antigravity): fixed areas or separate worktrees, never in the same file at the same time.
- Every change on 11 Dec is logged with a timestamp in [[hackathon-log|hackathon log]].
