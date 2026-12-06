# backend/ – Backend (Lemonade integration)

Branch `backend`. **No main feature yet** (built from the start of the build phase on 11 Dec).

- One central module (e.g. `backend/local_ai.py`) is the **only** place with URL and model names; values come from `.env`.
- `localhost` only, no cloud APIs. Send `extra_body={"enable_thinking": False}` with every chat request.
- Functions and return format as described in `docs/interface.md`.
- `backend/prompts/`: prompts (prompts & quality area, branch `prompts`).
