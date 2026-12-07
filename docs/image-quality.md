# Image quality check – build notes

> For the agent that builds the photo/scan check on 11 Dec. Contract: `quality` field in [[interface|Interface]] (`analyze_document`). All thresholds are **heuristics** – calibrate them on our own test photos in `testdata/` before the demo.

## Why
- A photo or scan may replace the paper only if it is **legible, complete and unchanged** (GoBD, Rz. 130 ff.). No law prescribes a dpi value.
- Neither OCR nor small models reliably flag a bad image: vision models (e.g. Qwen3-VL-4B) often **do not notice** blur or cut-off parts and then invent values. So the image check is deterministic code that runs **before** text extraction; the model only reads fields from the extracted text.

## Pipeline (in this order, stop at the first red)
| # | Step | How | Red / yellow if |
|---|---|---|---|
| 1 | Load + keep original | Store the uploaded bytes unchanged; compute SHA-256. Work on a copy. | – |
| 2 | Find the document | OpenCV: grayscale → blur → Canny → largest 4-point contour (`approxPolyDP`). Warp to a straight page. | **Red:** no 4 corners found, or a corner within ~2 % of the image border (page cut off) |
| 3 | Resolution | Effective dpi = warped page width in px / paper width (A4 = 8.27 in, receipt ≈ 3.1 in). | **Red:** < 150 dpi · **Yellow:** < 200 dpi (target 300) |
| 4 | Sharpness | Resize page to fixed width (e.g. 1200 px). Variance of Laplacian (`cv2.Laplacian(gray, cv2.CV_64F).var()`) per tile (e.g. 4×4), use the median of tiles that contain text. | **Red:** median < ~100 (start value, tune) |
| 5 | Exposure / glare | Histogram: share of pixels ≥ 250 and ≤ 5; largest bright blob. Contrast = std of gray values. | **Red:** > ~5 % clipped white in the page or a large glare blob · **Yellow:** low contrast (faded thermal paper) |
| 6 | Read fields | Text extraction as in the pipeline in `docs/context.md` (local OCR, e.g. Tesseract, on the warped page), then the chat model fills a fixed JSON schema; every field `null` if not readable – never guess. Prompt must say so. | **Yellow:** low mean OCR confidence (if available) |
| 7 | Mandatory fields | Invoice > 250 €: seller name/address, buyer name/address, seller tax no./VAT ID, date, invoice number, items, delivery date, net per rate, VAT rate + amount (§ 14(4) UStG). ≤ 250 €: seller, date, items, gross + VAT rate (§ 33 UStDV). | **Yellow:** a field is `null` |
| 8 | Cross-checks | net + VAT = gross (±0.01 €); VAT rate ∈ {19, 7, 0}; German VAT ID = `DE` + 9 digits; date not in the future. | **Yellow:** any check fails |
| 9 | Result | `green` / `yellow` / `red` + one short user message. | – |

**Red → "Please retake the photo: <reason>".** Nothing is filed.
**Yellow → show the fields, user confirms or edits.** Distinguish "photo problem" (retake) from "the invoice itself lacks a field" (just inform the user).

## Storage rules
- Original file byte-for-byte unchanged, in colour (colour can carry meaning), no re-compression; SHA-256 in the metadata.
- Derived files (warped page, thumbnail) stored next to the original, never replacing it.
- Never overwrite or silently delete; e-invoices (XRechnung/ZUGFeRD) are stored as the original file, not as an image.

## Dependencies
- `opencv-python-headless` + `numpy` (already pinned). **Pin an exact OpenCV version in `requirements.txt` and install it on all laptops before 11 Dec** (rule 8 in `AGENTS.md`).
- If Tesseract is used for OCR (see `docs/context.md`), its word confidences are a cheap extra quality signal.

## Demo idea
Upload a deliberately blurry photo → red "retake" message → retake → green → filed. Shows that the app protects the user from losing a receipt.
