# mobile/ – Storic phone app (Julius)

Phone UI for Storic built from the Figma `Mobile – *` frames (390×844) listed in [`../app/README.md`](../app/README.md#figma-frame-map-9-frames-on-page-4---fragments). Same stack and pinned versions as `app/`: React, TypeScript, Vite, Tailwind CSS 4.3.5, Framer Motion 15.0.2. It talks only to the FastAPI contract in [`../docs/interface.md`](../docs/interface.md).

A separate folder keeps the phone work out of the desktop files in `app/`, so both can be built in parallel without merge conflicts.

## Run

```powershell
cd mobile
npm.cmd ci --offline
$env:VITE_USE_MOCK = "true"; npm.cmd run dev   # http://127.0.0.1:5174
```

Vite reads `VITE_API_BASE_URL` and `VITE_USE_MOCK` from the repo root `.env`. The dev server binds to loopback. Phone access over Tailscale follows the [remote access rules](../backend/README.md#native-android-and-remote-access-rules).

## Status

| Screen | Figma node | State |
|---|---|---|
| Home | `52:847` | Built: health pill, quick ask, scan/upload (opens camera or files), optimistic auto-filing, `Needs review` sheet, recent documents |
| Search | `52:1009` | Built: question thread, cited source card with page, `Open document`, follow-up chips and floating input |
| Folders | `77:2` | Built: 7 glass shard rows with live counts, galaxy zoom stage 1 |
| Folder detail | `120:2` | Built: document rows with amounts, year filter, galaxy zoom stage 2 |
| Settings | `117:766` | Built: live connection, model and device from `/api/health`; working galaxy toggle; other switches read-only |

- **Untested:** live backend (mock only so far), real Android device, camera capture on the phone.
- `Upcoming deadlines` shows sample cards in mock mode only, because the deadline endpoint is post-demo.
- Renaming an already filed document needs a backend endpoint. `Edit` shows the values read-only until then.
- Figma assets live in `src/assets/figma/`. Inter is not bundled yet, so the UI falls back to the system font.
