---
type: contract
status: DRAFT – to be agreed between frontend and backend before 11 Dec
changes: only after agreement between frontend + backend, logged in decisions.md
---

# Interface frontend ↔ backend

> The frontend (`app/`) calls **only** the functions described here from `backend/`. Until the backend is ready, the frontend uses **fake responses in exactly this structure** (`app/fake_backend.py`). This file is a contract, not an implementation: the functions are built on 11 Dec.

## General rules
- Plain Python function calls (no HTTP between frontend and backend): `from backend.<module> import <function>`.
- Every function returns a **Pydantic model** (the frontend can use `.model_dump()`).
- Every response has the same envelope: `ok`, `result`, `warnings`, `meta`, `error`.
- Errors are **not** raised to the frontend; they come back as `ok: false` + `error`.
- The archive root folder comes from `.env` (`ARCHIVE_DIR`, default `./archive`). ⚠️ to be added to `.env.example` once agreed.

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

## 1. `analyze_document(path: Path) -> Response[DocumentAnalysis]`
**Purpose:** read one uploaded document and suggest name and folder. **Does not move anything.**

Input: path to the uploaded file (`.pdf`, `.png`, `.jpg`). PDFs with a text layer → pypdf; scans/photos → vision model.

`result` example:
```json
{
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
  "suggested_filename": "2025-03-14_MediaMarkt_Invoice_WashingMachine.pdf",
  "suggested_folder": "Invoices/Electronics",
  "reason": "Invoice for a household appliance; similar files are in Invoices/Electronics.",
  "confidence": 0.86,
  "quality": {
    "status": "green",
    "image_checks": {"sharpness": 312.5, "corners_found": true, "exposure_ok": true, "effective_dpi": 240},
    "missing_fields": [],
    "math_ok": true,
    "message": null
  }
}
```
- **`quality` (Should, photos/scans only):** traffic light so a bad photo is caught before the paper is thrown away.
  - `red` = image checks failed (blurry, a corner cut off, over/under-exposed) → UI asks to **retake the photo**; nothing is filed.
  - `yellow` = image is fine, but a mandatory field is missing/unreadable or net + VAT ≠ gross → UI shows the fields and the user confirms or edits them.
  - `green` = all checks passed.
  - Image checks are deterministic (OpenCV/NumPy), **not** done by the vision model: small VLMs often miss blur and invent values. Thresholds are heuristics and must be calibrated on our test photos. Build notes: [[image-quality|Image quality check]].
  - `missing_fields` uses the invoice fields of § 14(4) UStG (reduced list for invoices ≤ 250 € under § 33 UStDV): seller, date, invoice number, items, net amount, VAT rate and amount, gross amount.
- `doc_type` (fixed list, to agree): `invoice`, `receipt`, `contract`, `terms`, `bank`, `insurance`, `tax`, `medical`, `letter`, `other`.
- Unknown fields are `null`, never guessed. If `confidence < 0.6` the UI asks the user instead of filing automatically.

## 2. `file_document(path: Path, filename: str, folder: str) -> Response[FiledDocument]`
**Purpose:** rename and move the file after the user confirmed (or edited) the suggestion. Creates missing folders and adds the document to the search index.

`result` example:
```json
{
  "stored_path": "archive/Invoices/Electronics/2025-03-14_MediaMarkt_Invoice_WashingMachine.pdf",
  "folder_created": false,
  "indexed": true,
  "sha256": "9f2c…"
}
```
- The original file is stored **byte-for-byte unchanged** (colour, no re-compression); its SHA-256 is recorded so later changes are detectable. Derived files (e.g. a straightened image) are stored next to it, never instead of it.
- Never overwrites: on a name clash append `_2`, `_3`, …
- `folder` must stay inside `ARCHIVE_DIR` (no `..`).

## 3. `ask_archive(question: str) -> Response[SearchAnswer]`
**Purpose:** answer a natural-language question about the archive and point to the documents.

`result` example:
```json
{
  "answer": "Here is the invoice for your washing machine from 14 March 2025. The warranty is valid until 14 March 2027.",
  "sources": [
    {
      "stored_path": "archive/Invoices/Electronics/2025-03-14_MediaMarkt_Invoice_WashingMachine.pdf",
      "page": 1,
      "snippet": "Bosch WGG14400 … 549,00 EUR … Garantie 24 Monate",
      "score": 0.91
    }
  ]
}
```
- Sources are attached deterministically by the backend, not left to the model.
- No match → `answer` says so and `sources` is empty (not an error).

## 4. (Could) `list_deadlines(within_days: int = 90) -> Response[list[Deadline]]`
Deadline radar: upcoming warranty ends, cancellation periods, due dates from all filed documents.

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
| `analyze_document`, PDF with text | ≤ 10 s | _…_ |
| `analyze_document`, photo/scan | ≤ 20 s ⚠️ | _…_ |
| `ask_archive` | ≤ 10 s | _…_ |
