# Test data: invoice extraction

Two sets of invoice documents with answer keys, used to measure how well the local model extracts invoices and
decides which ones to let through. Results go into [`testcase.md`](testcase.md).

All documents in both sets are **synthetic**: every company, person, tax ID and bank account is invented.

| Folder | Files | What it is |
|---|---:|---|
| [`real-life-testcases/`](real-life-testcases/) | 181 | Third-party benchmark with realistic layouts and capture damage, sorted by quality in `by-quality/` |
| [`ai-generated-testcases/`](ai-generated-testcases/) | 175 | Our own set: 21 invoices in 9 languages and many formats (PDF, scans, photos, XML e-invoices, Office, email), plus 18 validation traps |
| [`testcase.md`](testcase.md) | | Results table. Expected columns are pre-filled; Model columns are filled after a test run |

The other files in this folder (`expected.json`, `pdfs/`, `xml/`, `pdf_xml/`) are the app's own fixtures, used by
`tests/test_raw_inputs.py`. They are not part of these two test sets or of `testcase.md`.

## Running a test

See the steps at the top of [`testcase.md`](testcase.md). In short: write `success` or `failure` per file into
`model_result` in the two per-file sheets, mark `match`, and count per folder.

| Per-file sheet | Expected answer from |
|---|---|
| `real-life-testcases/expected_vs_model.csv` | the benchmark's `should_flag` field (7 of 181 files should be flagged) |
| `ai-generated-testcases/expected_results.csv` | our `expected_decision` (39 of 175 files should be stopped) |

The two sets disagree on bad photos. The benchmark expects every photo to be read, even severe blur. Our set
expects unreadable or cut-off photos to be stopped, with a retake requested.

## real-life-testcases: source and license

[invoice-extraction-benchmark](https://github.com/DrewKraken/invoice-extraction-benchmark), corpus v1, made by
InvoiceParser Pro. Documents and answer keys: **CC BY 4.0** (`real-life-testcases/DATA_LICENSE`). The upstream code is MIT
(`real-life-testcases/LICENSE`); none of it is included. Cite with `real-life-testcases/CITATION.cff`.

This copy contains only the test data. The upstream `README.md` in that folder describes the full upstream
repository, including the scorer and generator, which are **not** included here.

| Folder / file | Contents |
|---|---|
| `by-quality/` | The 181 documents, sorted by capture quality; `index.csv` lists each file with its answer key. `5-blurry-only/` repeats 6 photos from `3-phone-photo/` |
| `corpus/v1/answers/` | One answer key per document (JSON, `expected` block) |
| `expected_vs_model.csv` | Our per-file sheet: expected vs model decision |

## ai-generated-testcases

See [`ai-generated-testcases/README.md`](ai-generated-testcases/README.md) for the folders, invoices, edge cases
and answer-key format. `ground_truth/` holds the answer keys and is not a test input.
