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
| 12:54 | Nodir | Named the team (Robin, Julius, Amir, Nodir) in the docs and added the quality report template Amir fills in for the pitch numbers. Docs only. | `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/context.md`, `docs/tasks.md`, `docs/image-quality.md`, `docs/pitch/jury-questions.md`, `docs/quality-report.md` |
| 13:08 | Nodir | Added the team flow: pipeline owners, quality gates G0–G6 and pitch handoffs. Docs only. | `docs/team-flow.md`, `docs/context.md`, `CONTRIBUTING.md` |
| 14:04 | Nodir | Rewrote the pitch notes for a video-first pitch and added the 50-second live script and the on-premise next step. Docs only. | `docs/pitch/pitch-notes.md` |
| 14:08 | Nodir | Added the demo video brief: capture spec and handoff for Julius, shot list with voiceover script, edit steps. Docs only. | `demo/video-brief.md` |
