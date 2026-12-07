# backend/ – Backend (Lemonade integration)

Branch `backend`. **No main feature yet** (built from the start of the build phase on 11 Dec).

- Develop on Linux with Python 3.12. **Windows 11 is the demo and compatibility target.** Use platform-independent filesystem operations, keep the archive path configurable, and verify the filing flow and local Lemonade on the actual Windows demo laptop.
- One central module (e.g. `backend/local_ai.py`) is the **only** place with URL and model names; values come from `.env`.
- Use only the local Lemonade server. The native Windows setup connects through `localhost`; the Docker trial uses a host endpoint reachable from the container. Send `extra_body={"enable_thinking": False}` with every chat request.
- Functions and return format as described in `docs/interface.md`.
- `backend/prompts/`: prompts (prompts & quality area, branch `prompts`).

## Native Android and remote access rules

- **Attic for Android is a native installable app.** The app renders its own screens and uses Android's system photo picker. A browser page, home-screen web shortcut, or WebView wrapper does not satisfy this requirement.
- **The phone must work over mobile data.** The Android app connects to a configurable private HTTPS address on the owner's Tailscale network. Restrict the API to authorized tailnet clients and leave Lemonade accessible only to the backend on the host. The server stays online while remote access is in use.
- **Reuse the Python backend.** Add a small HTTP API for listing and opening saved photos, uploading to Inbox, and confirming filing. Call the same backend functions used by the desktop UI. Use document IDs at the API boundary and resolve storage paths on the server. Keep the existing desktop Python contract and agree on the Android API with the frontend owner before implementation.
- **Acceptance test on the Samsung.** Install and launch the Attic APK. With Wi-Fi off and mobile data on, connect Tailscale, open an existing archived photo, upload a new test photo, verify it in Inbox, then confirm filing and reopen it in the app. Record the result in [tested setups](../docs/setup/tested-setups.md).

## Demo rehearsal and Docker trial

1. **Rehearse natively on Windows first.** On Julius's laptop, launch from `main` with `.\start.ps1` and local Lemonade. With Wi-Fi off, run upload → preview → confirm → file → ask and verify the cited page. Record startup time and response time for the test document and question.
2. **Try Docker if the native rehearsal passes and time remains before the feature freeze.** Package the app and Python backend in one container for easier installation. Keep Lemonade native on Windows, mount persistent storage for the archive and search index, and verify that the container can reach Lemonade.
3. **Compare on the same laptop.** Use the same model, document, and question. Compare installation steps, startup time, and response time. Repeat the offline flow and recreate the container to verify that the filed PDF still appears in search. Record measured results in [tested setups](../docs/setup/tested-setups.md).
4. **Choose the pitch setup after rehearsal.** Use Docker if it passes the full rehearsal, makes setup easier, and keeps the demo responsive. Keep the verified native setup ready as a fallback.
