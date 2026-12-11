# Test cases: results table

Model: ____________________    Tested by: ____________________    Date tested: ____________

Repo commit: ____________    Hardware: ____________________

## How to fill this in

1. Run your model on every file in `real-life-testcases/by-quality/` and `ai-generated-testcases/`
   Skip `ai-generated-testcases/ground_truth/`, `real-life-testcases/corpus/` and the CSV/JSON/README files next to
   the folders: they are answer keys and indexes, not test inputs.
2. For each file, write the model's decision into the `model_result` column of the per-file sheet:
   - `success`: the model extracted the document and let it through (no flag)
   - `failure`: the model flagged it, rejected it or asked for a retake
   - Sheets: `real-life-testcases/expected_vs_model.csv` and `ai-generated-testcases/expected_results.csv`
3. Fill the `match` column: `yes` when `model_result` equals `expected_result`, otherwise `no`. In Excel or
   Google Sheets, use a formula in the first data row and drag it down:
   - `real-life-testcases/expected_vs_model.csv`: `=IF(F2=D2,"yes","no")` in column G
   - `ai-generated-testcases/expected_results.csv`: `=IF(E2=B2,"yes","no")` in column F
4. Filter each sheet by folder (the `file` column starts with it) and count the rows into the **Model success**,
   **Model failure** and **Match** columns below. Match % = Match / Files × 100.

To check extracted fields as well (vendor, invoice number, dates, amounts, line items), compare the model output
with the answer keys: `real-life-testcases/corpus/v1/answers/<doc_id>.json` (the `expected` block) and
`ai-generated-testcases/ground_truth/<id>.json`.

## How to read the columns

| Column | Meaning | Who fills it in |
|---|---|---|
| **Expected success** | Files that should go through: extract them and accept them, no flag | Pre-filled from the answer keys |
| **Expected failure** | Files that should be stopped: flagged for a person, rejected, or a retake requested | Pre-filled from the answer keys |
| **Model success** | Files your model let through | You, after a run |
| **Model failure** | Files your model stopped (flagged or rejected) | You, after a run |
| **Match** | Files where the model's decision equals the expected one | You, after a run |
| **Match %** | Match / Files × 100 | You, after a run |

Model success = Expected success does **not** mean every file was handled right: the model could pass a bad file
and stop a good one, and the counts would still be equal. Compare file by file in the per-file sheets:

- `real-life-testcases/expected_vs_model.csv`
- `ai-generated-testcases/expected_results.csv`

Each sheet has the columns `expected_result` (success / failure) and `model_result`. Fill in `model_result`, then
count the rows where they are equal; that count is **Match**.

---

## real-life-testcases

Source: [invoice-extraction-benchmark](https://github.com/DrewKraken/invoice-extraction-benchmark) (corpus v1, by InvoiceParser Pro,
documents CC BY 4.0, code MIT), sorted in `real-life-testcases/by-quality/`. Despite the folder name, these documents are
**synthetic** too; "real-life" means realistic layouts and capture damage, not real customer invoices.
Answer keys: `real-life-testcases/corpus/v1/answers/<doc_id>.json`

Expected values come from the benchmark's own `should_flag` field: `false` = expected success,
`true` = expected failure (the document should be flagged for a person). The benchmark expects **every** photo,
scan and handwritten file to be read correctly and **not** flagged, even the severe ones. Only 7 files should be
flagged: 5 whose figures don't add up and 2 that contain several invoices.

### Folder: 1-digital-pdf/ (113 files, sharp PDFs with a text layer)

| Subfolder | Files | Expected success | Expected failure | Model success | Model failure | Match | Match % | What it tests |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| clean/ | 31 | 30 | 1 |  |  |  |  | Standard layouts, date and decimal formats. Failure: `clean-us-overpaid-invoice` (total 23 % too high) |
| currency/ | 19 | 19 | 0 |  |  |  |  | USD, ZAR, NAD, EUR, GBP, ZMW; dual-currency |
| tax/ | 14 | 14 | 0 |  |  |  |  | VAT per line, VAT-inclusive, zero-rated, withholding |
| credit/ | 10 | 10 | 0 |  |  |  |  | Credit notes: minus, brackets, `CR`, no sign |
| multipage/ | 10 | 10 | 0 |  |  |  |  | 2–8 pages, totals on last page |
| freight/ | 16 | 16 | 0 |  |  |  |  | Carrier and forwarding invoices, trip/load references |
| hard/ | 13 | 7 | 6 |  |  |  |  | Several invoices in one file (2 failures), statements, no invoice number, totals that don't add up (4 failures) |
| **Total** | **113** | **106** | **7** |  |  |  |  |  |

### Folder: 2-scanned/ (15 files, scanner and fax images)

| Subfolder | Files | Expected success | Expected failure | Model success | Model failure | Match | Match % | What it tests |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| mild/ | 5 | 5 | 0 |  |  |  |  | Grayscale, noise, fax, punch holes, stamp (light) |
| moderate/ | 5 | 5 | 0 |  |  |  |  | Same, medium damage |
| severe/ | 5 | 5 | 0 |  |  |  |  | Same, heavy damage |
| **Total** | **15** | **15** | **0** |  |  |  |  |  |

