# app/ – Frontend (Julius)

Native Windows Desktop app for **Storic** built with **Electron** + React + TypeScript + Vite (plus matching Mobile viewport/UI). See [`../CONTRIBUTING.md`](../CONTRIBUTING.md) for the PR workflow (branch off `origin/main`, log changes in [`../docs/hackathon-log.md`](../docs/hackathon-log.md), open a PR for Robin to merge into `main`; never push directly to `main`). All app features were built during the build phase on 11 Dec 2026, 12:00–18:00.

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
  - `VITE_USE_MOCK=false` for the live backend, `true` for the offline mock API
- During parallel work on 11 Dec, keep all mock data inside `app/src/mocks/fakeApi.ts` matching the exact JSON envelope and DTOs in `docs/interface.md`, behind one clean API client (`app/src/api/client.ts`).

## Design reference (Figma)
- Figma file: [Hackathon – App UI Entwurf (`Page 4 - Fragments`)](https://www.figma.com/design/0DOf2E16cA3EQqdtXSNO4v/Hackathon-%E2%80%93-App-UI-Entwurf?node-id=52-504)
- **Wordmark:** Figma shows `[Name]` as a placeholder header/brand label; render **`Storic`** in code.

### Figma frame map (9 frames on `Page 4 - Fragments`)
| Frame | Node ID | Size | Role |
|---|---|---|---|
| `Desktop – Home` | `52:505` | `1440×900` | Dropzone, `Auto-filed` highlight card, `Recently filed`, `Upcoming deadlines` |
| `Desktop – Search` | `52:704` | `1440×900` | Q&A thread, `SOURCE` card with snippet, `Other matches`, floating follow-up input |
| `Desktop – Folder / Invoices` | `132:2` | `1440×900` | Filterable invoice list + right-hand `Selected invoice` inspector |
| `Desktop – Settings` | `117:16` | `1440×900` | Models, filing rules, archive storage, offline check, Tailscale, language (mostly placeholders) |
| `Mobile – Home` | `52:847` | `390×844` | Quick ask, `Scan or upload document`, `Auto-filed`, `Upcoming deadlines`, `Recently added` |
| `Mobile – Search` | `52:1009` | `390×844` | Q&A answer + `SOURCE` card, quick follow-up chips, floating follow-up input |
| `Mobile – Folders` | `77:2` | `390×844` | 7 flat folder rows with `40×40 px` faceted glass shards |
| `Mobile – Folder / Invoices` | `120:2` | `390×844` | Folder drilldown (`34×34 px` header shard + document list shards + filter pills) |
| `Mobile – Settings` | `117:766` | `390×844` | Compact status summary + grouped placeholder settings + Tailscale card |

### Exact visual tokens & layout geometry
- **Canvas & cosmic background (`#0F0F11`):** Deep dark charcoal backdrop with a dense diagonal sparkling dust + shard band running from bottom-left to top-right, keeping outer corners nearly pure black.
- **Glass surfaces (`#111111` base):**
  - Desktop Sidebar: `#111111` at `60%` opacity (`280×876 px`, `12 px` inset, `border-radius: 22px`).
  - Grouped lists / right cards (`Recently added`, `Recently filed`, `Upcoming deadlines`): `#111111` at `68%` opacity (`border-radius: 20px`).
  - Hero / `Auto-filed` highlight cards: `#111111` at `78%` opacity (`border-radius: 28px` Desktop, `24px` Mobile).
  - Mobile floating pill `Tab bar`: `#111111` at `95%` opacity (`358×64 px`, `border-radius: 32px`, centered `16 px` above bottom edge).
- **Borders & dividers:** `1px solid` inside stroke `#F2F0EC` at `9%` opacity on panels, cards, and dock; `1px` row dividers `#F2F0EC` at `6%` opacity.
- **Typography & text hierarchy:** Local bundled **`Inter`** (`400`, `500`, `600`, `700` — zero CDN fonts); primary text `#F2F0EC`, muted `#BDB9B3`, dim `#8F8B86`.
- **Semantic accents:**
  - **Status Green (`#9CCFAE`):** `Auto-filed` badge (`#9CCFAE` at `14%` fill, `30%` border, `8×8 px` solid `#9CCFAE` dot) and online local AI indicator.
  - **Warm Amber (`#D6BE96`):** `Upcoming deadlines` dates/clock icons, `Warranty` tags, and selected document shard accents (`72%` border stroke, `34%` top highlight).
- **Edge scroll fades (progressive blur + transparent gradient mask):**
  - **Desktop:** `64 px` bottom fade behind scrollable content (`160 px` on `Desktop – Search` behind the floating follow-up bar at `y: 794`).
  - **Mobile:** `56 px` top fade below the status bar and `112 px` bottom fade behind the floating tab bar (`196 px` on `Mobile – Search` behind the floating input row at `y: 684`).
  - **Mobile `Upcoming deadlines`:** currently uses horizontal scroll with transparent left (`22 px`) and right (`40 px`) edge fade masks *(unless switched to a vertical grouped card matching `Recently added` before implementation)*.

### Faceted glass shards (`GlassShardIcon.tsx`)
Each folder and document glyph is a 3-layer polygonal SVG shard (faceted crystal look, zero external image assets):
- `Base`: linear gradient `#FFFFFF` (`28%`) → `#DCE0E8` (`7%`), `1px` stroke `#FFFFFF` (`48%`), subtle drop glow `0 0 10px rgba(255, 255, 255, 0.22)`.
- `Highlight`: top bevel polygon filled `#FFFFFF` (`62%` → `4%`).
- `Facet`: inner side reflection polygon filled `#FFFFFF` (`14%` → `0%`).
- **Selected document state:** swaps `Base` stroke to Warm Amber `#D6BE96` (`72%`) and `Highlight` fill to `#D6BE96` (`34%`).
- **Exact sizes per context:**
  - Resting background stars inside diagonal galaxy band: `2×2 px` (Mobile) / `3×3 px` (Desktop), rotated at varied angles (`~88–90%` opacity).
  - Desktop sidebar folder icons (`Invoices`..`Other`): `18×18 px`.
  - Mobile `Folders` screen rows: `40×40 px`.
  - Folder detail header icon: `42×42 px` (Desktop) / `34×34 px` (Mobile).
  - Document list rows (`Folder / Invoices`): `38×38 px` (Desktop) / `34×34 px` (Mobile).

### Animations & 3D galaxy zoom (`GalaxyBackground.tsx`)
- **Standard view transitions (`Home ↔ Search ↔ Settings`):** `300 ms` `ease-out` cross-fade; galaxy background stays in its resting diagonal pose (`0°`).
- **3D Galaxy Zoom transitions:** easing `cubic-bezier(0.22, 1, 0.36, 1)` over `750 ms` in Figma Smart Animate, structured in code as a **3-phase choreography**:
  1. `0–150 ms`: outgoing foreground UI fades/lifts away cleanly.
  2. `120–750 ms`: 3D camera zooms and rotates with differential parallax across 4 cosmic depth layers (`ultra`, `deep`, `mid`, `near`) + diagonal `Sparkles in light` haze (`~2,900` particles on Mobile, `~4,800` on Desktop), so closer shards sweep across slower distant stars to sell depth.
  3. `650–850 ms`: target UI titles/rows fade in smoothly. Navigating back reverses the camera transform cleanly.
- **Exact Figma transform keyframes across states:**
  - **Desktop resting → `Desktop – Folder / Invoices` (`132:2`):** calmer tilt + deep zoom (`Sparkles in light`: `0° → -6°`, `1.35×`; `ultra`: `-4°`, `1.22×`, `op 0.50→0.66`; `deep`: `-9°`, `1.45×`, `op 0.70→0.68`; `mid`: `-20°`, `2.20×`, `op 0.90→0.64`; `near`: `-40°`, `4.0×`, `op 0.95→0`). Hidden `3×3 px` rotated document shards fly/scale forward to `38×38 px` (`0°`) alongside the invoice list.
  - **Mobile Stage 1 (`Home/Search/Settings → Folders` `77:2`):** `Sparkles in light`: `-12°` (`1.33×`); `ultra`: `-6°` (`1.2×`, `op 0.48→0.58`); `deep`: `-10°` (`1.35×`, `op 0.68`); `mid`: `-34°` (`2.25×`, `op 0.90→0.70`); `near`: `-72°` (`4.6×`, `op 0.95→0`). Seven hidden `2×2 px` rotated folder shards align into `40×40 px` (`0°`) row icons.
  - **Mobile Stage 2 (`Folders → Folder / Invoices` `120:2`):** zooms one level deeper (`Sparkles in light`: `-26°` `1.75×`; `ultra`: `-18°` `1.65×` `op 0.72`; `deep`: `-32°` `2.3×` `op 0.58`; `mid`: `-74°` `4.7×` `op→0`; `near`: `-92°` `6.0×` `op→0`). The clicked folder shard settles into the `34×34 px` header (`120:51`), the other 6 folder shards expand past the viewport (`76×76 px`, rotated, `op→0`), and `2×2 px` document shards zoom into `34×34 px` (`0°`) list icons.

## Screens & features to build on 11 Dec
1. **Home (Desktop `52:505` + Mobile `52:847`)**
   - **Desktop layout:** Fixed left glass sidebar (`Home`, `Search`, `Settings`, `FOLDERS` with 7 shard icons + doc counts, bottom `Local AI · running offline` card); main pane with hero headline (*"Your documents, sorted locally."* + document/AI subtitle), inline quick-ask search bar (`Ask` button), dashed dropzone (`Drop documents here`), and a 2-column bottom grid with the `Auto-filed` highlight card on the left and stacked `Recently filed` + `Upcoming deadlines` cards on the right.
   - **Mobile layout:** `[Name]` (`Storic`) header + live status pill (`Julius-PC · local`, backed by `GET /api/health` with active model, device, and `tokens_per_s`), quick search bar (`Ask your archive...` + mic placeholder), cream primary CTA (`Scan or upload document`) that opens three sources: **Take photo** (camera), **Choose photo** (gallery, JPEG or PNG) and **Upload PDF**. In the Android app, `capture` opens the camera directly; the other two open the system picker:
     ```html
     <input type="file" accept="image/*" capture="environment" />
     <input type="file" accept="image/jpeg,image/png" />
     <input type="file" accept=".pdf,application/pdf" />
     ```
   - **Optimistic auto-filing (`Auto-filed` card):** After `POST /api/documents/analyze`, automatically trigger `POST /api/documents/file` with `upload_id` whenever `confidence >= 0.6` and `quality.status === "green"` (any warning waits for review), showing the green `• Auto-filed` highlight card with generated filename (`YYYY_MM_DD_Company_ShortSlug.ext`), target folder (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other` — flat folders in backend), extracted summary/metadata chips (`Invoice`, date, vendor, total, `Warranty` badge), AI explanation (`Why: ...`), and confidence bar (`94 %`).
     - Actions: **Open PDF** + **Edit** on Desktop; confidence note (`Saved automatically · 94 %`) + **Edit** on Mobile (allowing rename/folder correction after filing).
     - Only surface a blocking review/warning prompt (`Needs review` / retake prompt) if `confidence < 0.6` or a post-demo photo quality check returns `red` (`quality.status === "red"`).
   - `Upcoming deadlines`: vertical list on Desktop (`Washing machine warranty`, `Car insurance renewal`, `Tax return 2026`); horizontal swipe cards with left/right fade masks on Mobile (`GET /api/deadlines`).
   - `Recently added` (Mobile, below `Upcoming deadlines`) / `Recently filed` (Desktop, right column) showing the latest auto-filed documents (`GET /api/documents`) with soft bottom scroll fade above the dock/viewport edge. The redundant `Folders` grid is removed from `Mobile – Home` because folders live on `Mobile – Folders`.
2. **Search / Ask (Desktop `52:704` + Mobile `52:1009`)**
   - User question bubble, grounded local AI answer card, clickable **`SOURCE`** citation card (`POST /api/ask`) showing filename, folder + page (`page 1`), highlighted passage excerpt, and **`Open`** / **`Show in folder`** (Desktop) or **`Open document`** (Mobile) linking to `GET /api/documents/{document_id}/file`.
   - Desktop also includes an **`Other matches`** list (secondary matched files + match `%`), Mobile includes quick follow-up suggestion chips, and both include a floating bottom **`Ask a follow-up…`** input bar above the bottom fade.
3. **Folders & Document Detail View (`77:2`, `120:2`, `132:2`)**
   - 7 faceted reflective glass shard categories matching the backend's flat folders (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`) with document counts (`66 documents · 7 fragments` total in mock).
   - Folder detail (`Folder / Invoices`): back breadcrumb (`‹ Folders` on Mobile), `42×42` / `34×34` header shard + summary (`24 documents · 1.108,89 € · sorted newest first`), `+ Upload invoice` button, `Sort: Newest` pill, in-folder search input (`Search in Invoices...`), horizontal filter pills (`All`, category tags, years `2026` / `2025`), and document rows with glass shards, metadata, amount, and `Warranty` chips (`GET /api/documents?folder=...`).
   - **Desktop right-hand Inspector panel (`Desktop – Folder / Invoices` `132:2`):** `Selected invoice` preview card (`SHA-256 verified` pill, thumbnail/header, structured metadata grid: `Sender`, `Date`, `Amount`, `Warranty until`, `Folder`, `Confidence`), plus primary **`Open PDF`** (`GET /api/documents/{document_id}/file`) and **`Ask AI`** (jump to Search with document context) actions.
4. **Settings (Desktop `117:16` + Mobile `117:766`)**
   - Grouped glass sections for `Local AI & Models`, `Filing & Review Rules`, `Archive & Storage`, `Zero cloud connections` / offline telemetry check, `Phone & Remote Access` (`Tailscale`), and `Appearance & Language` (`3D galaxy zoom transition` toggle). Treat controls here as visual/read-only UI placeholders unless time allows wiring `GET /api/health`.

## Backend contract alignment notes (important before building)
- **Active model & PDF pipeline (`docs/decisions.md`, 10 Dec 2026):** The backend uses **`Qwen3-VL-4B-Instruct-GGUF`** as the sole model via Lemonade (`http://127.0.0.1:13305/api/v1`) and extracts PDF text with `pypdf`. Do **not** hardcode Figma sample labels (`Qwen3-4B on AMD iGPU` or `Qwen3.5-9B-GGUF`) in the live status sidebar/pills — always render `active_model`, `device`, `host_label`, and `tokens_per_s` dynamically from `GET /api/health`.
- **Flat folders only (`docs/interface.md`):** Figma mocks show sample label `"Invoices / Electronics"` in two places (`Home` and `Search`), whereas the backend enforces **7 single-level flat folders** (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other` — no subfolders) and filenames in `YYYY_MM_DD_Company_ShortSlug.ext` format. When calling `POST /api/documents/file`, send only the flat folder name (`suggested_folder`); treat category words like `"Electronics"` or `"Utilities"` on the `Invoices` screen only as filter chips/tags if supported client-side.

## Figma screens & placeholder features (important for all agents)

Because build time on 11 Dec is **6 hours**, several controls drawn in Figma are **UI placeholders first** — depending on remaining time, they are either wired up later or stay purely visual / read-only non-functional elements. **Do not block the core demo or ask the backend team for extra endpoints just to power placeholders.**

- **Build & wire first (core live demo):**
  - PDF upload / dropzone (`POST /api/documents/analyze`) + optimistic **Auto-filed** flow (`POST /api/documents/file` automatically for `confidence >= 0.6`) with **Edit** / **Open PDF** and **Recently added / Recently filed** list
  - Natural-language **Search / Ask** (`POST /api/ask`) with cited document, snippet, and page number
  - **Folders** & folder document list + inline/inspector PDF preview (`GET /api/folders`, `GET /api/documents`, `GET /api/documents/{id}/file`)
  - Live local AI status pill / badge backed by `GET /api/health`
- **UI placeholders unless time remains (render visually or read-only; no fake success states):**
  - **Settings screen (`SettingsPage.tsx`):** model switcher (`Qwen3.5-9B-GGUF`), runtime backend selector (`CUDA / Vulkan / CPU`), local server URL input, `Test connection` / `Run offline check` action buttons, filing rule toggles (`Always ask before moving files`, `Photo quality traffic light`, `Keep original bytes (SHA-256)`, `Deadline radar`), filename template & folder-structure switcher (`7 flat folders | 1 subfolder`), `Open folder` / `Rebuild search index` / `Export audit log`, `Phone & Remote Access` (`Tailscale` paired card & mobile-upload toggle), UI/document language switchers (`English | Deutsch`, `DE | EN`), and `3D galaxy transition` toggle. *(Read-only display of `GET /api/health` values inside Settings is fine.)*
  - **Other optional/post-demo controls in Home/Folders/Invoices:** microphone / voice button, `Sort: Newest`, sum totals (`1.108,89 €`), & secondary filter pills (`Electronics`, `Utilities`, `Warranty`, `2026`, `2025`) unless trivially derived client-side, `Upcoming deadlines` & `Warranty` badges (unless returned by backend), `SHA-256 verified` badge, and camera photo quality traffic light (`red`/`yellow`/`green`, Phase 2 per [`../docs/image-quality.md`](../docs/image-quality.md)).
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
