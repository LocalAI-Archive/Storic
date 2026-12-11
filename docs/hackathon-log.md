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
| 12:25 | Julius | Document complete Figma design tokens, all 9 screens, glass shard styling, and 3D galaxy zoom animation specs | app/README.md, docs/hackathon-log.md |
| 12:34 | Julius | Align API contract and project docs on optimistic auto-filing (no manual confirmation gate) and single model Qwen3-VL-4B-Instruct-GGUF | docs/interface.md, README.md, docs/decisions.md, docs/schedule.md, docs/tasks.md, docs/hackathon-log.md |
| 12:40 | Julius | Build Attic Desktop Frontend in app/ (Home optimistic auto-filing + Edit, Search Q&A + sources, Folders 3D galaxy zoom + inspector, Settings placeholders, loopback client + offline mock API) | app/, docs/hackathon-log.md |
| 12:53 | Julius | Match Figma Desktop galaxy SVGs, floating shards, and crystal icons locally; implement 3-phase fade-out -> zoom -> fade-in page transitions and clean unused helper | app/src/, docs/hackathon-log.md |
| 13:34 | Julius | Rework Desktop galaxy zoom so folder and document shards fly out of the galaxy band into their header/row slots matching Figma 750 ms Smart Animate | app/src/, docs/hackathon-log.md |
| 11 Dec 2026, 14:05 CET | Robin | Integrated backend and desktop, preserved both logs and updated Windows startup. Linux passed 127 tests, Node 24 build, type check and desktop client to Uvicorn PDF round trip with mocked inference. Windows GPU pending. | README.md, docs/hackathon-log.md, app/, backend/ |
| 14:05 | Julius | Upgrade Desktop animations to 60fps compositor layers (pre-baked canvas starfield/beam, batched WAAPI shard flights, CSS fade-up), rebrand Attic to Storic with GitHub logos, fix client/mock/UI bugs, and add hardened Electron desktop window | app/, docs/hackathon-log.md |
| 11 Dec 2026, 14:08 CET | Robin | Integrated the latest Storic desktop window and documented startup. Vite build, TypeScript, Electron syntax and the PDF client round trip passed. Windows Electron runtime pending. | README.md, docs/hackathon-log.md, app/ |
| 14:11 | Julius | Add multi-resolution Windows Storic ICO icon and hidden VBS launcher with attach-if-running support for desktop shortcut | app/public/logo-mark.ico, app/electron/, docs/hackathon-log.md |
| 12:55 | Julius | Phone app scaffold (`mobile/`) with Mobile Home from Figma, API client + mock, galaxy background with zoom stages, tab bar, optimistic auto-filing | mobile/, .gitignore |
| 13:15 | Julius | Phone app Search (ask, cited source card, follow-ups), Folders with glass shards and galaxy zoom stages, folder detail, Settings with live health values | mobile/ |
| 13:05 | Julius | Native Android shell with Capacitor 9.1.1 (`mobile/android`), debug APK built and launched on the Pixel emulator | mobile/android/, mobile/capacitor.config.ts, mobile/package.json |
| 13:25 | Julius | Galaxy zoom reworked to match Figma: clockwise rotation, 750 ms Smart Animate curve, folder and document shards fly out of the galaxy into their rows, rows fade in after the camera move, GPU layers only while moving | mobile/src |
| 13:45 | Julius | Phone: fade mask above tab bar and search input now works on Android (alpha gradient in px instead of luminance SVG mask); galaxy zoom and shard flights moved to compositor animations (CSS transitions, Web Animations API) for smooth playback on the phone | mobile/src |
| 13:55 | Julius | Phone: bottom padding follows the tab bar so the last card always scrolls clear of the fade; health polling pauses in the background; light system bar icons via Capacitor SystemBars | mobile/ |
| 14:25 | Julius | Integration branch: phone app + Tailscale backend option + desktop launcher merged onto main; backend user messages say Storic; phone handles a health reply without a loaded model (null `active_model`/`device`) | backend/, mobile/src, tests/ |
| 14:35 | Julius | Phone branding: Storic adaptive launcher icon (all densities, dark background, themed monochrome layer), legacy and round icons, dark splash with the mark incl. Android 12+ system splash, Storic logo in the Home header | mobile/android/app/src/main/res, mobile/src, docs/hackathon-log.md |
| 12:54 | Nodir | Named the team (Robin, Julius, Almir, Nodir) in the docs and added the quality report template Almir fills in for the pitch numbers. Docs only. | `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/context.md`, `docs/tasks.md`, `docs/image-quality.md`, `docs/pitch/jury-questions.md`, `docs/quality-report.md` |
| 13:08 | Nodir | Added the team flow: pipeline owners, quality gates G0–G6 and pitch handoffs. Docs only. | `docs/team-flow.md`, `docs/context.md`, `CONTRIBUTING.md` |
| 14:04 | Nodir | Rewrote the pitch notes for a video-first pitch and added the 50-second live script and the on-premise next step. Docs only. | `docs/pitch/pitch-notes.md` |
| 14:08 | Nodir | Added the demo video brief: capture spec and handoff for Julius, shot list with voiceover script, edit steps. Docs only. | `demo/video-brief.md` |
| 15:17 | Nodir | Rewrote the video brief as a capture script for Julius's Claude and a production guide for the final video and deck. Moved the platform submission to Robin, corrected the teammate name to Almir and reworded the live opening line. Docs only. | `demo/video-brief.md`, `docs/tasks.md`, `docs/schedule.md`, `docs/team-flow.md`, `docs/pitch/pitch-notes.md`, `README.md`, `docs/context.md` |
| 15:36 | Nodir | Made the video brief a self-running runbook for Claude Code on the demo laptop: setup, dry run that picks only passing questions, journey and app-tour recording, handoff. Docs only. | `demo/video-brief.md` |
| 15:51 | Nodir | Added the model facts from Robin to the pitch notes, with the Q&A line on model size and the claims to avoid. Docs only. | `docs/pitch/pitch-notes.md` |
| 11 Dec 2026, 14:21 CET | Almir | Added two synthetic invoice test sets for model evaluation: 181 benchmark documents (invoice-extraction-benchmark corpus v1, CC BY 4.0) sorted by capture quality, and 175 AI-generated documents (PDF, scans, photos, XML e-invoices, Office, email, edge cases) with answer keys. Added testcase.md with pre-filled expected results; model results pending. Existing fixtures untouched. | testdata/README.md, testdata/testcase.md, testdata/real-life-testcases/, testdata/ai-generated-testcases/, docs/hackathon-log.md |
| 14:40 | Robin | Build filenames from normalized dates, senders and subjects. Added consecutive-upload and German naming regression tests. All 129 offline tests passed on Linux with mocked inference. | backend/, tests/ |
| 14:42 | Robin | Render PDFs locally with pinned PDF.js in the modal and Electron preview window. Linux Electron pixel checks passed on a filed two-page fixture, along with TypeScript and Vite build. Windows and live model pending. | app/ |
| 14:44 | Robin | Integrated the invoice test sets from main and preserved both log entries before submitting the naming and preview fixes. | docs/hackathon-log.md |
| 15:02 | Robin | Check extracted values against PDF text, show matched fields and pause auto-filing on warnings. Nine focused tests passed. All 42 supplied values were found across 14 text fixtures. | backend/, app/, tests/ |
| 15:04 | Robin | Limit follow-ups to the last question and cited documents, reset chats and collapse sources. Passed 134 tests, type check, Vite build and Linux Electron chat/reset smoke test with simulated inference. Live model unavailable. | app/, backend/, tests/ |
| 15:08 | Robin | Add German and English extraction examples contrasting invoices, contracts and insurance in the existing single model call. | backend/prompts_default.py, tests/ |
| 15:11 | Robin | Save reviewed and post-filing corrections locally and supply one matching example. PATCH keeps the document ID, original bytes and search index in sync. 139 tests, TypeScript, Vite and Linux Electron edit/reupload passed with simulated inference. | backend/, app/, tests/ |
| 15:27 | Julius | Count printed shipping, fees and discounts (other_charges) in the net + VAT = gross check, so such invoices are no longer flagged. 143 tests passed. | backend/, tests/ |
| 15:48 | Julius | The invoice test set showed the strict PDF text check stopping correct invoices (US dates, "$" instead of USD, spaced thousands). Field matches stay visible but no longer block filing; the check now also knows month names, currency symbols and spaced thousands. Testing paused after 100 of 113 digital PDFs. 149 tests passed. | backend/, tests/, testdata/ |
| 16:10 | Julius | Added a results table with only the tested rows to testcase.md and removed results of files that got no answer after the test instance was stopped. | testdata/ |
| 16:15 | Julius | Results tables in testcase.md now show batch 1 (40 digital PDFs, 28 matched, 70 %). | testdata/ |
| 16:25 | Julius | Bring the invoice test results (batch 1: 40 digital PDFs, 70 %), the totals fix for shipping, fees and discounts, and the non-blocking PDF field check to main. 148 tests passed. | backend/, tests/, testdata/ |
| 16:30 | Julius | Submission cleanup: merged the phone app, Tailscale option, test results and the demo-team docs into main; finished the README (model measurements, built today vs. prepared, phone app, architecture) and renamed the remaining Attic mentions to Storic. Docs only. | README.md, CONTRIBUTING.md, app/README.md, docs/ |
| 16:55 | Julius | Removed tests/ and testdata/ from the submission to meet the 50 MB repository limit and updated the README setup steps. | README.md, backend/README.md, tests/, testdata/ |
