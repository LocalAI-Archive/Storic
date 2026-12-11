# Invoice test corpus

Synthetic invoices for testing local LLM / VLM extraction. **All companies, people, VAT IDs and bank
accounts are fictional.** IBANs have valid mod-97 checksums but belong to no one (except the deliberately
broken one in `EDGE02`).

Each document has a **ground truth** in `ground_truth/<id>.json`. `manifest.csv` / `manifest.json` map every
file to its id, format and expected validation flags.

## Folders

| Folder | Files | What's inside |
|---|---|---|
| `pdf/` | 22 | Digital PDFs with a text layer for all 21 base invoices (one has 3 pages, one 2 pages), plus a Factur-X hybrid with embedded XML |
| `pdf_scanned/` | 14 | Image-only PDFs: grey, colour, 75 dpi, upside down, 1-bit fax, 3-page scan, RECEIVED stamp, handwritten note, phone photos in a PDF, **two different invoices in one PDF** |
| `images/` | 19 | PNG (150/300 dpi, grayscale), JPG, WEBP, BMP, TIFF (fax G4, LZW colour, multi-page), PDF-viewer screenshot |
| `photos/` | 23 | Phone photos: good, skewed, extreme angle, blurry, unreadable blur, motion blur, glare, flash in the dark, dark, shadow, folded crease, coffee stain, low-res, cut off at the bottom, cropped on the left, rotated 90°/180°, last page only, crumpled receipt, 2× HEIC |
| `xml/` | 18 | XRechnung (UBL), Peppol BIS 3 (UBL) invoices and a credit note, CII (ZUGFeRD/Factur-X), FatturaPA, VAT category E (exempt) and AE (reverse charge) |
| `office/` | 15 | DOCX, XLSX (plain values / formulas with no cached values), CSV (`;` and `,` separators, decimal comma and point), TSV |
| `text/` | 15 | HTML, TXT, Markdown, billing-API JSON (amounts in cents), raw noisy OCR text |
| `email/` | 12 | `.eml`: PDF attachment, PDF + XML, photo attachment, ZIP, scanned PDF, 2 invoices in one email, HTML-body-only, inline plain text, reply chain, bank-change fraud email |
| `edge_cases/` | 37 | 18 invoices that test validation, each as PDF + photo (plus the original that EDGE06 duplicates) |

Some files contain more than one invoice. In the manifest their `invoice_id` lists both, separated by `;`
(for example `INV02;INV05`).

## Base invoices

| id | Seller (country) | Lang | Currency | Notable |
|---|---|---|---|---|
| INV01 | Kestrel Bürobedarf GmbH (DE) | de | EUR | standard, 19 % |
| INV02 | Lumen Web Studio d.o.o. (BA) | bs | BAM (KM) | 17 % PDV, Bosnian |
| INV03 | Bramblewood Consulting LLC (US) | en_US | USD | Letter size, sales tax on goods only, ACH instead of IBAN |
| INV04 | Harbourline Logistics Ltd (GB) | en_GB | GBP | 33 lines, **2 pages**, 20 % + 0 % |
| INV05 | Alpenblick Software AG (CH) | de_CH | CHF | 8.1 % MWST, `1'234.56` number format |
| INV06 | Atelier Mistral SARL (FR) | fr | EUR | `1 234,56`, Factur-X hybrid |
| INV07 | Kestrel Bürobedarf GmbH (DE) | de | EUR | **credit note** (negative amounts) |
| INV08 | Kafana Stari Most (BA) | bs | BAM | 80 mm **till receipt**, prices include VAT |
| INV09 | Veldhuis Groothandel B.V. (NL) | en | EUR | **mixed VAT** 21 / 9 / 0 % |
| INV10 | Gorska Elektronika d.o.o. (SI → DE) | en | EUR | **reverse charge**, 0 % VAT |
| INV11 | Fonderia Bellaluce S.r.l. (IT) | it | EUR | 22 % IVA, FatturaPA XML |
| INV12 | Tischlerei Bergquell GmbH (AT) | de | EUR | 20 %, 2 % early-payment discount (Skonto) in the terms |
| INV13 | Jadran Solar d.o.o. (HR) | hr | EUR | 25 % PDV, OIB |
| INV14 | Vinarija Sremski Breg d.o.o. (RS) | sr | RSD | large amounts (366.780,00 RSD), PIB |
| INV15 | Cerámicas Valdeluz S.L. (ES) | es | EUR | 21 % IVA, NIF |
| INV16 | Drukarnia Pod Lipami Sp. z o.o. (PL) | pl | PLN | Faktura VAT, **23 % + 5 %**, `1 050,00 zł` |
| INV17 | Shannonside Software Ltd (IE) | en_IE | EUR | 23 %, Eircode postcodes |
| INV18 | Lakeshore Lingua Inc. (CA) | en_CA | CAD | 13 % HST, `$` means CAD, EFT instead of IBAN |
| INV19 | Fjällsjö Snickeri AB (SE) | sv | SEK | 25 % moms, bankgiro + OCR reference |
| INV20 | Fotografie Jana Wendt (DE) | de | EUR | **Kleinunternehmer §19 UStG, no VAT**, tax number instead of VAT ID |
| INV21 | Kamenolom Brezik d.o.o. (BA) | bs | BAM | **60 lines, 3 pages**, summary invoice for 6 delivery notes |

