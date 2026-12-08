---
type: contract
status: DRAFT – to be agreed between frontend and backend before 11 Dec
changes: only after agreement between frontend + backend, logged in decisions.md
---

# Interface frontend ↔ backend

> Both the React web frontend (`app/`) and the native Android app call the **FastAPI HTTP REST API** in `backend/api.py` (default `http://localhost:8000/api`), which wraps clean Python service functions in `backend/` (`analyze_document`, `file_document`, `ask_archive`, `list_folders`, `list_documents`, `list_deadlines`, `get_health`) so Python unit tests can still test services directly. Until the backend is ready on 11 Dec, the React frontend uses **mock responses in this exact JSON structure** (`app/src/mocks/fakeApi.ts`, toggled via `VITE_USE_MOCK=true`). This file is a contract, not an implementation: all features are built on 11 Dec.

## General rules
- **Transport:** HTTP JSON REST API served by FastAPI + Uvicorn (`backend/api.py`, port `8000` via `BACKEND_PORT` in `.env`). File uploads use `multipart/form-data`; file downloads/previews return raw file bytes with appropriate `Content-Type`.
- **Internal Python layer:** Keep underlying business logic as pure Python functions returning **Pydantic models** (`Response[T]`) inside `backend/` modules so `pytest` tests and the FastAPI router share one schema.
- **Same envelope for every JSON endpoint:** `ok`, `result`, `warnings`, `meta`, `error`.
- **Errors:** Backend HTTP endpoints do **not** return unformatted Python tracebacks or leak internal paths to the UI; domain errors return the envelope with `ok: false` + `error` (alongside an appropriate HTTP status such as `400`, `404`, `422`, `502`, `504`, or `200`/`500` handled uniformly by `app/src/api/client.ts`).
- **Storage & security:** Archive root comes from `.env` (`ARCHIVE_DIR`, default `./archive`), Inbox staging uses `${ARCHIVE_DIR}/_inbox` (or a backend-managed Inbox directory). Always pass opaque IDs (`upload_id`, `document_id`) across the HTTP boundary; resolve and sanitize paths server-side.
- **CORS & mock mode:** FastAPI enables CORS for `CORS_ORIGINS` (default `http://localhost:5173,http://127.0.0.1:5173`). Frontend sets `VITE_API_BASE_URL=http://localhost:8000/api` and supports `VITE_USE_MOCK=true` via `app/src/mocks/fakeApi.ts`.

## Envelope
```json
{
  "ok": true,
  "result": { },
  "warnings": ["unsure: date could not be read"],
  "meta": {
    "model": "Qwen3-4B-Instruct-2507-GGUF",
    "device": "iGPU",
    "duration_s": 4.2,
    "tokens_per_s": 30.5
  },
  "error": null
}
```

## 1. `GET /api/health` (`get_health() -> Response[HealthStatus]`)
**Purpose:** Check whether Lemonade is reachable and report the active model, device, and host status for the header pill (`Julius-PC · local`) and status badge.

`result` example:
```json
{
  "status": "online",
  "host_label": "Julius-PC · local",
  "lemonade_reachable": true,
  "active_model": "Qwen3-4B-Instruct-2507-GGUF",
  "vision_model": "Qwen3-VL-4B-Instruct-GGUF",
  "device": "iGPU",
  "tokens_per_s": 30.5,
  "telemetry": false
}
```

## 2. `POST /api/documents/analyze` (`analyze_document(path: Path) -> Response[DocumentAnalysis]`)
**Purpose:** Receive one uploaded document (PDF, scan, or smartphone camera capture), save it unchanged in Inbox under a server-generated `upload_id`, run image/text extraction + analysis, and suggest filename and folder. **Does not move anything into the archive yet.**

