# Pitch notes (2 minutes)

> The pitch opens with the demo video, then Nodir continues live with what the video does not say. Topics: problem, product, use case, metrics. No business case. Fill in the `[…]` placeholders from the [[quality-report|quality report]] and `/api/health`. Rehearse with a stopwatch.

| Time | Block | Who | Screen |
|---|---|---|---|
| 0:00–1:10 | Demo video: problem hook, then the use case | Video | Text hook "My washing machine broke. Where's the invoice?" → messy `document_0042.pdf` → Wi-Fi off → drop → `Auto-filed` card with new name and folder → folder view → plain-language question → answer with passage → cited page opens → product name |
| 1:10–1:35 | Who and why local | Nodir | Slide: who and why |
| 1:35–1:55 | Metrics | Nodir | Slide: metrics and local proof |
| 1:55–2:00 | Close | Nodir | Slide: name, team, repo QR code |

Keep the video at 70 seconds or less. Each extra second comes out of the metrics block.

## Live script (1:10–2:00, about 125 words)

Bold words carry the stress. A slash marks a short pause.

> **[Slide: who and why]**
> What you just saw ran **entirely on this laptop**. / **No document left it.**
>
> Storic is for people with paperwork they would **never upload**: households and freelancers with invoices, contracts, bank and health letters. Today they choose between a **messy Downloads folder** / and handing their documents to a **cloud AI**. With Storic, they don't have to choose.
>
> **[Slide: metrics]**
> We tested it on **[N] documents**. It filed **[X]** of them correctly, and only **[W]** wrong ones slipped through without a review flag. Asked in plain language, it found the right document **[X] out of [Q]** times, with the right page. Each answer takes about **[s] seconds**, running **[model]** through AMD Lemonade on a **[device]**.
>
> **[Slide: name, team, QR]**
> Storic. Your paperwork, **filed and found**, / without leaving your computer. We're Robin, Julius, Almir and Nodir. Thank you.

- If a number is weak or missing at 17:00, drop its sentence. Never round a number up.
- Keep the wrong-but-auto-filed count. It answers the accuracy question before the jury asks it.
- If over time, cut "with the right page" first, then the team names (they are on the QR slide).

## Next step (Q&A or slide 5 only, not in the 50 seconds)

> "Next, the same app runs on a small always-on box at home, and your phone reaches it over a private connection. Your archive never leaves your house."

| Stage | Where it runs | Status |
|---|---|---|
| Desktop app | One laptop: app, local model via Lemonade, archive on its disk | Demo today |
| Home server | Always-on mini PC at home (ideally AMD Ryzen AI) running the backend in Docker; the laptop app talks to it | Post-demo |
| Phone access | Phone reaches the home server over Tailscale, also on mobile data | Post-demo |
| Small office | One box on the office network, shared archive | Idea only; needs user accounts |

If asked about Tailscale: its coordination server sees which devices connect, but files travel encrypted directly between the owner's devices. Headscale is the self-hosted alternative.

## Rules
- The video starts at 0:00. No intro before it, no apologies, falling intonation at the end.
- Report only the device and timings measured on the demo laptop.
- Don't say: "GDPR compliant", "legally safe", "100% local" (unless proven), "understands everything".
- **Plan B:** if the video does not play, show the product and metrics slides with screenshots and narrate the use case in one sentence, then continue with the live script.

## Roles on stage
Speaker and timekeeper: Nodir · Video and slides operator: _…_ · Tech lead (Q&A): Robin · Accuracy questions: Almir

## Rehearsal log
| Run | Duration | What to cut |
|---|---|---|
| 1 | | |
