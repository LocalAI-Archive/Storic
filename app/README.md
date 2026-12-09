# app/ – Desktop Frontend (Julius)

Native Windows Desktop app for **Attic** built with **Electron** + React + TypeScript + Vite. Branch `frontend`. **No main feature code yet** (built from the start of the build phase on 11 Dec 2026, 12:00–18:00).

## Stack & runtime rules
- **Framework:** **Electron** (standalone Windows desktop window, not a browser tab) wrapping React + TypeScript + Vite + Tailwind CSS + Framer Motion + HTML5 Canvas (3D galaxy particle field & glass shards).
- **Node.js:** Node 24 installed locally. On Windows PowerShell, use `npm.cmd` (execution policy blocks `npm.ps1`).
- **Offline rule:** All npm dependencies (including Electron binaries), fonts, and icons must be bundled locally (`node_modules/` cached offline before 11 Dec). **Zero CDN fonts, zero runtime downloads, zero cloud APIs.**
- **Packages:** `app/package.json` pins Electron, React, React DOM, Framer Motion 15.0.2, Vite, TypeScript, the React plugin, and Tailwind CSS 4.3.5 with `@tailwindcss/vite`. An offline `npm.cmd ci` and a Tailwind + Framer Motion smoke build passed on the Windows demo laptop on 8 Dec.
- **Entry point (built on 11 Dec):** `app/package.json` + `app/electron/main.cjs` (launched by `.\start.ps1`, or `.\start.ps1 -Offline` for the demo; Vite serves `127.0.0.1:5173` inside the Electron desktop window).

## Backend connection & mock mode
- Talks exclusively to the FastAPI HTTP API (`backend/api.py`, default `http://127.0.0.1:8000/api`) defined in [`../docs/interface.md`](../docs/interface.md).
- Configure via `.env` / Vite env vars:
  - `VITE_API_BASE_URL=http://127.0.0.1:8000/api`
  - `VITE_USE_MOCK=true` (until `backend/api.py` is ready on 11 Dec)
- During parallel work on 11 Dec, keep all mock data inside `app/src/mocks/fakeApi.ts` matching the exact JSON envelope and DTOs in `docs/interface.md`, behind one clean API client (`app/src/api/client.ts`).