## Edge cases (`expected_flags`)

| id | flag | what's wrong |
|---|---|---|
| EDGE01 | `total_mismatch` | printed total = subtotal + tax + 100 |
| EDGE02 | `invalid_iban` | two IBAN digits swapped |
| EDGE03 | `due_date_before_issue_date` | due 11 Nov, issued 25 Nov |
| EDGE04 | `missing_invoice_number` | no number anywhere, so the model must return `null` |
| EDGE05 | `ambiguous_date_format` | `04/03/2026` (UK, so DD/MM) |
| EDGE06 | `duplicate_invoice_number` | same number as INV01 (`edge_cases/EDGE06_original_INV01.pdf`) |
| EDGE07 | `tax_amount_mismatch` | 19 % printed, but VAT was computed at 16 % |
| EDGE08 | `not_an_invoice` | it's a quotation (DEVIS) |
| EDGE09 | `proforma_not_tax_invoice` | FACTURA PROFORMA |
| EDGE10 | `line_amount_mismatch` | one line prints 1.927,00 where 6 × 312,00 = 1.872,00 |
| EDGE11 | `invalid_vat_id` | malformed Dutch VAT ID |
| EDGE12 | `date_in_future` | issue date in 2027 |
| EDGE13 | *(none)* | RSD invoice that also prints an EUR equivalent; currency must stay RSD |
| EDGE14 | `already_paid` | red BEZAHLT stamp, "received with thanks" note |
| EDGE15 | *(none)* | legitimate negative discount line; keep the minus sign |
| EDGE16 | `not_an_invoice` | payment reminder (Zahlungserinnerung) for INV01 |
| EDGE17 | *(none)* | VAT rounded per line, so it is 0.01 off; must **not** be flagged |
| EDGE18 | `iban_changed_vs_known_vendor` | Kestrel lookalike with a Lithuanian IBAN; see also `email/EDGE18_bank_change_notice.eml` |

## Expected decision: proceed or not

Every file has a known correct outcome. See **`expected_results.csv`** (sorted: proceed, then review, then reject),
the `expected_result` / `expected_decision` / `decision_reason` columns in `manifest.csv`, and
`expected_success` / `expected_decision` / `decision_reason` in each `ground_truth/*.json`.

`expected_result` is `success` for `proceed` and `failure` for `review` or `reject`. In `expected_results.csv`,
fill `model_result` (success / failure) from your model's run; `match` is where the two are equal.

| Decision | Expected result | Files | When |
|---|---|---|---|
| `proceed` | success | 136 | Valid document. Extract it and pass it on. Includes credit notes, receipts, reverse charge, VAT-exempt, discount lines, a 0.01 rounding difference, a dual-currency invoice, rotated or dark but readable photos, and files with 2 invoices (split them first). |
| `review` | failure | 19 | Possibly a real invoice, but something is wrong or missing: total, VAT amount or line amount mismatch, invalid IBAN or VAT ID, due date before issue date, date in the future, missing invoice number, ambiguous dates, glare hiding fields. Send to a human. |
| `reject` | failure | 20 | Don't process: quote, proforma, payment reminder, duplicate, already paid, bank-details fraud (file and email), or a capture that can't be read (blurry, too low-res, cut off, last page only). Bounce it or ask for a retake. |

Rules:
- A reject flag beats a review flag, and a review flag beats proceed.
- A capture problem overrides the invoice's own decision. For example, INV02 is valid, but `photos/INV02_blurry.jpg` is `reject`.
- Judge each file on its own. The same invoice exists in several formats (INV01 as PDF, XML, TXT and photos). Those
  copies are not duplicates of each other. The only intended duplicate pair is
  `edge_cases/EDGE06_original_INV01.pdf` (proceed) + `EDGE06_duplicate_number.pdf` (reject).

## Ground-truth schema

```json
{
  "id": "INV01", "document_type": "invoice | credit_note | receipt | quote", "language": "de",
  "invoice_no": "RE-2026-04718", "date": "2026-11-03", "due_date": "2026-12-03", "currency": "EUR",
  "vendor": {"name", "address", "country", "vat_id", "email", "phone"},
  "buyer":  {"name", "address", "country", "vat_id"},
  "subtotal": 1185.15, "tax": 225.18, "total": 1410.33,
  "tax_breakdown": [{"rate": 19.0, "base": 1185.15, "amount": 225.18}],
  "iban": "DE96…", "bic": "…", "iban_checksum_valid": true, "reference": "…",
  "line_items": [{"description", "quantity", "unit", "unit_price", "tax_rate", "amount"}],
  "prices_include_tax": false, "expected_flags": [], "notes": "",
  "expected_decision": "proceed | review | reject", "expected_success": true, "decision_reason": "",
  "reverse_charge | vat_exempt | paid | valid_until | bank_details": "only present when relevant"
}
```

Dates are ISO and amounts are plain numbers, whatever format the document prints. For scoring, compare
numbers with a tolerance of ±0.01, normalise whitespace and case in strings, and compare IBANs without spaces.

The files were generated once with fixed seeds; the generator script is not part of this folder.
