---
type: contract
status: DRAFT – to be agreed between frontend and backend before 11 Dec
changes: only after agreement between frontend + backend, logged in decisions.md
---

# Interface frontend ↔ backend

> The React web frontend calls FastAPI at `http://127.0.0.1:8000/api` during the desktop demo. It uses matching mock responses via `VITE_USE_MOCK=true` while the backend is being built. Python tests can exercise backend service functions directly. The post-demo Android client will use the same endpoints through an authorized HTTPS proxy.

## General rules
- **Transport:** HTTP JSON REST API served by FastAPI + Uvicorn (`backend/api.py`, port `8000` via `BACKEND_PORT` in `.env`). File uploads use `multipart/form-data`; file downloads/previews return raw file bytes with appropriate `Content-Type`.
- **Internal Python layer:** Keep underlying business logic as pure Python functions returning **Pydantic models** (`Response[T]`) inside `backend/` modules so `pytest` tests and the FastAPI router share one schema.
- **Same envelope for every JSON endpoint:** `ok`, `result`, `warnings`, `meta`, `error`.
- **Errors:** Return the JSON envelope with `ok: false`, `result: null`, a stable `error.code`, a displayable `error.message`, and the appropriate HTTP error status. Translate framework validation errors into the same envelope. Omit internal paths and tracebacks.
- **Storage:** Use `ARCHIVE_DIR` (default `./archive`, ignored by Git) and its `_inbox` subdirectory. File lookups use opaque IDs. A client may supply a logical folder and basename when filing or editing a document destination. Resolve paths on the server and keep internal paths, including absolute paths to the archive, out of API responses.
- **Desktop network boundary:** Bind FastAPI and Vite to `127.0.0.1`. Accept the configured loopback Host only. Permit the configured Vite origin in CORS (default `http://127.0.0.1:5173`) and reject browser writes from a missing or different Origin. The desktop launcher derives `VITE_API_BASE_URL` and the allowed origin from the configured ports. Apply the separate [remote access rules](../backend/README.md#native-android-and-remote-access-rules) before exposing any endpoint to Android.

## Envelope
```json
{
  "ok": true,
  "result": { },
  "warnings": ["unsure: date could not be read"],
  "meta": {
    "model": "Qwen3-VL-4B-Instruct-GGUF",
    "device": "GPU",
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
  "active_model": "Qwen3-VL-4B-Instruct-GGUF",
  "device": "GPU",
  "tokens_per_s": 30.5,
  "telemetry": false
}
```

## 2. `POST /api/documents/analyze` (`analyze_document(path: Path) -> Response[DocumentAnalysis]`)
**Purpose:** Receive one uploaded document (PDF, scan, or smartphone camera capture), run extraction and analysis, and stage successful uploads unchanged in Inbox under a server-generated `upload_id`. Return a suggested filename and folder so the frontend can immediately auto-file confident uploads or flag low-confidence uploads for review.

- **Request:** `multipart/form-data`, form field `file`. Validate the file server-side before parsing and bound upload size and processing time. The desktop picker offers `.pdf` only; the phone also sends photos. PDFs go through `pypdf` plus the local chat model.
- **Photos (JPEG or PNG, detected by their bytes):** The local vision model (Qwen3-VL) reads the page and transcribes it for search. The server checks every photo itself and never accepts quality results from the client. Today it measures only the resolution (`low_resolution` below 1000 px on the short side, HTTP 409 `not_fileable` below 480 px) and always adds `check_incomplete`, because blur, glare and cut-off edges are not checked yet ([[image-quality|Image quality check]]). Photos are therefore always `yellow` and wait for review. A sideways phone photo (EXIF orientation) is described to the model, since the model sees the raw pixels. HEIC, WebP and other image formats return `invalid_input`. The original bytes are stored unchanged. On the demo laptop, one photo takes about 30 to 50 s.
- **Unreadable PDF:** If the file cannot be opened (e.g. corrupt or password-protected), or the extraction pipeline yields no usable text on any page (including image-only PDFs in the demo), return HTTP 422 with `ok: false`, `result: null`, and `error.code: "invalid_input"`. Discard any temporary copy. The failed upload has no fileable Inbox entry and contributes nothing to the search index. The UI shows the error and lets the user choose another PDF.
- **Partially readable PDF:** If some pages yield usable text, analyze those pages and keep their original 1-based page numbers when indexing them after filing. Return a warning identifying the skipped pages and surface it on the `Auto-filed` or `Needs review` card.
- **Agreed filename format:** `YYYY_MM_DD_Company_ShortSlug.ext` (e.g. `2025_03_14_MediaMarkt_WashingMachine.pdf`). Do **not** include `doc_type` in the filename because the folder encodes the category. Folders are a **single, flat level** (no subfolders): `Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`. The LLM picks exactly one of these names (`suggested_folder`); anything else is rejected and mapped to `Other`; the backend sanitizes filenames to be Windows-safe.

`result` example:
```json
{
  "upload_id": "upl_9f2c4a1b",
  "original_filename": "document_0042.pdf",
  "doc_type": "invoice",
  "title": "Washing machine purchase",
  "date": "2025-03-14",
  "sender": "MediaMarkt",
  "amount": 549.00,
  "currency": "EUR",
  "items": ["Bosch WGG14400 washing machine"],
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
    "math_ok": null,
    "message": null
  }
}
```
- **`quality` is a plausibility check for review.** For invoices and receipts, `missing_fields` lists absent `sender`, `date`, `amount`, or `currency` values. It is empty for other document types. Compare net plus VAT with gross only if all three totals are available in the document. Report `math_ok: null` when the check was skipped. `image_checks` is `null` for PDFs and lists one result per page for photos. Statutory invoice requirements and permission to discard originals are outside this check.
  - `yellow` = at least one expected field is missing or the observed totals disagree. Show the extracted fields and warning for review.
  - `green` = the checks actually run produced no warnings. Unreadable PDFs follow the HTTP 422 rule above.
  - `red` never appears in a response: a red image check blocks the upload on the server (HTTP 409 `not_fileable`). See [[image-quality|Image quality check]].
- `doc_type` is one of `invoice`, `receipt`, `contract`, `terms`, `bank`, `insurance`, `tax`, `medical`, `letter`, `other`. The top-level mapping is `invoice/receipt → Invoices`, `contract/terms → Contracts`, `bank → Bank`, `insurance → Insurance`, `tax → Taxes`, `medical → Medical`, and `letter/other → Other`.
- Represent unknown extracted fields with `null`. If `confidence >= 0.6` and `quality.status === "green"`, the frontend auto-files the upload immediately by calling `POST /api/documents/file` without requiring user confirmation, showing the `Auto-filed` card with an `Edit` option. Otherwise it pauses for manual review (`Needs review`), which includes every photo until the image checks are complete.

## 3. `POST /api/documents/file` (`file_document(upload_id: str, filename: str, folder: str) -> Response[FiledDocument]`)
**Purpose:** The frontend calls this automatically right after `POST /api/documents/analyze` for confident uploads (`confidence >= 0.6` and `quality.status !== "red"`) without manual user confirmation, or after user review/edit for `Needs review` uploads. Keeping `analyze` and `file` separate preserves auditability, safe path validation, and idempotency. Extracted fields are display-only. The backend accepts only eligible Inbox uploads, ensures the target folder exists, and adds the filed document to the search index.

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
  "filename": "2025_03_14_MediaMarkt_WashingMachine.pdf",
  "folder": "Invoices",
  "folder_created": false,
  "indexed": true,
  "sha256": "9f2c..."
}
```
- The original file is stored **byte-for-byte unchanged** (colour, no re-compression); its SHA-256 is recorded so later changes are detectable. Derived files (e.g. a straightened image) are stored next to it, never instead of it.
- Preserve the file type and never overwrite on name collision. Assign `_2`, `_3`, and so on, and return the final filename. Repeating `POST /api/documents/file` for an already filed upload returns the existing result rather than creating another copy.
- Validate `folder` as exactly one of the seven fixed flat categories (no `/`, no subfolders). Validate `filename` as one Windows-safe basename. Reject absolute paths, traversal, reserved file names, and paths through symlinks or junctions that leave the authorized folder. Keep Inbox and index paths outside allowed destinations.
- Treat filing as complete only once both the original and its index are available. If indexing fails after the move, restore the staged file or retain recoverable state for retry. Keep an incomplete filing out of search and filed listings.

## 4. `POST /api/ask` (`ask_archive(question: str) -> Response[SearchAnswer]`)
**Purpose:** Answer a natural-language question about the archive and point to the source documents.

- **Request (`application/json`):** `{ "question": "Find the invoice for the washing machine I bought last year." }`

`result` example:
```json
{
  "answer": "I found the MediaMarkt invoice for the Bosch washing machine dated 14 March 2025.",
  "sources": [
    {
      "document_id": "doc_01JFQ9X2",
      "filename": "2025_03_14_MediaMarkt_WashingMachine.pdf",
      "folder": "Invoices",
      "page": 1,
      "snippet": "Bosch WGG14400 … 549,00 EUR … Garantie 24 Monate",
      "score": 0.91
    }
  ]
}
```
1. **Retrieve candidates.** Ask the model for German and English keyword variants and optional folder/date hints. Validate the response and keep names and model numbers from the question. If the keyword response is malformed or empty, use terms from the original question. Build the FTS5 expression from escaped literal terms joined with OR and pass it with filter values as SQL parameters. Search filed page text plus metadata. Use summaries to find additional candidate documents when page matches are sparse, then retrieve their actual pages as evidence.
   - Use approximate dates (e.g. "about a year ago", relative to the server's current date) and inferred folders to boost ranking. Apply a hard date range or folder filter only when explicitly required by the question. If retrieval is empty, make one broader pass by adding original-question terms and splitting multiword phrases, while keeping any explicit constraints.
2. **Answer from evidence.** Give the model the top-ranked page passages as untrusted data with backend-assigned reference IDs. The model has no file or network tools. Populate `sources` from the original page records for reference IDs cited by the model and validated against the passages it received. If multiple documents fit and the evidence cannot distinguish them, ask for a detail such as the seller or purchase date. If evidence is insufficient or a factual answer lacks valid references, report that there is insufficient evidence. Return `sources: []` for clarification and insufficient-evidence responses. Summaries alone do not count as page evidence. Render document text, filenames, and model output as text in the UI.

- If retrieval finds no match, return `ok: true`, a no-match message, and `sources: []`. A failed index query returns an error, and an unavailable or timed-out model uses the corresponding server or timeout error.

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
**Purpose:** List filed documents and open their originals from the web Folders and source views. An Inbox list for Android is a post-demo extension.

- **`GET /api/documents?folder=Invoices`** (`folder` optional) → returns:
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
- **`GET /api/documents/{document_id}/file`** streams a filed PDF by `document_id` as `application/pdf`. Source cards use this route and the cited page number. The Inbox uses `upload_id` for filing and has no download route in the demo.

## Post-demo extensions

Agree on separate contract additions for image uploads, the Android Inbox, and a deadline radar before implementation. Deadline extraction needs evidence for the concrete date and its meaning. Omit entries when a deadline cannot be supported. Post-filing rename/move (`Edit` after auto-filing) can be backed by an optional `PATCH /api/documents/{document_id}` endpoint if agreed later; during the demo, `Edit` in `Needs review` submits edited `{ filename, folder }` to `POST /api/documents/file`.

## Error cases
| Case | `ok` | `error.code` | UI text |
|---|---|---|---|
| Lemonade not reachable | false | `server_offline` | "Local AI server not reachable. Is Lemonade running?" |
| Model not loaded / wrong name | false | `model_not_found` | "Model missing: …" |
| Invalid input (unsupported format or empty upload) | false | `invalid_input` | "Choose a supported, non-empty file." |
| Unreadable PDF (HTTP 422) | false | `invalid_input` | "Storic couldn't read this PDF. Upload an unlocked PDF with selectable text." |
| Model returns no valid JSON (after retry) | false | `invalid_response` | "Unclear answer, please try again." |
| Timeout | false | `timeout` | "This is taking too long …" |
| File operation failed (locked, outside archive) | false | `file_error` | "Could not move the file: …" |
| Filing not available for this upload (HTTP 409) | false | `not_fileable` | "Analyze the document again before filing it." |
| Search index query failed (HTTP 500) | false | `search_error` | "Storic couldn't search the archive. Try again." |
| Unexpected backend error (HTTP 500, traceback in the backend console) | false | `server_error` | "Storic hit an unexpected error. Try again." |

## Target timings (measure on the demo laptop)
| Step | Target | Measured |
|---|---|---|
| First call (model loads) | ≤ 60 s ⚠️ | _…_ |
| `POST /api/documents/analyze`, PDF with text | ≤ 10 s | _…_ |
| `POST /api/ask` | ≤ 10 s | _…_ |
