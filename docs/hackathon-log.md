# Hackathon log

## Preparation

| Date | What was prepared |
|---|---|
| 8 Dec 2026 | Clarified the text-PDF and archive search plans. Aligned the API, demo scope, offline setup, and privacy rules. Prepared loopback-only launch settings, Git ignores, and frontend dependency manifests. |
| 10 Dec 2026 | Documented backend design decision to run only `Qwen3-VL-4B-Instruct-GGUF` for performance reasons and convert PDFs with `pypdf`. |
| 11 Dec 2026, 08:14 CET | Documented the Phase 2 image quality handoff, internal page checker contract and acceptance tests in `docs/image-quality.md`. Planning only. |
| 11 Dec 2026, 08:19 CET | Documented branch ownership, pull requests, conflict handling and Windows verification in `CONTRIBUTING.md`. Linked the plan from the README, agent rules and project context. |

## Event build log

Start logging event work at the organizer's build start on Fri 11 Dec 2026. Record one timestamped row per change and note any adopted template. Use this table for the README's “built today” section. Preparation counts separately.

| Time | Person | What was built | Files |
|---|---|---|---|
| | | | |
| 11 Dec 2026, 12:21 CET | Robin | Added the desktop response contract and loopback-only Lemonade client. Verified health with cached Qwen on Linux CPU. | backend/__init__.py backend/config.py backend/schemas.py backend/local_ai.py |
| 11 Dec 2026, 12:21 CET | Robin | Added bounded PDF extraction, safe filing with rollback, and page-level SQLite FTS5 search. | backend/pdf_extract.py backend/storage.py backend/db.py |
| 11 Dec 2026, 12:21 CET | Robin | Connected seven loopback routes, preview checks, explicit filing and cited answers. Uvicorn passed five synthetic fixtures with mocked inference. | backend/api.py backend/services.py backend/prompts_default.py |
