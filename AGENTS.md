# Rules for all agents 
This file is the single source of rules. Claude Code reads it via `CLAUDE.md`; Antigravity reads `AGENTS.md` in the workspace root automatically.

1. **Language:** Answer the user in the language they write in (German or English). Write everything that goes into the repo in **English**: code, comments, docs, commit messages, UI text and prompts.
2. Before every task, read `docs/context.md`. For anything between frontend and backend, also read `docs/interface.md`. Also read your area README (`app/README.md` for frontend, `backend/README.md` for backend).
3. **No cloud APIs in app code** (no OpenAI, Anthropic, Gemini, etc.). All model calls go to the local server; URL and model names come only from `.env` via one central module.
4. Stay in your area (folder/branch of the responsible person). Change `docs/interface.md`, `requirements.txt` or `AGENTS.md` only after asking.
5. Keep scope small: everything must be done in 6 hours and work in a 2-minute demo. One flow that runs reliably beats three half-finished ones.
6. No code for the main feature before the build phase starts on 11 Dec 2026. Code adopted from prepared templates must be logged in `docs/hackathon-log.md`.
7. After every working step: small commit with a clear message, plus an entry in `docs/hackathon-log.md`.
8. New dependencies only with an exact version and only if they work offline (no downloads at runtime, no CDN fonts, no telemetry).
9. Mark anything untested explicitly. Trust `docs/setup/tested-setups.md` over assumptions.
10. Windows 11: PowerShell commands, `py -3.12`, Node.js 24 (`npm.cmd` in PowerShell if scripts are restricted), no OneDrive paths, port `8000` for FastAPI backend, port `5173` for React/Vite frontend, port `13305` for Lemonade.
11. Only things that belong to the final product go into the repo. Personal notes, research and drafts stay outside (`_local/` is git-ignored).

## Areas

Follow the [team merge plan](CONTRIBUTING.md). Use a work branch and a pull request into `main`. Robin coordinates merges. Never push directly to `main` or force-push a shared branch.

| Area | Folder | Branch |
|---|---|---|
| Frontend (Julius) | `app/` | `frontend` |
| Backend (Robin) | `backend/` | `backend` |
| Prompts & quality (Almir) | `backend/prompts/`, `testdata/` | `prompts` |
| Demo & submission (Nodir) | `demo/`, `README.md` | `demo` |

Never let two agents edit the same file at the same time. Use separate git worktrees for parallel work.
