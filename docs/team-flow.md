# Team flow: who owns what, where the quality gates sit

One page for the build day. Details live in the [[interface|API contract]], [backend README](../backend/README.md), [app README](../app/README.md), [[schedule|schedule]] and [[quality-report|quality report]].

## A. Runtime pipeline with owners and gates

```text
 USER (desktop app)                          JULIUS · app/  (UX + UI)
   │ drop PDF                                Home, drop zone, Auto-filed card, Edit,
   ▼                                         Recently filed, folders, Ask box, cited page, model badge
 POST /api/documents/analyze ─────────────── ROBIN · backend/
   │
   ├─ [G1 INPUT GATE] pypdf text per page                      code: Robin · test PDFs: Almir
   │     no text → HTTP 422
   │     some pages empty → warning, keep page numbers
   ▼
   Lemonade · Qwen3-VL-4B (local)  ◄── backend/prompts/         prompts: Almir · call code: Robin
   ▼
   ├─ [G2 OUTPUT GATE] after the model                         code: Robin · rules + tuning: Almir
   │     valid JSON · one of the 7 fixed folders, else Other
   │     filename YYYY_MM_DD_Company_Slug
   │     missing fields / totals → green or yellow
   │     confidence ≥ 0.6 → Auto-filed, else Needs review
   ▼
 POST /api/documents/file → archive/<Folder>/ + SQLite FTS5    Robin
   ▼
 POST /api/ask → keywords (model) → FTS5 search → answer (model)   Robin · prompts: Almir
   │
   └─ [G3 ANSWER GATE] answer only from retrieved pages,       code: Robin · prompt + tests: Almir
         cite the page, empty sources when unsupported
```

**Where Almir's gates go:** mostly after the model (G2, G3). The input gate (G1) is fixed code in the backend because the demo accepts text PDFs only. Almir supplies the broken and partial PDFs that test it. Almir's leverage is the prompts and the rules that decide auto-file versus review (G2) and grounded answers (G3). The [[image-quality|photo check]] would sit at G1 but is post-demo.

**Who changes what:** Robin owns gate code in `backend/`. Almir owns `backend/prompts/` and `testdata/` and proposes threshold or rule changes to Robin. Julius shows each gate's outcome in the UI (422 error, warning, `Needs review`, cited page).

## B. Team gates (process, outside the app)

| Gate | What | Owner | When |
|---|---|---|---|
| G0 Test set | 15–20 synthetic PDFs, expected type/date/folder, 10 questions with the expected document in `testdata/` | Almir | before 13:30 |
| G4 Scoring run | Run the test set through the API and fill in the [[quality-report\|quality report]], including demo gates | Almir | 15:00 first, 16:30 final |
| G5 Merge | Review each PR and keep `main` runnable | Robin | hourly |
| G6 Release | Pull `main` on the Windows laptop, run the [[setup/offline-test\|offline test]], tag `demo-ready` | Julius | 16:30–17:10 |

## C. What Nodir needs for the pitch deck and demo video

| From | What | For | By |
|---|---|---|---|
| Almir | Quality report numbers (accuracy, wrong auto-files, search hits, timings) and demo gates pass/fail | Slides 3 and 5, jury questions 2 and 5, go/no-go for the live demo | 15:00 / 16:30 |
| Almir | Final 2–3 demo PDFs and the demo question | Demo script and video | 15:00 |
| Julius | `demo-ready` commit on his laptop and 20 minutes of laptop time | Record the backup demo video offline | 16:30–17:10 |
| Julius | UI screenshots and a Task Manager screenshot under load | Slides 2 and 3 | 16:30 |
| Robin | Model, size and device from `/api/health`; built-today list and commit count from the [[hackathon-log\|hackathon log]] | Slides 3 and 4, README, jury questions 2 and 3 | 16:30 |
| Everyone | Tell Nodir at once when a feature is cut | Remove it from the pitch | as it happens |

Nodir gives back: timekeeping against the [[schedule|schedule]], the pitch script, the final demo video and the slides PDF, handed to Robin by 17:25. Robin submits on the Copernicus platform by 17:40.
