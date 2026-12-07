# Decisions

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
