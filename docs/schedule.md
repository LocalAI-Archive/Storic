# Hackathon day schedule (5 h build time)

> The exact start of the build phase is not known yet. Assumption: **12:40 start → 17:40 submission** (deadline approx. 18:00, 20 min buffer). If the start differs, shift all times; submission stays fixed at 17:40.

| Time (T = start) | Clock (assumed) | Milestone | Who |
|---|---|---|---|
| before T | 10:00–12:40 | Check-in, AMD workshop, team building. Start Lemonade, load + pin models, warm-up request | all, person 4 |
| T+0:00 | 12:40 | Scope final, problem sentence, demo script (3 steps), interface frozen, speaker decided | all |
| T+0:15 | 12:55 | First commit "Start build phase", log entry | backend |
| T+0:15–1:30 | until 14:10 | Frontend with fake responses · backend analyse + file · test documents | all |
| **T+1:30** | **14:10** | **End-to-end: upload → local model → preview → file moved** | backend + Julius |
| T+1:30–3:00 | until 15:40 | Search with sources, prompt quality, error cases, badge | all |
| T+2:00 | 14:40 | First backup video as soon as the flow works | person 4 |
| T+3:00 | 15:40 | Start README and slides in parallel | Julius, person 4 |
| **T+4:00** | **16:40** | **Feature freeze.** Bug fixes only | all |
| T+4:00–4:30 | until 17:10 | Offline test (Wi-Fi off), final backup video, export slides PDF | person 4, Julius |
| T+4:30–4:50 | until 17:30 | **Rehearsal:** 3 runs with a stopwatch, one as a plan-B drill | Julius + operator |
| **T+5:00** | **17:40** | **Submit on the platform** (repo link, README, PDF/video) | person 4 |
| | 18:00 | Deadline, nothing after that | |

## Rules
- Merge into `main` every hour (T+1, T+2, T+3, T+4).
- If end-to-end does not work at T+1:30: cut scope immediately (e.g. PDFs with text only, no photos).
- After the freeze: no new dependencies, no model changes.
