# Demo video and pitch deck brief

The pitch opens with the demo video (≤ 70 s), then Nodir continues live (see [pitch notes](../docs/pitch/pitch-notes.md)). The video covers the problem and the use case. The live part covers who it is for, why it runs locally, and the metrics.

## Pipeline

```text
Julius + his Claude          Nodir + his Claude                    Robin
raw UI footage on the   ──►  final video (ElevenLabs voiceover)  ──►  submits repo, video and
Windows demo laptop          and pitch deck PDF                       deck on the platform
```

| Step | Who | When |
|---|---|---|
| Capture raw footage with the script below | Julius (with Claude) | 16:30–16:50 |
| Send `storic_raw.zip` to Nodir | Julius | 16:55 |
| Produce the final video and the deck PDF | Nodir (with Claude) | 16:55–17:25 |
| Send the MP4 and PDF to Robin | Nodir | 17:25 |
| Submit on the Copernicus platform | Robin | by 17:40 |

---

## Part 1 · Capture script for Julius's Claude

Julius pastes everything from "Task" to the end of Part 1 into his Claude on the Windows demo laptop.

### Task

Record raw screen footage of the Storic desktop app for a 70-second demo video. Record each shot as a separate MP4 file. Nodir edits the final video later, so record generously: **hold still for 2 seconds before and after every action and on every result.** Do not edit, cut or add audio.

### Rules

- Only synthetic documents from `testdata/`. No personal names, emails, real files or account details may be visible: desktop, taskbar, tabs and file names.
- Record **only the Storic window or the File Explorer window**, never the Claude window or a terminal.
- Wi-Fi stays on so Claude can work. **Never fake the network state on screen.** No shot may show Wi-Fi as off while it is on.
- Do not change application code. Only the local `.env`, the demo archive folder and the recording files.
- Ask Julius before changing any Windows setting.

### Setup

1. Check out the commit tagged `demo-ready`, or the latest `main` Julius names, and note its short hash.
2. In the local `.env`, point `ARCHIVE_DIR` to a new empty folder, e.g. `C:\storic-demo-archive`. Never reuse an archive with other files in it.
3. Start Lemonade with `Qwen3-VL-4B-Instruct-GGUF` on the GPU, then start the app as described in the README (`.\start.ps1 -Offline`, then the Electron window). Run one warm-up question so the model is loaded before recording.
4. Pre-file 4–6 other synthetic PDFs from `testdata/pdfs/` so the folders are not empty. Keep the demo PDF unfiled.
5. Copy the demo invoice to a folder called `Downloads-demo`, renamed `document_0042.pdf`. Add 5–6 other badly named synthetic PDFs (`scan_final_final.pdf`, `download (3).pdf`, `IMG_2231.pdf`).
6. Maximize the Storic window at 1920×1080 with the largest readable font size. Turn on Do Not Disturb (ask Julius first). Hide desktop icons.
7. **Recording tool.** If `ffmpeg` is installed, record one window per shot:
   `ffmpeg -f gdigrab -framerate 30 -i title="<window title>" -c:v libx264 -preset veryfast -pix_fmt yuv420p C:\storic-raw\<file>.mp4`
   Otherwise use Windows Game Bar (Win+Alt+R starts and stops recording of the focused window) and rename the files afterward.

Use the exact demo question Almir chose. If there is none, use: "I bought a washing machine about a year ago and it broke. Find the invoice."

### Shots

