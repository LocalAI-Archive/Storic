# Quality report

> **Owner:** Almir. **Reader:** Nodir (pitch, slides, jury answers).
> Send the first numbers by **15:00** and the final numbers by the **16:30 feature freeze** (see [[schedule|schedule]]).

Rules for this report:

- Enter only real measurements from an actual run (rule 9 in `AGENTS.md`). Write `untested` instead of guessing.
- Use only the synthetic documents in `testdata/`. Never score real personal documents.
- Re-run the whole set after every prompt change you keep, and replace the numbers below. Keep earlier runs in the run history at the end.
- Timings count only from the Windows demo laptop. Mark timings from any other machine with that machine's name.

## 1. Run header

| Field | Value |
|---|---|
| Date and time (Berlin) | _…_ |
| Commit (`git rev-parse --short HEAD`) | _…_ |
| Laptop and device (GPU / CPU) | _…_ |
| Model and Lemonade version | _…_ |
| Prompt file and version | _…_ |
| Documents scored (N) | _…_ |
| Unreadable PDF fixtures (Y) | _…_ |
| Search questions (Q) | _…_ |

## 2. Headline numbers (pitch-ready)

| Measure | Result |
|---|---|
| Filed into the correct folder | _X_ / N |
| Correct date in the filename | _X_ / N |
| Correct company in the filename | _X_ / N |
| Fully correct (name and folder) | _X_ / N |
| Auto-filed (`confidence >= 0.6`) / flagged `Needs review` | _A_ / _R_ |
| **Wrong but auto-filed** (filed into a wrong folder without review) | _W_ |
| Unreadable PDFs rejected with HTTP 422 | _X_ / Y |
| Search: expected document ranked first | _X_ / Q |
| Search: expected document in the top 3 | _X_ / Q |
| Search: cited page correct | _X_ / Q |
| Analyze time, median / max (s) | _…_ / _…_ |
| Ask time, median / max (s) | _…_ / _…_ |
| First call including model load (s) | _…_ |

Targets from the [[interface|API contract]]: analyze ≤ 10 s, ask ≤ 10 s, first call ≤ 60 s.

## 3. Demo gates

These decide whether the live demo is safe. If any gate fails, tell Nodir and Robin at once so the pitch can switch to the backup video.

| Gate | Pass / fail | Notes |
|---|---|---|
| The 2–3 demo documents are filed correctly in 3 consecutive runs | _…_ | |
| The demo question returns the right document and page in 3 of 3 runs | _…_ | |
| Ask answers within 10 s on the demo laptop | _…_ | |
| No demo document is wrongly auto-filed | _…_ | |
| The flow completes with networking off ([[setup/offline-test|offline test]]) | _…_ | |

Demo documents: _…_ · Demo question: _…_

## 4. Per-document results

| File | Expected type / date / folder | Got name / folder | Confidence | Auto-filed? | Pass / fail | Note |
|---|---|---|---|---|---|---|
| | | | | | | |

## 5. Per-question results

| Question | Expected document / page | Got top 3 | Page correct? | Answer time (s) | Pass / fail |
|---|---|---|---|---|---|
| | | | | | |

## 6. Failures

One line per wrong result: what went wrong, the likely cause (prompt, PDF extraction, search, model) and whether it is fixed.

| File or question | What went wrong | Cause | Fixed? |
|---|---|---|---|
| | | | |

## 7. Lines Nodir can quote

Fill the slots from section 2. These feed [[pitch/jury-questions|jury questions]] 2 and 5 and slide 3 of the [[pitch/slides-outline|slides outline]].

- "We tested Storic on [N] synthetic documents. It filed [X] of [N] correctly, and [W] wrong ones went through without review."
- "Asked [Q] questions in plain language, it found the right document first [X] times and cited the right page [X] times."
- "On [device], analyzing a document takes about [median] seconds and an answer takes about [median] seconds."

## Run history

| Date and time | Commit | Prompt version | Fully correct | Search top 1 | Note |
|---|---|---|---|---|---|
| | | | | | |
