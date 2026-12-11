# Jury questions

> Formula: **1 sentence + 1 number/proof + bridge back to the demo**, max. 20–30 s. Whoever is not answering stays quiet. Fill in names once the team is complete.

| # | Question | Answer (template) | Who |
|---|---|---|---|
| 1 | Why local and not just ChatGPT? | "Because nobody wants to upload their bank, health or rental documents. The desktop flow keeps the files and model on this laptop, with no paid cloud inference calls. We rehearsed with networking disabled." | _…_ |
| 2 | Which model, how big, which quantisation, which hardware, how fast? | "[Model], [size] GB, Q4_K_M, via Lemonade on the [verified device], about [X] tok/s, [Y] s per document." Say honestly if it's not the NPU. | Tech lead |
| 3 | What did you build today, what existed before? | "Used: Lemonade, the model, React, Vite, FastAPI, [libraries/templates]. Built today: [analysis, filing, search, UI, badge]. [N] commits since [time]." See README. | Tech lead |
| 4 | Why AI, couldn't rules do this? | The demo model extracts facts from text PDFs and interprets questions like "the washing machine from last year". We use rules where they are safer (file names, dates, moving files in Python). | _…_ |
| 5 | How accurate is it, what happens on errors? | "Tested on [N] documents, [X] of [N] filed correctly. The review flags missing or uncertain fields, and every move needs confirmation." Take the numbers from the [[quality-report\|quality report]]. | Almir |
| 6 | Does it really run offline? Does Lemonade phone home? | Show networking disabled and the tested local flow completing. Report the telemetry setting only if verified on the installed version. | Operator shows, backend explains |
| 7 | Why not the NPU? / What does the NPU bring? | Name the actual device from the rehearsal and explain why it was chosen. Discuss other runtimes only from tested results. | Backend |
| 8 | Who pays for it, who are the competitors? | One bottom-up sentence (customers × price) + one competitor and the difference ("can do it too, but only with an upload"). | _…_ |
| 9 | Privacy, GDPR, AI Act? | "The desktop demo processes and stores files on the host. A future Android client would transfer files over the owner's authorized Tailscale connection. We have not done a legal review." | _…_ |
| 10 | How does it scale, what's next? | "It scales with the users' devices instead of server costs. Next: always-on at home in Docker, access from the phone, an open interface for your own tools." | _…_ |

## Tech lead cheat sheet
Model size (GB): ___ · tok/s: ___ · s per document: ___ · RAM needed: ___ · commits: ___
