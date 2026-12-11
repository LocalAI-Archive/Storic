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
| 12:25 | Julius | Document complete Figma design tokens, all 9 screens, glass shard styling, and 3D galaxy zoom animation specs | app/README.md, docs/hackathon-log.md |
| 12:34 | Julius | Align API contract and project docs on optimistic auto-filing (no manual confirmation gate) and single model Qwen3-VL-4B-Instruct-GGUF | docs/interface.md, README.md, docs/decisions.md, docs/schedule.md, docs/tasks.md, docs/hackathon-log.md |
| 12:40 | Julius | Build Attic Desktop Frontend in app/ (Home optimistic auto-filing + Edit, Search Q&A + sources, Folders 3D galaxy zoom + inspector, Settings placeholders, loopback client + offline mock API) | app/, docs/hackathon-log.md |
| 12:53 | Julius | Match Figma Desktop galaxy SVGs, floating shards, and crystal icons locally; implement 3-phase fade-out -> zoom -> fade-in page transitions and clean unused helper | app/src/, docs/hackathon-log.md |
| 13:34 | Julius | Rework Desktop galaxy zoom so folder and document shards fly out of the galaxy band into their header/row slots matching Figma 750 ms Smart Animate | app/src/, docs/hackathon-log.md |
| 14:05 | Julius | Upgrade Desktop animations to 60fps compositor layers (pre-baked canvas starfield/beam, batched WAAPI shard flights, CSS fade-up), rebrand Attic to Storic with GitHub logos, fix client/mock/UI bugs, and add hardened Electron desktop window | app/, docs/hackathon-log.md |
| 14:11 | Julius | Add multi-resolution Windows Storic ICO icon and hidden VBS launcher with attach-if-running support for desktop shortcut | app/public/logo-mark.ico, app/electron/, docs/hackathon-log.md |
