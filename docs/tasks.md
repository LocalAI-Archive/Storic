# Tasks

## Until Thu 10 Dec (preparation, no code for the main feature)

### Everyone
- [ ] Work through the [[setup/laptop-checklist|laptop checklist]] on your own laptop
- [ ] Record results in [[setup/tested-setups|tested setups]]
- [ ] Rehearse the offline prep checks for the model, wheelhouse, and blank UI starter
- [ ] Clone the repo, check out your branch, optionally open `docs/` as an Obsidian vault
- [ ] Read `AGENTS.md` and the [[context|project context]]

### Julius (frontend, pitch, slides)
- [x] Decide the product name (`Attic`, renamed to `Storic` on 11 Dec), update `context.md` and the README title
- [ ] Confirm the team name
- [x] Find persons 3 and 4 (4 people are required): Almir and Nodir
- [x] Draft the Fragments design in Figma. Use it as the visual reference for the desktop product and future mobile work.
- [ ] Prepare the blank frontend starter outside the app, pin packages and lockfile, and test a clean offline install and build per the [[setup/laptop-checklist|laptop checklist]]
- [ ] Draft problem sentence and hook for the [[pitch/pitch-notes|pitch]]
- [ ] Create the slide skeleton from the [[pitch/slides-outline|slides outline]] (no screenshots yet)
- [ ] Get an HDMI adapter

### Robin (backend)
- [ ] Verify local JSON chat with the demo model, the SQLite FTS5 probe, and offline model startup
- [ ] Check `/health` and `/stats` field names (badge)
- [ ] Agree on the [[interface|interface]] (FastAPI HTTP endpoints in `backend/api.py` + Python service functions, `doc_type` list, folder rules, `quality` traffic light) with Julius
- [ ] Verify a clean offline installation of the pinned Python requirements from the wheelhouse
- [ ] Decide branch/merge routine

### Almir (prompts & quality)
- [ ] 15–20 realistic **fake** documents in `testdata/` (text PDFs for invoices, contracts, and insurance letters plus unreadable PDF fixtures; no real personal data)
- [ ] Expected results per document (type, date, folder) as a table for scoring
- [ ] 10 search questions with the expected document

### Nodir (pitch & demo)
- [ ] Verify the single demo chat model and installer are available on the demo laptop and USB
- [ ] Record the offline prep checks on the demo laptop
- [ ] Test screen recording (backup video)
- [ ] Check the submission form on the platform (does the repo need to be public?)

## Hackathon day, Fri 11 Dec

### Everyone
- [ ] Log every change with a timestamp in the [[hackathon-log|hackathon log]]
- [ ] Small commits, merge into `main` every hour

### Julius
- [ ] Build React + Vite UI (`app/`) against mock API (`VITE_USE_MOCK=true`), then connect to the loopback API launched by `start.ps1`
- [ ] Text PDF picker, read-only extracted fields and editable name/folder, optimistic auto-filing (no manual confirmation for confidence >= 0.6, Edit override), cited pages, and local model/device badge
- [ ] Keep the pitch and slides aligned with the verified desktop flow
- [ ] Rehearse the pitch 3× with a stopwatch

### Robin
- [ ] Service functions + FastAPI endpoints (`backend/api.py`: `/api/health`, `/api/documents/analyze`, `/api/documents/file`), end-to-end after 90 min
- [ ] `/api/ask` (`ask_archive`), `/api/folders`, `/api/documents`, `/api/documents/{document_id}/file` for the desktop flow
- [ ] Run the contract acceptance checks, including unreadable PDFs, idempotent repeated filing, restricted destinations, and search fallbacks
- [ ] Merges into `main`, watch the feature freeze
- [ ] Submit the repo, demo video and deck PDF on the Copernicus platform by 17:40 (team owner)

### Almir
- [ ] Iterate prompts in `backend/prompts/`, score with the test data
- [ ] Pick the final 2–3 demo documents and the demo question
- [ ] Fill in the [[quality-report|quality report]] and send it to Nodir: first numbers by 15:00, final numbers by the 16:30 feature freeze

### Nodir
- [ ] Copy the numbers from the [[quality-report|quality report]] into the [[pitch/jury-questions|jury answers]] and slides
- [ ] Timekeeper (milestones from the [[schedule|schedule]])
- [ ] Run the full [[setup/offline-test|offline test]] with `.\start.ps1 -Offline` on the demo laptop
- [ ] Record the backup video as soon as the flow works
- [ ] README "Built today vs. prepared" from the log
- [ ] Send the final demo video and deck PDF to Robin by 17:25
