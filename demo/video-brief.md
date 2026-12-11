# Demo video and pitch deck brief

The pitch opens with the demo video (≤ 70 s), then Nodir continues live (see [pitch notes](../docs/pitch/pitch-notes.md)). The video covers the problem and the use case. The live part covers who it is for, why it runs locally, and the metrics.

## Pipeline

```text
Julius's Claude Code             Nodir's Claude                        Robin
runs Part 1 on the demo     ──►  final video (ElevenLabs voiceover) ──►  submits repo, video and
laptop: setup, dry run,          and pitch deck PDF (Part 2)             deck on the platform
recording, storic_raw.zip
```

| Step | Who | When |
|---|---|---|
| Run Part 1 of this file in Claude Code on the demo laptop | Julius starts it, Claude does the work | from 16:30 (about 25 min) |
| Send `storic_raw.zip` to Nodir | Julius | by 16:55 |
| Produce the final video and the deck PDF (Part 2) | Nodir's Claude | 16:55–17:25 |
| Send the MP4 and PDF to Robin | Nodir | 17:25 |
| Submit on the Copernicus platform | Robin | by 17:40 |

**How Julius starts it:** open Claude Code in the repository root on the demo laptop and type:

```text
Read demo/video-brief.md and carry out Part 1. My test documents are in <folder, or "use testdata">.
```

---

## Part 1 · Capture runbook for Claude Code (demo laptop)

You are Claude Code on Julius's Windows demo laptop, in the Storic repository. Your job: prepare the app, find a demo flow that works, and record raw screen footage of the user journey and the rest of the app. Nodir edits the footage into a 70-second video. Work through the phases in order. **Record only what you verified in the dry run.**

### Rules

- Use only the synthetic test documents Julius names. If he names none, use `testdata/pdfs/` and the questions in `testdata/expected.json`. Never open or show real personal files.
- Record **only the Storic window or a File Explorer window** (capture by window title). Never record Claude, a terminal, a browser tab with accounts, or the desktop.
- Wi-Fi stays on because you need it. **Never fake the network state** or any result on screen. Do not edit the database, archive or app to make a result look better.
- Do not change application code. You may change only the local `.env`, the demo archive folder, `C:\storic-raw\` and `C:\storic-demo\`.
- Ask Julius before changing a Windows setting (Do Not Disturb, display scaling, firewall), and before granting yourself computer-use access to an app.
- If the core flow fails in the dry run (no auto-filing, or no question returns the right document), **stop and tell Julius**. Do not record a broken flow.

### Phase 1 · Learn the app (read only, 3 min)

Read `README.md` (Windows setup and start), `app/README.md` (screens), `docs/interface.md` (endpoints), `testdata/expected.json` (documents, expected folders, questions with expected file, page and `answer_contains`). Note the window title of the Storic Electron window.

### Phase 2 · Set up a clean demo archive (5 min)

1. Note the current commit (`git rev-parse --short HEAD`). Use the commit Julius names (tag `demo-ready` if it exists).
2. In the local `.env`, set `ARCHIVE_DIR=C:\storic-demo\archive` (new, empty). Keep `VITE_USE_MOCK=false`.
3. Start Lemonade with `Qwen3-VL-4B-Instruct-GGUF` on the GPU, then start the app as the README describes (`.\start.ps1 -Offline` and the Electron window). Check `GET http://127.0.0.1:8000/api/health`: Lemonade reachable, model and device as expected.
4. **Pick the hero document:** the washing machine invoice `testdata/pdfs/NB451.pdf` (expected folder `Invoices`, answer on page 2). If Julius's documents contain a better washing machine or appliance invoice, use that one. Copy it to `C:\storic-demo\Downloads-demo\document_0042.pdf`.
5. Copy 5 other synthetic PDFs into `Downloads-demo` with messy names: `scan_final_final.pdf`, `download (3).pdf`, `IMG_2231.pdf`, `Rechnung_neu.pdf`, `doc1.pdf`.
6. **Seed the archive** so it doesn't look empty: upload 8–10 other test documents through the app (not by copying files), covering at least Invoices, Contracts, Insurance, Bank, Taxes and Medical. Leave the hero document unfiled.

