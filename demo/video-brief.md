# Demo video brief

The pitch opens with this video (≤ 70 s), then Nodir continues live (see [pitch notes](../docs/pitch/pitch-notes.md)). The video covers the problem and the use case. The live part covers who it is for, why it runs locally, and the metrics.

## Pipeline

```text
Julius (+ his Claude)          Nodir (+ his Claude)
capture raw clips on the  ──►  voiceover with ElevenLabs, one clip per shot
Windows demo laptop            edit with ffmpeg: trim, sync, captions
                               export final MP4 ≤ 70 s
```

| Step | Who | When |
|---|---|---|
| Lock this shot list and voiceover script | Nodir | 15:30 |
| Generate the voiceover (it doesn't need the footage) | Nodir | 15:30–16:30 |
| Capture the raw clips from the `demo-ready` commit | Julius | 16:30–16:50 |
| Hand over the clips | Julius | 16:55 |
| Edit and export the final video | Nodir | 16:55–17:20 |

## Important: the offline shots must be real

Claude needs internet, and the video shows Wi-Fi off. So Julius's Claude can prepare the take: reset the demo archive, stage the demo PDFs, set up the recorder and rehearse the clicks. **Julius records the take himself with Wi-Fi off.** It is about one minute of clicking. Never fake the Wi-Fi-off shot.

## Capture spec (Julius)

- 1920×1080, 30 fps, MP4 (H.264). No audio needed. Windows Game Bar (Win+Alt+R) or OBS, whichever was tested offline.
- Fresh demo archive with only synthetic documents. No personal names, emails or real files visible anywhere: desktop, taskbar, file names, browser tabs.
- Turn on Do Not Disturb so no notifications pop up. Use a clean desktop wallpaper, the app window maximized, and the largest readable font size.
- Move the mouse slowly. **Hold still for 2 seconds** before and after every click and on every result. Nodir cuts in the edit.
- Record each shot as its own file, or one continuous take plus a list of timestamps per shot.
- Also capture Task Manager → Performance → GPU during one answer (10 s clip plus a PNG screenshot for the slides).
- Also take 3 PNG screenshots for the slides: the Auto-filed card, the folder view and the answer with the cited page.

### Handoff

Name the files `01_hook.mp4`, `02_messy-folder.mp4` and so on, matching the shot numbers below. Add `notes.txt` with the best take per shot and anything that went wrong. Zip them as `storic_raw.zip` and send by USB stick, AirDrop or a shared drive. **Do not commit video files to Git.**

## Shot list and voiceover

Target lengths add up to about 70 s. The voiceover is about 130 words at a calm pace.

| # | Length | Screen (Julius captures) | Voiceover (Nodir generates) |
|---|---|---|---|
| 01 | 6 s | Black frame. Nodir adds the text in the edit: "My washing machine broke. Where's the invoice?" | "My washing machine broke. The warranty should cover it. But where is the invoice?" |
| 02 | 6 s | Messy Downloads folder with `document_0042.pdf` and other badly named PDFs | "Somewhere in here, between files called document zero zero four two and scan final final." |
| 03 | 4 s | Taskbar: Wi-Fi turned off | "Storic runs on this laptop. The Wi-Fi is off." |
| 04 | 6 s | Drag `document_0042.pdf` into the app | "I drop the PDF into Storic." |
| 05 | 12 s | Green `Auto-filed` card: new filename, folder `Invoices`, reason | "A local AI model reads it, names it with date, shop and product, and files it into Invoices. If it's unsure, it asks me to review instead." |
| 06 | 5 s | Folder view with the new file in Invoices | "Every document lands in one tidy folder." |
| 07 | 11 s | Type the demo question slowly into the Ask box (use Amir's exact question) | "A year later, I just ask: I bought a washing machine about a year ago. Find the invoice." |
| 08 | 14 s | Answer with the highlighted passage, then click to open the cited page | "Storic finds it, quotes the passage, and opens the exact page." |
| 09 | 6 s | End frame. Nodir adds the logo and tagline in the edit | "Storic. Filed and found." |

Change shot 07's line to match Amir's final demo question.

## Edit (Nodir)

1. In ElevenLabs, pick one calm English voice and generate **one audio clip per shot** from the table, so each shot can be timed separately.
2. Trim each video clip to its voiceover length, leaving 0.5 s of air at both ends.
3. Burn in captions with the voiceover text, in case the stage audio is poor.
4. Add the hook text (01) and the end frame (09).
5. Export 1920×1080 MP4, H.264 video, AAC audio, **≤ 70 s**. Play it once on the stage laptop or projector before the pitch.
6. List ElevenLabs as the voiceover tool in the README credits. It is not part of the app.
