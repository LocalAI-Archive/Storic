# Jury questions

> Formula: **1 sentence + 1 number/proof + bridge back to the demo**, max. 20–30 s. Whoever is not answering stays quiet. Fill in names once the team is complete.

| # | Question | Answer (template) | Who |
|---|---|---|---|
| 1 | Why local and not just ChatGPT? | "Because nobody wants to upload their bank, health or rental documents. Not a single byte leaves the laptop, it costs nothing per request and it works offline. You saw that when we turned the Wi-Fi off." | _…_ |
| 2 | Which model, how big, which quantisation, which hardware, how fast? | "[Model], [size] GB, Q4_K_M, via Lemonade on the [iGPU/NPU], about [X] tok/s, [Y] s per document." Say honestly if it's not the NPU. | Tech lead |
| 3 | What did you build today, what existed before? | "Used: Lemonade, the model, React, Vite, FastAPI, [libraries/templates]. Built today: [analysis, filing, search, UI, badge]. [N] commits since [time]." See README. | Tech lead |
| 4 | Why AI, couldn't rules do this? | Rules can't read an arbitrary invoice photo or understand "the washing machine from last year". We use rules where they are safer (file names, dates, moving files in Python). | _…_ |
| 5 | How accurate is it, what happens on errors? | "Tested on [N] documents, [X] of [N] filed correctly. When unsure, the app asks instead of guessing, and nothing moves without confirmation." | _…_ |
| 6 | Does it really run offline? Does Lemonade phone home? | Show: Wi-Fi off, `/api/v1/health` with `telemetry: false`, no cloud providers configured. | Operator shows, backend explains |
| 7 | Why not the NPU? / What does the NPU bring? | "[Model]-GGUF runs on the iGPU; there is an FLM variant for the NPU. The NPU mainly brings efficiency and keeps the iGPU free." | Backend |
| 8 | Who pays for it, who are the competitors? | One bottom-up sentence (customers × price) + one competitor and the difference ("can do it too, but only with an upload"). | _…_ |
| 9 | Privacy, GDPR, AI Act? | "The documents never leave the device, so there is no data processing by a cloud provider. We have not done a legal review." | _…_ |
| 10 | How does it scale, what's next? | "It scales with the users' devices instead of server costs. Next: always-on at home in Docker, access from the phone, an open interface for your own tools." | _…_ |

## Tech lead cheat sheet
Model size (GB): ___ · tok/s: ___ · s per document: ___ · RAM needed: ___ · commits: ___