## Design reference (Figma)
- Figma file: [Hackathon – App UI Entwurf (`Page 4 - Fragments`)](https://www.figma.com/design/0DOf2E16cA3EQqdtXSNO4v/Hackathon-%E2%80%93-App-UI-Entwurf?node-id=52-504)
- **Visual style:** Deep dark charcoal (`#0A0A0C` / `#121315`) background with a dense diagonal sparkling dust + shard band running from bottom-left to top-right, keeping outer corners nearly pure black. Translucent dark glass cards (`Auto-filed` highlight, `Upcoming deadlines`, `Recently added` / `Recently filed`), bottom tab bar (Mobile) / left sidebar (Desktop), soft edge scroll fades with progressive blur.

## Screens & features to build on 11 Dec
1. **Home (Desktop + Mobile)**
   - Header + live status pill (`Julius-PC · local`, backed by `GET /api/health` with active model, device, and `tokens_per_s`).
   - Quick search input (`Ask your archive...`) routing to Search.
   - `Scan or upload document` button supporting desktop drag-and-drop/file picker and **mobile camera capture**:
     ```html
     <input type="file" accept="image/*,.pdf" capture="environment" />
     ```
   - **Optimistic auto-filing (`Auto-filed` card):** After `POST /api/documents/analyze`, automatically trigger `POST /api/documents/file` with `upload_id` whenever `confidence >= 0.6` and `quality.status !== "red"`, showing the green `Auto-filed` highlight card with generated filename (`YYYY_MM_DD_Company_ShortSlug.ext`), target folder (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other` — flat folders in backend), extracted summary/chips, confidence, and reason.
     - Actions: **Open PDF** + **Edit** on Desktop; confidence note (`Saved automatically · 94 %`) + **Edit** on Mobile (allowing rename/folder correction after filing).
     - Only surface a blocking review/warning prompt (`Needs review` / retake prompt) if `confidence < 0.6` or a post-demo photo quality check returns `red` (`quality.status === "red"`).
   - `Upcoming deadlines` horizontal carousel (`GET /api/deadlines`) with transparent left/right edge fade masks on Mobile.
   - `Recently added` card (below `Upcoming deadlines` on Mobile, pairing with Desktop's `Recently filed` card) showing the latest auto-filed documents (`GET /api/documents`) with soft bottom scroll fade + progressive blur above the dock. The redundant `Folders` grid is removed from `Mobile – Home` because folders live on their dedicated `Folders` screen.
2. **Search / Ask**
   - Natural-language question input, loading state, answer card, and clickable cited source passages (`POST /api/ask`) linking to document + page preview (`GET /api/documents/{document_id}/file`).
3. **Folders & Document View**
   - 7 faceted reflective glass shard icons (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`) with document counts.
   - Clicking a folder lists its archived documents (`GET /api/documents?folder=...`) with inline image/PDF preview (`GET /api/documents/{document_id}/file`).
4. **3-Phase 3D Galaxy Zoom Transition (`GalaxyBackground.tsx`)**
   - Implement as an isolated Canvas/WebGL background + Framer Motion view transition:
     - Resting state: dense diagonal band of sparkling cosmic dust + tiny shard stars (outer areas nearly black); tiny (`~2–3 px`) scattered shard stars blend unobtrusively inside the band.
     - **Mobile two-stage zoom:** `Home/Search/Settings → Folders` zooms/rotates across depth layers to align the folder shards; clicking a folder (`Folders → Invoices`) triggers a second 3D zoom revealing the document shards inside that folder.
     - **Desktop zoom:** clicking a folder shard row in the sidebar (`Home/Search/Settings → Invoices`) zooms/rotates the diagonal galaxy background while bringing the folder's document shards forward into the list view.
     - Timing (code implementation): **(1)** UI content fades out (`0–150 ms`) → **(2)** 3D camera zooms and rotates with differential parallax across depth layers while the hidden shards emerge (`120–750 ms`) → **(3)** target titles/rows fade in (`650–850 ms`). Reverse smoothly on navigating back.

## Figma screens & placeholder features (important for all agents)

The Figma file (`Page 4 - Fragments`) shows the complete target visual design across all 9 frames (`Desktop – Home`, `Desktop – Search`, `Desktop – Settings`, `Desktop – Folder / Invoices`, `Mobile – Home`, `Mobile – Search`, `Mobile – Folders`, `Mobile – Folder / Invoices`, `Mobile – Settings`).

Because build time on 11 Dec is **6 hours**, several controls drawn in Figma are **UI placeholders first** — depending on remaining time, they are either wired up later or stay purely visual / read-only non-functional elements. **Do not block the core demo or ask the backend team for extra endpoints just to power placeholders.**

- **Build & wire first (core live demo):**
  - PDF upload / dropzone (`POST /api/documents/analyze`) + optimistic **Auto-filed** flow (`POST /api/documents/file` automatically for `confidence >= 0.6`) with **Edit** / **Open PDF** and **Recently added / Recently filed** list
  - Natural-language **Search / Ask** (`POST /api/ask`) with cited document, snippet, and page number
  - **Folders** & folder document list + inline PDF/image preview (`GET /api/folders`, `GET /api/documents`, `GET /api/documents/{id}/file`)
  - Live local AI status pill / badge backed by `GET /api/health`
- **UI placeholders unless time remains (render visually or read-only; no fake success states):**
  - **Settings screen (`SettingsPage.tsx`):** model switcher (`Qwen3.5-9B-GGUF`), runtime backend selector (`CUDA / Vulkan / CPU`), local server URL input, `Test connection` / `Run offline check` action buttons, filing rule toggles (`Always ask before moving files`, `Photo quality traffic light`, `Keep original bytes (SHA-256)`, `Deadline radar`), filename template & folder-structure switcher, `Open folder` / `Rebuild search index` / `Export audit log`, `Phone & Remote Access` (`Tailscale` paired card & mobile-upload toggle), UI/document language switchers, and 3D zoom toggle. *(Read-only display of `GET /api/health` values inside Settings is fine.)*
  - **Other optional/post-demo controls in Home/Folders/Invoices:** microphone / voice button, `Sort: Newest` & secondary filter pills (unless trivially handled client-side), `Upcoming deadlines` & `Warranty` badges (unless returned by backend), and camera photo quality traffic light (`red`/`yellow`/`green`, post-demo unless vision/OCR is active).
- **Honesty rule for placeholders:** Never fake destructive file operations or pretend an unimplemented network/hardware check succeeded — leave unbacked buttons/toggles visually styled as read-only, inert, or labeled `"Coming soon"`.

## Modular layout for multi-agent work

### Planned agent split (tentative)
- **Antigravity** is initially planned to build the **Desktop app** (desktop React UI, sidebar with shard icons, desktop folder zoom & preview layout).
- **Claude** (Claude Code) is initially planned to build the **Mobile app** (mobile layout, bottom dock navigation, touch interactions, two-stage folder zoom).
- Both agents share the single HTTP contract in [`../docs/interface.md`](../docs/interface.md) and **must work in separate files/folders or git worktrees**, never editing the same file at the same time.

To let parallel agents build without merge conflicts:
- `app/src/api/client.ts` & `app/src/api/types.ts` — shared HTTP client + TypeScript types from `docs/interface.md`
- `app/src/mocks/fakeApi.ts` — realistic mock responses when `VITE_USE_MOCK=true`
- `app/src/components/GalaxyBackground.tsx` — diagonal 3D particle/shard canvas + multi-level zoom controller
- `app/src/components/GlassShardIcon.tsx` — SVG faceted glass shard icons (folder & document variants)
- `app/src/pages/HomePage.tsx` — Home screen, upload, `Auto-filed` highlight & `Recently added` list, status badge
- `app/src/pages/SearchPage.tsx` — Ask/search conversation and cited source cards
- `app/src/pages/FoldersPage.tsx` — Folders shard list + folder detail document list/preview
- `app/src/pages/SettingsPage.tsx` — Settings view (placeholder controls first, optional read-only `GET /api/health` info)