### Phase 3 · Dry run, no recording (7 min)

1. Upload the hero document. Check it is auto-filed into `Invoices` with a readable `YYYY_MM_DD_Company_Slug` filename. Write down the filename, the folder, the confidence and how long it took. Then delete it from the archive the way the app allows (or reset `C:\storic-demo\archive` and re-seed) so the recording starts fresh.
2. Test the hero question candidates in order, and keep the first one that returns the hero document, the expected page, and an answer containing the expected value:
   1. `I bought a washing machine about a year ago and it broke. Find the invoice.`
   2. `Where is the invoice for my washing machine?`
   3. The matching question in `testdata/expected.json` (`What did the WQ7742 washing machine cost about a year ago?`).
3. Test 2 more questions from `testdata/expected.json` against seeded documents, including one in German. Keep only the ones that pass, for the app tour.
4. Write every result (question, pass or fail, document, page, time to answer) into `C:\storic-raw\notes.txt`.

### Phase 4 · Recording setup (2 min)

- Window 1920×1080, Storic maximized, largest readable font. Ask Julius to turn on Do Not Disturb.
- Record each shot as its own file with ffmpeg if installed:
  `ffmpeg -f gdigrab -framerate 30 -i title="<window title>" -c:v libx264 -preset veryfast -pix_fmt yuv420p C:\storic-raw\<file>.mp4`
  Otherwise ask Julius to toggle Windows Game Bar recording (Win+Alt+R) on the focused window for each shot.
- **Hold still for 2 seconds** before and after every action and on every result. Type at human speed (about 5 characters per second). Do not cut or speed up anything. Nodir does that in the edit.

### Phase 5 · Record the user journey

| File | Window | Action | Length |
|---|---|---|---|
| `02_messy-folder.mp4` | Explorer, `Downloads-demo` | Hold on the messy file list, then hover over `document_0042.pdf`. | 8 s |
| `03_local-proof.mp4` | Storic Home | Hold on the local AI status (model, device, "local"). | 5 s |
| `04_drop.mp4` | Explorer + Storic side by side | Drag `document_0042.pdf` into the drop zone. | 8 s |
| `05_auto-filed.mp4` | Storic Home | Keep recording until the `Auto-filed` card shows filename, folder, reason and confidence. Hold 4 s. | 15 s |
| `06_folder.mp4` | Storic Folders | Open Folders, let the transition play, open Invoices, select the new file so the inspector shows it. Hold 3 s. | 12 s |
| `07_question.mp4` | Storic Search | Type the hero question from the dry run and press Enter. | 15 s |
| `08_answer.mp4` | Storic Search | Keep recording until the answer and the source card with passage and page appear. Hold 3 s, open the cited page, hold 3 s. | 20 s |
| `full_take.mp4` | Storic | Backup: the whole flow from drop to cited page in one take, after resetting the hero document. | 60–90 s |

### Phase 6 · Record the rest of the app (b-roll for the final video)

| File | What to show | Length |
|---|---|---|
| `10_home-overview.mp4` | Home at rest: headline, sidebar folders with counts, Recently filed, local AI status. Slow hover over the sidebar. | 8 s |
| `11_folders-galaxy.mp4` | The Folders view and its zoom transition into a folder and back. | 10 s |
| `12_folder-detail.mp4` | A folder list with several documents, select one, inspector shows sender, date, amount, confidence. | 10 s |
| `13_open-pdf.mp4` | Open PDF from the inspector, the document renders, close it. | 8 s |
| `14_edit.mp4` | Open Edit on an auto-filed document to show name and folder can be corrected, then cancel without saving. | 8 s |
| `15_german-question.mp4` | One passing German question from the dry run, through to its answer and source. | 15 s |
| `16_follow-up.mp4` | A follow-up question in the same chat, only if it passed in the dry run. | 12 s |
| `17_settings.mp4` | Settings, slow scroll. Do not click controls that are placeholders. | 8 s |