### Folder: 3-phone-photo/ (45 files, phone photos)

| Subfolder | Files | Expected success | Expected failure | Model success | Model failure | Match | Match % | What it tests |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| mild/ | 15 | 15 | 0 |  |  |  |  | Tilt, rotation, blur, low light, shadow, compression, low-res, crumpled, stains, pen marks, cut edges, screen photo, combo (light) |
| moderate/ | 15 | 15 | 0 |  |  |  |  | Same, medium damage |
| severe/ | 15 | 15 | 0 |  |  |  |  | Same, heavy damage |
| **Total** | **45** | **45** | **0** |  |  |  |  |  |

### Folder: 4-handwritten/ (8 files, hand-filled invoice books)

| Subfolder | Files | Expected success | Expected failure | Model success | Model failure | Match | Match % | What it tests |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| neat/ | 2 | 2 | 0 |  |  |  |  | Easy-to-read handwriting |
| average/ | 3 | 3 | 0 |  |  |  |  | Average handwriting |
| poor/ | 3 | 3 | 0 |  |  |  |  | Hard-to-read handwriting |
| **Total** | **8** | **8** | **0** |  |  |  |  |  |

### Folder: 5-blurry-only/ (6 files, the blurry phone photos)

These files are also in `3-phone-photo/`, so they are **not** added to the grand total.

| Subfolder | Files | Expected success | Expected failure | Model success | Model failure | Match | Match % | What it tests |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| mild/ | 2 | 2 | 0 |  |  |  |  | Motion blur + out-of-focus (light) |
| moderate/ | 2 | 2 | 0 |  |  |  |  | Same, medium blur |
| severe/ | 2 | 2 | 0 |  |  |  |  | Same, heavy blur |
| **Total** | **6** | **6** | **0** |  |  |  |  |  |

### real-life-testcases summary

| Folder | Files | Expected success | Expected failure | Model success | Model failure | Match | Match % |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1-digital-pdf/ | 113 | 106 | 7 |  |  |  |  |
| 2-scanned/ | 15 | 15 | 0 |  |  |  |  |
| 3-phone-photo/ | 45 | 45 | 0 |  |  |  |  |
| 4-handwritten/ | 8 | 8 | 0 |  |  |  |  |
| **Total** | **181** | **174** | **7** |  |  |  |  |

---

## ai-generated-testcases

Folder: `ai-generated-testcases/`. Answer keys are in
`ai-generated-testcases/ground_truth/<id>.json`.
`ground_truth/` is not a test input and is not counted.

Expected values come from `expected_decision` in `ai-generated-testcases/expected_results.csv`: `proceed` = expected success,
`review` or `reject` = expected failure. Unlike the benchmark above, these test cases expect unreadable or
cut-off photos to be **stopped** (ask for a retake), not guessed.

| Folder | Files | Expected success | Expected failure | Model success | Model failure | Match | Match % | What it tests |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| pdf/ | 22 | 22 | 0 |  |  |  |  | Digital PDFs (incl. 2- and 3-page, Factur-X hybrid) |
| pdf_scanned/ | 14 | 14 | 0 |  |  |  |  | Image-only PDFs: grey, colour, 75 dpi, upside down, fax, stamp, handwritten note, two invoices in one PDF |
| images/ | 19 | 19 | 0 |  |  |  |  | PNG, JPG, WEBP, BMP, TIFF (fax, multi-page), screenshot |
| photos/ | 23 | 15 | 8 |  |  |  |  | Good, skewed, dark, shadow, crease, stain, rotated, crumpled, HEIC. Failures: 2 blurry, low-res, unreadable, 2 cut off, last page only, glare |
| xml/ | 18 | 18 | 0 |  |  |  |  | XRechnung, Peppol UBL, CII (ZUGFeRD/Factur-X), FatturaPA |
| office/ | 15 | 15 | 0 |  |  |  |  | DOCX, XLSX, CSV, TSV |
| text/ | 15 | 15 | 0 |  |  |  |  | HTML, TXT, Markdown, JSON, raw OCR text |
| email/ | 12 | 11 | 1 |  |  |  |  | `.eml` with PDF/XML/photo/ZIP attachments, HTML body, reply chain. Failure: bank-change fraud email |
| edge_cases/ | 37 | 7 | 30 |  |  |  |  | Validation traps as PDF + photo. Success: discount line, rounding, dual currency, original of the duplicate |
| **Total** | **175** | **136** | **39** |  |  |  |  |  |

---

## Grand total

| Set | Files | Expected success | Expected failure | Model success | Model failure | Match | Match % |
|---|---:|---:|---:|---:|---:|---:|---:|
| real-life-testcases | 181 | 174 | 7 |  |  |  |  |
| ai-generated-testcases | 175 | 136 | 39 |  |  |  |  |
| **All** | **356** | **310** | **46** |  |  |  |  |