| File | Window | Action | Length |
|---|---|---|---|
| `02_messy-folder.mp4` | File Explorer, `Downloads-demo` | Hold on the messy file list. Slowly hover over `document_0042.pdf`. | 8 s |
| `03_local-proof.mp4` | Storic | Hold on the model/device badge so model name, GPU and "local" are readable. | 5 s |
| `04_drop.mp4` | Explorer + Storic side by side | Drag `document_0042.pdf` from Explorer into the Storic drop zone. | 8 s |
| `05_auto-filed.mp4` | Storic | Keep recording until the `Auto-filed` card appears with new filename, folder `Invoices` and reason. Hold 4 s. | 15 s |
| `06_folder.mp4` | Storic | Open the Invoices folder view so the new file is visible. Hold 3 s. | 8 s |
| `07_question.mp4` | Storic | Click the Ask box and type the demo question at human speed (about 5 characters per second). Press Enter. | 15 s |
| `08_answer.mp4` | Storic | Keep recording until the answer and highlighted passage appear. Hold 3 s, then open the cited page. Hold 3 s. | 20 s |
| `full_take.mp4` | Storic | Backup: the whole flow from drop to cited page in one uninterrupted take, after resetting with a second copy of the demo PDF. | 60–90 s |

Shots 01 (hook text) and 09 (end frame) are created in the edit, not recorded.

### Extra material

- `task-manager-gpu.mp4`: Task Manager → Performance → GPU while one answer is generated (10 s). Plus `task-manager-gpu.png`.
- `auto-filed.png`, `folder.png`, `answer.png`: full-window screenshots for the slides.

### Handoff

Create `C:\storic-raw\notes.txt` with:

- the commit hash and the model name and device shown in the app
- per file: duration, the best take if there are several, and anything that went wrong
- the time from drop to `Auto-filed` and from Enter to answer, as seen on screen (round to whole seconds, say "not measured" if unsure)

Zip `C:\storic-raw` as `storic_raw.zip` and tell Julius it is ready to send to Nodir by USB stick, AirDrop or a shared drive. **Do not commit video files to Git.**

---

## Part 2 · Final video and deck (Nodir's Claude)

### Inputs

- `storic_raw.zip` from Julius
- Numbers from the [quality report](../docs/quality-report.md) (Almir)
- Model, device and speed from `notes.txt` and Robin

### Final video

| # | Length | Footage | Voiceover |
|---|---|---|---|
| 01 | 6 s | Black frame with text "My washing machine broke. Where's the invoice?" | "My washing machine broke. The warranty should cover it. But where is the invoice?" |
| 02 | 6 s | `02_messy-folder` | "Somewhere in here, between files called document zero zero four two and scan final final." |
| 03 | 4 s | `03_local-proof` | "Storic runs entirely on this laptop, with a local AI model." |
| 04 | 6 s | `04_drop` | "I drop the PDF into Storic." |
| 05 | 12 s | `05_auto-filed` | "It reads the invoice, names it with date, shop and product, and files it into Invoices. If it's unsure, it asks me to review instead." |
| 06 | 5 s | `06_folder` | "Every document lands in one tidy folder." |
| 07 | 11 s | `07_question` | "A year later, I just ask: I bought a washing machine about a year ago. Find the invoice." |
| 08 | 14 s | `08_answer` | "Storic finds it, quotes the passage, and opens the exact page." |
| 09 | 6 s | End frame: logo and tagline | "Storic. Filed and found." |

1. Change shot 07's line to match the question actually typed in the footage.
2. In ElevenLabs, use one calm English voice and generate one audio clip per shot.
3. Trim each clip to its voiceover length with 0.5 s of air at both ends. Speed up waiting time if needed, and add a small "sped up" note.
4. Burn in captions with the voiceover text in case the stage audio is poor.
5. Export 1920×1080 MP4, H.264 video, AAC audio, **≤ 70 s**.

### Pitch deck (PDF, 16:9, 5 slides)

Follow the [slides outline](../docs/pitch/slides-outline.md), without a business slide:

1. **Problem and who:** important papers scattered, and people won't upload them to a cloud AI.
2. **Product:** `auto-filed.png` with the new name and folder.
3. **Use case:** `answer.png`, question to cited page.
4. **Metrics and local proof:** accuracy and speed from the quality report, model and device, `task-manager-gpu.png`.
5. **Built today, next step, team:** what was built today, the on-premise next step, Robin, Julius, Almir and Nodir, repo QR code.

Use only numbers that were actually measured. Send the MP4 and PDF to Robin by 17:25.
