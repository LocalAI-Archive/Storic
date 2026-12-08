# Decisions

## Current decisions (2026-12-08)

- Run the native Windows demo with one local chat model via Lemonade. Support text PDFs, explicit filing, and SQLite FTS5 search with cited pages. Follow [project context](context.md) for scope and [schedule](schedule.md) for milestones.
- Treat the [API contract](interface.md) as the current implementation plan. Only name and folder are editable. Receipt checks signal plausibility. Unreadable PDFs return HTTP 422. Search broadens an empty query and requires page evidence for factual answers.
- Keep the desktop launcher on loopback, use tested offline package caches, and keep the demo archive and generated artifacts out of Git. Use synthetic data for all public material. Apply [remote access rules](../backend/README.md#native-android-and-remote-access-rules) for the later Android deployment.

## Decision history

The entries below record earlier choices. The current section supersedes earlier decisions on demo scope, dependencies, packaging, security, and API behavior.

| Date | Decision | Reason | Who |
|---|---|---|---|
| 2026-12-06 | Python 3.12 (`py -3.12`), project in `C:\dev\localhack-team` | Streamlit ≥ 1.66 needs Python ≥ 3.11; OneDrive paths cause file locks | Julius |
| 2026-12-06 | Frontend Streamlit 1.68.0, plan B Gradio 6.33.0 | File upload, chat and streaming built in | Julius |
| 2026-12-06 | openai 3.65.0, pypdf 7.2.0, numpy 2.5.5, pydantic 2.14.4, pytest 9.2.0 | Pinned and tested against a mock; pypdf instead of PyMuPDF because of AGPL | Julius |
| 2026-12-06 | Lemonade at `http://localhost:13305/api/v1`, backup Ollama `http://localhost:11434/v1` | AMD recommendation, one API for text/speech/vision; port 8000 is outdated | Julius |
| 2026-12-06 | Text/JSON/tools: `Qwen3-4B-Instruct-2507-GGUF` (Ollama `qwen3:4b-instruct-2507-q4_K_M`) | No thinking, stable Hermes tool format, 2.5 GB | Julius |
| 2026-12-06 | Vision: `Qwen3-VL-4B-Instruct-GGUF` (iGPU); NPU only via `qwen3vl-it-4b-FLM` | The `-NPU` variant has no `vision` label | Julius |
| 2026-12-06 | Document search: `Qwen3-Embedding-0.6B-GGUF` + `bge-reranker-v2-m3-GGUF`, NumPy instead of a vector DB | Good multilingual retrieval on 16 GB; Chroma tries to reach the internet offline | Julius |
| 2026-12-06 | Thinking off: `extra_body={"enable_thinking": False}` | Lemonade handles it reliably, saves tokens | Julius |
| 2026-12-06 | Agent without a framework: OpenAI SDK + own loop (max. 5 steps, last one without tools, Pydantic, dedupe) | Frameworks pull in 28–69 packages and harmful defaults | Julius |
| 2026-12-06 | NPU rule: whispercpp-NPU, FLM, ryzenai-llm are mutually exclusive | Lemonade docs, multi-model.md | Julius |
| 2026-12-06 | One GitHub repo (`LocalAI-Archive/AEY`) for code + docs, one branch per person | No Google Drive; git history proves "built today" | Julius |
| 2026-12-06 | `AGENTS.md` in the repo root applies to Claude (via `CLAUDE.md` → `@AGENTS.md`) and Antigravity (reads `AGENTS.md` in the workspace root, per antigravity.google/docs/rules) | One source of rules for both agents | Claude |
| 2026-12-06 | **Idea: private document archive** – upload → local AI extracts facts → rename + file into folders → natural-language search with source | Matches two official example ideas; strong privacy reason for local AI | Julius + teammate |
| 2026-12-06 | **Everything in the repo is in English**; people may prompt agents in German | Event and pitch are in English | Julius |
| 2026-12-07 | Photo quality check as traffic light: deterministic image checks (OpenCV) first, VLM only extracts fields, arithmetic cross-check; originals stored unchanged with SHA-256 | Research: small VLMs miss blur and hallucinate values; GoBD requires legible, complete, unchanged images | Julius |
| 2026-12-07 | Switch frontend from Streamlit to React + TypeScript + Vite + Tailwind CSS + Framer Motion (`app/`, port `5173`) and expose backend via FastAPI HTTP API (`backend/api.py`, port `8000`) | Dark charcoal glass-shard Figma UI, edge scroll fades/progressive blur, mobile camera capture, and 3-phase 3D galaxy zoom transition require a custom web UI; FastAPI provides one unified HTTP API for both web UI and native Android app | Julius |
| 2026-12-06 | Only product-relevant files in the repo; research and templates stay local in `_local/` (git-ignored) | Clean repo for the jury | Julius |
| 2026-12-08 | Backend phasing: Phase 1 (until T+1:30) strictly text PDFs via `pypdf` + `Qwen3-4B-Instruct-2507-GGUF`; Phase 2 photos/scans via `Qwen3-VL-4B-Instruct-GGUF`; OpenCV quality check, Tailscale/Android acceptance, Docker trial, and model selector only after native Windows demo passes | Keeps the 6 h hackathon build realistic for one backend developer and avoids Windows Tesseract/OpenCV setup risk on the critical path | Backend + Julius |
| 2026-12-08 | Persistence & search index: single local SQLite database (`ARCHIVE_DIR/.attic/index.db`) with FTS5 full-text search over extracted page text + metadata; optional NumPy embeddings only later if needed | Built into Python stdlib, zero extra dependencies, survives restarts and Docker mounts, and avoids `max_loaded_models=2` model-swapping latency | Backend |
| 2026-12-08 | Fixed top-level folders (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`); agreed filename format `YYYY_MM_DD_Company_ShortSlug.ext` (no `doc_type` in filename) | Folder already encodes the document type; consistent Windows-safe names make archive browsing and retrieval predictable | Backend + Julius |
| 2026-12-08 | **Only one folder level:** documents go directly into one of the fixed folders (`archive/Invoices/…`), no subfolders such as `Invoices/Electronics` | Simpler for the 4B model, the UI (one shard per folder) and the backend path checks | Julius |
| 2026-12-08 | `POST /api/ask` uses a fixed 2-step retrieval flow: (1) short LLM call extracts DE/EN search keywords + optional folder/date filters → SQLite FTS5 + metadata search (with summary fallback), (2) LLM answers strictly from retrieved passages while backend attaches `sources` deterministically | More reliable and faster to debug on a 4B model than a 5-step tool loop, and handles DE/EN language mix and relative dates cleanly | Backend |
| 2026-12-08 | Text-PDF `quality` is computed deterministically via `pypdf` extraction/readability checks; `GET /api/deadlines` is served from SQLite (`{"deadlines": [...]}`) populated by the LLM during analysis and left empty when no concrete deadline exists (e.g. monthly-cancellable contracts) | Keeps text-PDF quality useful without OpenCV and avoids hallucinated or noisy deadlines | Backend + Julius |
| 2026-12-08 | Backend config driven by `.env` (`BACKEND_HOST`, `BACKEND_PORT`, `CORS_ORIGINS`, `LEMONADE_BASE_URL`, `ARCHIVE_DIR`) with no auth overhead during the hackathon | Keeps backend Tailscale- and Docker-ready from day 1 without adding extra complexity before the native Windows demo passes | Backend |
| 2026-12-08 | Pin FastAPI backend stack to latest versions as of 2026-12-08 14:54 CET (`fastapi==0.165.2`, `uvicorn==0.56.0`, `python-multipart==0.0.34`, `python-dotenv==1.2.4`, `httpx==0.29.0`) | Aligns Linux dev environment and Windows demo laptop on one exact set of current versions | Backend + Julius |
| 2026-12-08 | Proposed contract clarification: unreadable PDFs return HTTP 422 / `invalid_input`. Partially readable PDFs warn about skipped pages and keep original page numbers. | Gives the UI one recovery path for unreadable PDFs and keeps citations aligned with the original. | Pending frontend and backend review |
| 2026-12-08 | Proposed search clarification: approximate dates and inferred folders affect ranking. Empty results get one broader pass, and answers require verified references to retrieved pages. | Reduces missed results and distinguishes a failed search from a valid response with no supporting pages. | Pending frontend and backend review |
| 2026-12-08 | Wrap the React + Vite frontend (`app/`) in **Electron** so Attic runs as a standalone native Windows desktop application rather than a browser tab | Gives users a real desktop app window with its own icon and without browser chrome, while keeping 100% of the React + TypeScript + Tailwind + Canvas codebase | Julius |
