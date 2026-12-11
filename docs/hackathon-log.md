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
| 11 Dec 2026, 12:23 CET | Robin | Added acceptance and security tests. Linux 79/79 passed. Live CPU JSON succeeded at 0.31 tokens/s, PDF analysis timed out at 120 s. Windows GPU rehearsal pending. | tests/__init__.py tests/test_backend_acceptance.py tests/test_api_security.py |
| 11 Dec 2026, 12:54 CET | Robin | Added 22 synthetic DE/EN fixtures and 12 retrieval questions. Checked PDF text, embedded attachments and XML totals. Formal standards validation pending. | testdata/expected.json testdata/pdfs testdata/xml testdata/pdf_xml |
| 11 Dec 2026, 13:00 CET | Robin | Added UBL/CII and hybrid extraction, trusted prechecked images, per-page hashes, typed downloads and saved analysis. Verified eight electronic invoices without inference. | backend/README.md backend/api.py backend/db.py backend/local_ai.py backend/pdf_extract.py backend/prompts_default.py backend/quality_checked.py backend/schemas.py backend/services.py backend/storage.py backend/xml_extract.py |
| 11 Dec 2026, 13:00 CET | Robin | Added 20 synthetic round-trip, security and quality tests. Linux pytest passed 99/99, including all 79 desktop regressions. Local CPU vision exceeded 120 seconds. | tests/test_raw_inputs.py |
| 11 Dec 2026, 13:31 CET | Robin | Verified the current backend including 24-hour draft cleanup, model JSON parsing, timeouts, vision budgets and date/folder normalization. Linux passed 127 tests and a Uvicorn XML round trip. | backend/db.py, backend/local_ai.py, backend/services.py, tests/ |
| 11 Dec 2026, 13:32 CET | Robin | Added a Windows backend setup and offline verification guide for Julius. PowerShell and live CUDA checks remain pending on Windows. | README.md, backend/README.md |
| 11 Dec 2026, 13:33 CET | Robin | Updated the clone command to the canonical Storic GitHub URL reported during publication. | README.md |
