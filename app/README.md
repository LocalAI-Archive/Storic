# app/ – Frontend (Julius)

Build the React, TypeScript, and Vite product UI during the event. Prepare dependencies in a blank starter using the [laptop checklist](../docs/setup/laptop-checklist.md).

## Windows and offline setup

- Use Node.js 24 and `npm.cmd` in PowerShell. Reuse the prepared `package.json` and `package-lock.json`. Cache packages on the demo laptop and verify the blank starter with `npm.cmd ci --offline` and an offline build.
- Bundle fonts and icons locally. Launch the demo with `.\start.ps1 -Offline` from the repo root.
- The [API contract](../docs/interface.md) defines requests and responses. The launcher defaults to `VITE_API_BASE_URL=http://127.0.0.1:8000/api`. While the backend is being built, set `VITE_USE_MOCK=true` and serve matching fixtures through the same API client. Use the real backend for rehearsal.

## Desktop demo

1. **Home:** Local model/device badge, PDF picker, and a review card. Display an unreadable PDF error with a way to choose another file. Show extracted fields as read-only, with skipped-page, plausibility, and low-confidence warnings where applicable.
2. **Confirm filing:** Show the suggested filename (`YYYY_MM_DD_Company_ShortSlug.pdf`) and folder. Only these two values are editable. Call `POST /api/documents/file` when the user explicitly confirms each upload, then display the final filename.
3. **Search:** Show the answer and clickable sources with the cited page. Show a no-match or insufficient-evidence message without source cards. Show API failures as errors.
4. **Folders:** Render the seven categories returned by the API (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`). List filed PDFs by folder and open them through the filed-document endpoint.

Keep HTTP calls and types together in `app/src/api/`, mock fixtures in `app/src/mocks/`, and screen components in `app/src/pages/`.

## Post-demo design

Mobile photo capture, image quality checks, deadline cards, and galaxy transitions follow after the event. The Figma reference includes dark charcoal surfaces, translucent cards, and a separate mobile layout.

- Figma file: [Hackathon – App UI Entwurf (`Page 4 - Fragments`)](https://www.figma.com/design/0DOf2E16cA3EQqdtXSNO4v/Hackathon-%E2%80%93-App-UI-Entwurf?node-id=52-504)

### 3-Phase 3D Galaxy Zoom Transition (`GalaxyBackground.tsx`)

- Use an isolated Canvas/WebGL background and transition. At rest, show a diagonal band with one tiny shard per folder category (7 shards: `Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`).
- On opening **Folders**, fade the UI out (`0–150 ms`), zoom the camera while the 7 shards align to the folder icons (`120–750 ms`), then fade in titles, counts, and rows (`650–850 ms`). Reverse the sequence on leaving **Folders**.
