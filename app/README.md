# app/ – Frontend (Julius)

React + TypeScript + Vite web frontend for **Attic**. Branch `frontend`. **No main feature code yet** (built from the start of the build phase on 11 Dec 2026, 12:00–18:00).

## Stack & runtime rules
- **Framework:** React + TypeScript + Vite + Tailwind CSS + Framer Motion + HTML5 Canvas (3D galaxy particle field & glass shards).
- **Node.js:** Node 24 installed locally. On Windows PowerShell, use `npm.cmd` (execution policy blocks `npm.ps1`).
- **Offline rule:** All npm dependencies, fonts, and icons must be bundled locally (`node_modules/` cached offline before 11 Dec). **Zero CDN fonts, zero runtime downloads, zero cloud APIs.**
- **Packages:** `app/package.json` pins React, React DOM, Framer Motion 15.0.2, Vite, TypeScript, the React plugin, and Tailwind CSS 4.3.5 with `@tailwindcss/vite`. An offline `npm.cmd ci` and a Tailwind + Framer Motion smoke build passed on the Windows demo laptop on 8 Dec.
- **Entry point (built on 11 Dec):** `app/package.json` (launched by `.\start.ps1`, or `.\start.ps1 -Offline` for the demo; Vite binds to `127.0.0.1:5173`).

## Backend connection & mock mode
- Talks exclusively to the FastAPI HTTP API (`backend/api.py`, default `http://127.0.0.1:8000/api`) defined in [`../docs/interface.md`](../docs/interface.md).
- Configure via `.env` / Vite env vars:
  - `VITE_API_BASE_URL=http://127.0.0.1:8000/api`
  - `VITE_USE_MOCK=true` (until `backend/api.py` is ready on 11 Dec)
- During parallel work on 11 Dec, keep all mock data inside `app/src/mocks/fakeApi.ts` matching the exact JSON envelope and DTOs in `docs/interface.md`, behind one clean API client (`app/src/api/client.ts`).

## Design reference (Figma)
- Figma file: [Hackathon – App UI Entwurf (`Page 4 - Fragments`)](https://www.figma.com/design/0DOf2E16cA3EQqdtXSNO4v/Hackathon-%E2%80%93-App-UI-Entwurf?node-id=52-504)
- **Visual style:** Deep dark charcoal (`#0A0A0C` / `#121315`) background with a dense diagonal sparkling dust + shard band running from bottom-left to top-right, keeping outer corners nearly pure black. Translucent dark glass cards (`Needs review`, `Upcoming deadlines`, `Folders`), bottom tab bar (Mobile) / left sidebar (Desktop), soft edge scroll fades with progressive blur.

## Screens & features to build on 11 Dec
1. **Home (Desktop + Mobile)**
   - Header + live status pill (`Julius-PC · local`, backed by `GET /api/health` with active model, device, and `tokens_per_s`).
   - Quick search input (`Ask your archive...`) routing to Search.
   - `Scan or upload document` button supporting desktop drag-and-drop/file picker and **mobile camera capture**:
     ```html
     <input type="file" accept="image/*,.pdf" capture="environment" />
     ```
   - `Needs review` card populated by `POST /api/documents/analyze`:
     - Show **photo quality traffic light** (`quality.status`: `red` = ask to retake photo before filing; `yellow` = confirm/edit missing fields or net + VAT mismatch; `green` = ready).
     - Show suggested filename (`YYYY_MM_DD_Company_ShortSlug.ext`), folder (`Invoices`), extracted summary/chips, confidence, and reason.
     - Actions: **Confirm** (`POST /api/documents/file` with `upload_id`) and **Edit** (rename/change folder before confirming).
   - `Upcoming deadlines` horizontal carousel (`GET /api/deadlines`) with transparent left/right edge fade masks on Mobile.
   - `Folders` grid with document counts (`GET /api/folders`) and soft bottom scroll fade + progressive blur above the dock.
2. **Search / Ask**
   - Natural-language question input, loading state, answer card, and clickable cited source passages (`POST /api/ask`) linking to document + page preview (`GET /api/documents/{document_id}/file`).
3. **Folders & Document View**
   - 7 faceted reflective glass shard icons (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`) with document counts.
   - Clicking a folder lists its archived documents (`GET /api/documents?folder=...`) with inline image/PDF preview (`GET /api/documents/{document_id}/file`).
4. **3-Phase 3D Galaxy Zoom Transition (`GalaxyBackground.tsx`)**
   - Implement as an isolated Canvas/WebGL background + Framer Motion view transition:
     - Resting state: dense diagonal band of sparkling cosmic dust + tiny shard stars (outer areas nearly black); 7 tiny (`~2–3 px`) scattered shard stars blend unobtrusively inside the band.
     - On opening **Folders**: **(1)** UI content fades out (`0–150 ms`) → **(2)** 3D camera zooms and rotates with differential parallax across depth layers while the 7 tiny folder shards emerge from the diagonal band and align smoothly into the 7 `40×40 px` glass shard icons (`120–750 ms`) → **(3)** Folders titles, counts, and rows fade in (`650–850 ms`). Reverse smoothly on leaving **Folders**.

## Modular layout for multi-agent work
To let parallel agents (Antigravity / Claude Code) build without merge conflicts or editing the same file simultaneously:
- `app/src/api/client.ts` & `app/src/api/types.ts` — shared HTTP client + TypeScript types from `docs/interface.md`
- `app/src/mocks/fakeApi.ts` — realistic mock responses when `VITE_USE_MOCK=true`
- `app/src/components/GalaxyBackground.tsx` — diagonal 3D particle/shard canvas + zoom state controller
- `app/src/components/GlassShardIcon.tsx` — SVG faceted glass shard icons (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`)
- `app/src/pages/HomePage.tsx` — Home screen, camera/file upload, `Needs review` + `quality` traffic light, deadlines carousel
- `app/src/pages/SearchPage.tsx` — Ask/search conversation and source cards
- `app/src/pages/FoldersPage.tsx` — Folders shard list + document list/preview modal
