# Photo and scan quality checks

**Teammate assignment · Phase 2 · planned, untested.** Build a local Python function that checks one page at a time and tells the backend which page needs a retake and why. A teammate can test it with synthetic images without running FastAPI, Lemonade or the frontend. The desktop demo stays on text PDFs with `quality.image_checks = null`.

## Ownership and setup

- **Quality teammate (Almir)** — implement the page checker, synthetic fixtures, calibration notes and tests. Coordinate with the backend owner to reserve `backend/image_quality.py` and `tests/test_image_quality.py` for this task in a separate worktree. Keep fixtures and calibration results in `testdata/image_quality/`. Follow [repository rules](../AGENTS.md) for branch ownership and logging.
- **Backend owner (Robin)** — handle upload limits, decoding, orientation, PDF rendering, model calls, document checks, storage and filing. Import the checker only in the photo/scan path. A missing image dependency must leave text PDFs usable.
- **Frontend owner (Julius)** — handle grouping, page order, preview and replacement. Agree on any HTTP changes with the backend owner before enabling image uploads. The Python result below is internal.
- **Dependency handoff** — NumPy is already pinned. Propose an exact OpenCV package and version to the backend owner. Obtain approval before changing shared requirements. Verify a clean offline install on Windows 11 with Python 3.12. Record the version and test result, including anything still unverified.

## Python contract

Implement `check_page(image: np.ndarray, *, page_number: int) -> PageQuality`. Define the result type in the same module. The caller passes a non-empty, upright, 8-bit BGR image with shape `(height, width, 3)` and the original **1-based** page number. Treat the array as read-only. Raise `ValueError` for invalid input or page numbers. Do no file, network, model or database work.

Example result for a blurry second page, shown as JSON for readability. The measurement is illustrative.

```json
{
  "page_number": 2,
  "status": "red",
  "issues": ["blur"],
  "metrics": {"laplacian_variance": 12.4}
}
```

- Return a stable list of unique issue codes and finite numeric measurements. Keep thresholds in one place. Document metric units, resizing and threshold choices alongside the fixtures.
- **Green** means all required checks ran and found no issues. **Yellow** means the result is uncertain and needs review. **Red** means a clear defect requires a retake. Red takes precedence over yellow. Keep all detected issues.
- If a check cannot run, report `check_incomplete` and return at least yellow. If the checker crashes or is unavailable, the backend must stop automatic filing and report the failure separately. A system error should never prompt a retake.

## Checks to implement

Measure resolution before resizing. Evaluate lighting and contrast on the detected page to avoid scoring the desk around it. Calibrate with synthetic examples before making a defect blocking.

| Issue code | Suggested measurement | Guard against false alarms |
|---|---|---|
| `low_resolution` | Page dimensions in source pixels | Upscaling hides missing detail. |
| `blur` | Variance of the Laplacian on text regions at a consistent scale | White margins and sparse pages have few edges. |
| `cut_off` | Evidence of content clipped at an image edge | A missing paper outline alone is inconclusive, especially for scans. |
| `glare` | Local saturated patches obscuring text | Plain white paper can also be bright. |
| `underexposed`, `overexposed` | Dark and bright pixel proportions on the page | Check whether content remains legible. |
| `low_contrast` | Local brightness difference between print and background | Ignore empty margins. |

## Integration example for the backend owner

1. Keep the uploaded bytes unchanged. Work on copies and record each original's SHA-256 when filed. For mixed PDFs, send only pages that need image recognition through the checker.
2. For two photos grouped as one invoice, call the checker twice in the user's order. If page 2 is red, block filing on the server, keep page 1 and request only page 2 again. Replace its result and invalidate any stale document analysis.
3. Once no page is red, use local Qwen3-VL to extract visible text by page. Evaluate sender, date, amount and currency **once across the invoice**. Compare net plus VAT with gross only if all three appear. A skipped comparison is neither a mismatch nor proof of accuracy.
4. Any yellow page or document warning requires review. Show extracted fields read-only and allow retake or confirmation. Only name and folder are editable. Apply the [filing contract](interface.md) separately. Keep one archive entry with ordered page references for search.

Missing-page detection, duplicate detection and deciding whether photos belong together are separate document-level tasks. These checks cannot certify invoice completeness, legal compliance or whether a paper original may be discarded.

## Acceptance checklist

Run `py -3.12 -m pytest -q tests/test_image_quality.py` on Windows or `python3.12 -m pytest -q tests/test_image_quality.py` on Linux in the prepared environment.

- [ ] A clear synthetic invoice passes. Include a clean scan without visible paper edges, a sparse page and a photo on a dark desk.
- [ ] Test each defect above in isolation, a borderline case and combined defects. Assert issue codes, severity precedence and page numbers. Record expected and observed results on a separate validation set.
- [ ] Test invalid arrays and page numbers, repeatability, unchanged input bytes and an incomplete check. Run offline without the model or API.
- [ ] Send the backend owner the commit, test command, results, calibrated thresholds and known false positives. Distinguish untested platforms from passing ones.

**Backend integration test once wired** — use a two-page invoice with sender on page 1 and total on page 2. Verify a blurry second page blocks filing, replacing it clears the stale failure, the combined invoice passes field checks, and search cites page 2 for the total. Verify a text PDF still bypasses image checks and vision.