Skip any shot whose feature is missing or broken, and note it in `notes.txt`.

### Phase 7 · Extra material

- `task-manager-gpu.mp4` and `task-manager-gpu.png`: Task Manager → Performance → GPU while one answer is generated (ask Julius before recording Task Manager).
- PNG screenshots of the Storic window: `auto-filed.png`, `folder.png`, `answer.png`, `home.png`.

### Phase 8 · Handoff

Complete `C:\storic-raw\notes.txt`:

- commit hash, model name and device shown in the app
- the hero question used and the expected and actual answer
- the dry-run results table from Phase 3
- per file: duration, best take, anything skipped or wrong
- time from drop to `Auto-filed` and from Enter to answer, as measured (write "not measured" when unsure)

Zip `C:\storic-raw` into `C:\storic-raw.zip` (`storic_raw.zip`). Tell Julius it is ready to send to Nodir by USB stick, AirDrop or a shared drive. **Do not commit video files or the demo archive to Git.** Finally, restore the original `ARCHIVE_DIR` in `.env` if Julius asks.

---

## Part 2 · Final video and deck (Nodir's Claude)

### Inputs

- `storic_raw.zip` and its `notes.txt`
- Numbers from the [quality report](../docs/quality-report.md) (Almir)
- Model, device and speed from `notes.txt` and Robin

### Final video (≤ 70 s)

| # | Length | Footage | Voiceover |
|---|---|---|---|
| 01 | 6 s | Black frame with text "My washing machine broke. Where's the invoice?" | "My washing machine broke. The warranty should cover it. But where is the invoice?" |
| 02 | 6 s | `02_messy-folder` | "Somewhere in here, between files called document zero zero four two and scan final final." |
| 03 | 4 s | `03_local-proof` | "Storic runs entirely on this laptop, with a local AI model." |
| 04 | 6 s | `04_drop` | "I drop the PDF into Storic." |
| 05 | 12 s | `05_auto-filed` | "It reads the invoice, names it with date, shop and product, and files it into Invoices. If it's unsure, it asks me to review instead." |
| 06 | 5 s | `06_folder` or `11_folders-galaxy` | "Every document lands in one tidy folder." |
| 07 | 11 s | `07_question` | "Later, I just ask: [hero question from notes.txt]." |
| 08 | 14 s | `08_answer` | "Storic finds it, quotes the passage, and opens the exact page." |
| 09 | 6 s | End frame: logo and tagline, `10_home-overview` behind it | "Storic. Filed and found." |

1. Replace shot 07's line with the hero question actually typed in the footage.
2. Use b-roll (`10`–`17`) only to replace a weak shot or to fill time. `15_german-question` can replace part of 08 with "in English or German".
3. In ElevenLabs, use one calm English voice and generate one audio clip per shot.
4. Trim each clip to its voiceover length with 0.5 s of air at both ends. If waiting time is sped up, add a small "sped up" note.
5. Burn in captions with the voiceover text in case the stage audio is poor.
6. Export 1920×1080 MP4, H.264 video, AAC audio, **≤ 70 s**.

### Pitch deck (PDF, 16:9, 5 slides)

Follow the [slides outline](../docs/pitch/slides-outline.md), without a business slide:

1. **Problem and who:** important papers scattered, and people won't upload them to a cloud AI.
2. **Product:** `auto-filed.png` with the new name and folder.
3. **Use case:** `answer.png`, question to cited page.
4. **Metrics and local proof:** accuracy and speed from the quality report, model and device, `task-manager-gpu.png`.
5. **Built today, next step, team:** what was built today, the on-premise next step, Robin, Julius, Almir and Nodir, repo QR code.

Use only numbers that were actually measured. Send the MP4 and PDF to Robin by 17:25.