- **Request:** `multipart/form-data`, form field `file` (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`). On mobile web, triggered via `<input type="file" accept="image/*,.pdf" capture="environment">`.
- **Pipeline phasing:** Phase 1 (core MVP) handles text PDFs via `pypdf` + `Qwen3-4B-Instruct-2507-GGUF`. Phase 2 adds photos/scans via `Qwen3-VL-4B-Instruct-GGUF` (with OpenCV image checks only as a post-MVP bonus).
- **Agreed filename format:** `YYYY_MM_DD_Company_ShortSlug.ext` (e.g. `2025_03_14_MediaMarkt_WashingMachine.pdf`). Do **not** include `doc_type` in the filename because the folder encodes the category. Folders are a **single, flat level** (no subfolders): `Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`. The LLM picks exactly one of these names (`suggested_folder`); anything else is rejected and mapped to `Other`; the backend sanitizes filenames to be Windows-safe.

`result` example:
```json
{
  "upload_id": "upl_9f2c4a1b",
  "original_filename": "scan_0042.pdf",
  "doc_type": "invoice",
  "title": "Washing machine purchase",
  "date": "2025-03-14",
  "sender": "MediaMarkt",
  "amount": 549.00,
  "currency": "EUR",
  "items": ["Bosch WGG14400 washing machine"],
  "deadlines": [
    {"kind": "warranty_end", "date": "2027-03-14", "note": "2-year warranty"}
  ],
  "summary": "Invoice from MediaMarkt for a Bosch washing machine, 549 EUR.",
  "language": "de",
  "suggested_filename": "2025_03_14_MediaMarkt_WashingMachine.pdf",
  "suggested_folder": "Invoices",
  "reason": "Invoice for a household appliance; similar files are in Invoices.",
  "confidence": 0.86,
  "quality": {
    "status": "green",
    "image_checks": null,
    "missing_fields": [],
    "math_ok": true,
    "message": null
  }
}
```
- **`quality`:**
  - **Text PDFs:** populated deterministically via `pypdf` extraction/readability checks (e.g., readable pages, non-empty text layer, missing mandatory fields, arithmetic cross-check; `image_checks` is `null`).
  - **Photos/scans (when OpenCV checks are enabled):** traffic light so a bad photo is caught before the paper is thrown away (`image_checks` populated with `sharpness`, `corners_found`, `exposure_ok`, `effective_dpi`).
  - `red` = unreadable PDF / image checks failed (blurry, a corner cut off, over/under-exposed) → UI asks to **retake/re-upload**; nothing is filed.
  - `yellow` = readable, but a mandatory field is missing/unreadable or net + VAT ≠ gross → UI shows the fields and the user confirms or edits them.
  - `green` = all checks passed.
  - Image checks (when enabled) are deterministic (OpenCV/NumPy), **not** done by the vision model: small VLMs often miss blur and invent values. Thresholds are heuristics and must be calibrated on our test photos. Build notes: [[image-quality|Image quality check]].
  - `missing_fields` uses the invoice fields of § 14(4) UStG (reduced list for invoices ≤ 250 € under § 33 UStDV): seller, date, invoice number, items, net amount, VAT rate and amount, gross amount.
- **`deadlines`:** extracted by the LLM and persisted in SQLite (`ARCHIVE_DIR/.attic/index.db`). If a document has no concrete deadline (e.g. a monthly-cancellable contract), return `[]` and leave it empty.
- `doc_type` (fixed list, to agree): `invoice`, `receipt`, `contract`, `terms`, `bank`, `insurance`, `tax`, `medical`, `letter`, `other`.
- Unknown fields are `null`, never guessed. If `confidence < 0.6` the UI asks the user instead of filing automatically.

## 3. `POST /api/documents/file` (`file_document(upload_id: str, filename: str, folder: str) -> Response[FiledDocument]`)
**Purpose:** Rename and move the staged upload after the user confirmed (or edited) the suggestion. Creates missing folders and adds the document to the search index.

- **Request (`application/json`):**
```json
{
  "upload_id": "upl_9f2c4a1b",
  "filename": "2025_03_14_MediaMarkt_WashingMachine.pdf",
  "folder": "Invoices"
}
```

`result` example:
```json
{
  "document_id": "doc_01JFQ9X2",
  "stored_path": "archive/Invoices/2025_03_14_MediaMarkt_WashingMachine.pdf",
  "folder_created": false,
  "indexed": true,
  "sha256": "9f2c..."
}
```
- The original file is stored **byte-for-byte unchanged** (colour, no re-compression); its SHA-256 is recorded so later changes are detectable. Derived files (e.g. a straightened image) are stored next to it, never instead of it.
- Never overwrites: on a name clash append `_2`, `_3`, …
- `folder` must be exactly one of the fixed folder names (no `/`, no subfolders); `filename` must resolve strictly inside that folder (reject `..`, `/` or absolute paths).

## 4. `POST /api/ask` (`ask_archive(question: str) -> Response[SearchAnswer]`)
**Purpose:** Answer a natural-language question about the archive and point to the source documents.

- **Request (`application/json`):** `{ "question": "Find the invoice for the washing machine I bought last year." }`

`result` example:
```json
{
  "answer": "Here is the invoice for your washing machine from 14 March 2025. The warranty is valid until 14 March 2027.",
  "sources": [
    {
      "document_id": "doc_01JFQ9X2",
      "stored_path": "archive/Invoices/2025_03_14_MediaMarkt_WashingMachine.pdf",
      "filename": "2025_03_14_MediaMarkt_WashingMachine.pdf",
      "folder": "Invoices",
      "page": 1,
      "snippet": "Bosch WGG14400 … 549,00 EUR … Garantie 24 Monate",
      "score": 0.91
    }
  ]
}
```
- Retrieval uses a fixed 2-step flow: (1) short LLM call extracts DE/EN keywords and optional folder/date filters → SQLite FTS5 + metadata search (with summary fallback), (2) LLM answers strictly from retrieved passages.
- Sources are attached deterministically by the backend, not left to the model.
- No match → `answer` says so and `sources` is empty (not an error).

## 5. `GET /api/folders` (`list_folders() -> Response[FolderOverview]`)
**Purpose:** Return the document count per folder for the Home grid and Folders shard screen. There is only one folder level, so no nested counts.

`result` example:
```json
{
  "total_documents": 62,
  "folders": [
    {"name": "Invoices", "count": 24},
    {"name": "Contracts", "count": 8},
    {"name": "Insurance", "count": 6},
    {"name": "Bank", "count": 12},
    {"name": "Taxes", "count": 9},
    {"name": "Medical", "count": 0},
    {"name": "Other", "count": 3}
  ]
}
```

## 6. `GET /api/documents` & `GET /api/documents/{document_id}/file`
**Purpose:** Shared by the web Folders/preview views and the native Android app (listings, Inbox check, and viewing archived originals).

- **`GET /api/documents?folder=Invoices&status=filed`** (`status` optional: `filed` or `inbox`; `folder` optional) → returns:
```json
{
  "documents": [
    {
      "document_id": "doc_01JFQ9X2",
      "filename": "2025_03_14_MediaMarkt_WashingMachine.pdf",
      "folder": "Invoices",
      "doc_type": "invoice",
      "date": "2025-03-14",
      "sender": "MediaMarkt",
      "amount": 549.00,
      "currency": "EUR",
      "status": "filed",
      "file_url": "/api/documents/doc_01JFQ9X2/file",
      "sha256": "9f2c..."
    }
  ]
}
```
- **`GET /api/documents/{document_id}/file`**: streams the archived/staged file bytes (`.pdf`, `.png`, `.jpg`) resolved server-side from `document_id`. Never accepts raw filesystem paths from the client.

## 7. `GET /api/deadlines?within_days=90` (`list_deadlines(within_days: int = 90) -> Response[DeadlineList]`)
**Purpose:** Deadline radar for upcoming warranty ends, cancellation periods, and due dates on Home, served from SQLite (`ARCHIVE_DIR/.attic/index.db`). Documents without a concrete deadline (e.g. monthly-cancellable contracts) have no deadline entries.

`result` example:
```json
{
  "deadlines": [
    {
      "document_id": "doc_01JFQ9X2",
      "title": "Washing machine warranty",
      "kind": "warranty_end",
      "date": "2027-03-14",
      "days_left": 90,
      "note": "3 months left · 14 Mar 2027",
      "folder": "Invoices"
    }
  ]
}
```

## Error cases
| Case | `ok` | `error.code` | UI text |
|---|---|---|---|
| Lemonade not reachable | false | `server_offline` | "Local AI server not reachable. Is Lemonade running?" |
| Model not loaded / wrong name | false | `model_not_found` | "Model missing: …" |
| Invalid input (format, empty, unreadable) | false | `invalid_input` | "This file type can't be read: …" |
| Model returns no valid JSON (after retry) | false | `invalid_response` | "Unclear answer, please try again." |
| Timeout | false | `timeout` | "This is taking too long …" |
| File operation failed (locked, outside archive) | false | `file_error` | "Could not move the file: …" |

## Target timings (measure on the demo laptop)
| Step | Target | Measured |
|---|---|---|
| First call (model loads) | ≤ 60 s ⚠️ | _…_ |
| `POST /api/documents/analyze`, PDF with text | ≤ 10 s | _…_ |
| `POST /api/documents/analyze`, photo/scan | ≤ 20 s ⚠️ | _…_ |
| `POST /api/ask` | ≤ 10 s | _…_ |
