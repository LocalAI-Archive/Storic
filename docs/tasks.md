# Tasks

## Until Thu 10 Dec (preparation, no code for the main feature)

### Everyone
- [ ] Work through the [[setup/laptop-checklist|laptop checklist]] on your own laptop
- [ ] Record results in [[setup/tested-setups|tested setups]]
- [ ] Run the [[setup/offline-test|offline test]] once
- [ ] Clone the repo, check out your branch, optionally open `docs/` as an Obsidian vault
- [ ] Read `AGENTS.md` and the [[context|project context]]

### Julius (frontend, pitch, slides)
- [x] Decide product/team name (`Attic`), update `context.md` and the README title
- [ ] Find persons 3 and 4 (4 people are required)
- [x] Design desktop & mobile UI in Figma (`Page 4 - Fragments`): upload/camera capture → review card → ask with sources → Folders with 3D glass shards
- [ ] Pre-cache offline frontend npm packages in `app/` and verify `npm.cmd run build` offline before 11 Dec
- [ ] Draft problem sentence and hook for the [[pitch/pitch-notes|pitch]]
- [ ] Create the slide skeleton from the [[pitch/slides-outline|slides outline]] (no screenshots yet)
- [ ] Get an HDMI adapter

### Backend (teammate)
- [ ] Test against real Lemonade: chat with JSON output, vision with a photo, embedding, rerank
- [ ] Check `/health` and `/stats` field names (badge)
- [ ] Agree on the [[interface|interface]] (FastAPI HTTP endpoints in `backend/api.py` + Python service functions, `doc_type` list, folder rules, `quality` traffic light) with Julius
- [ ] Verify offline Python wheelhouse includes `fastapi`, `uvicorn`, `python-multipart`, and `opencv-python-headless`
- [ ] Decide branch/merge routine

### Person 3 (backend generalist / prompts & quality)
- [ ] 15–20 realistic **fake** documents in `testdata/` (invoices, contracts, insurance letters, a photo of a receipt; no real personal data)
- [ ] Expected results per document (type, date, folder) as a table for scoring
- [ ] 10 search questions with the expected document

### Person 4 (pitch & demo)
- [ ] Lemonade + models on all laptops (check USB copy)
- [ ] Offline test on every laptop
- [ ] Test screen recording (backup video)
- [ ] Check the submission form on the platform (does the repo need to be public?)

## Hackathon day, Fri 11 Dec

### Everyone
- [ ] Log every change with a timestamp in the [[hackathon-log|hackathon log]]
- [ ] Small commits, merge into `main` every hour

### Julius
- [ ] Build React + Vite UI (`app/`) against mock API (`VITE_USE_MOCK=true`), then connect `http://localhost:8000/api`
- [ ] Camera/upload capture, photo quality traffic light (`red`/`yellow`/`green`), and `Julius-PC · local` status badge
- [ ] Keep the pitch notes from hour 1, slides PDF from hour 3
- [ ] Rehearse the pitch 3× with a stopwatch

### Backend
- [ ] Service functions + FastAPI endpoints (`backend/api.py`: `/api/health`, `/api/documents/analyze`, `/api/documents/file`), end-to-end after 90 min
- [ ] `/api/ask` (`ask_archive`), `/api/folders`, `/api/documents`, `/api/documents/{document_id}/file` (shared with web UI & native Android app)
- [ ] Handle the error cases from the interface
- [ ] Merges into `main`, watch the feature freeze

### Person 3
- [ ] Iterate prompts in `backend/prompts/`, score with the test data
- [ ] Pick the final 2–3 demo documents and the demo question

### Person 4
- [ ] Timekeeper (milestones from the [[schedule|schedule]])
- [ ] Offline test of the finished flow
- [ ] Record the backup video as soon as the flow works
- [ ] README "Built today vs. prepared" from the log
- [ ] Submit by 17:40
