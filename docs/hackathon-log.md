# Hackathon log

## Preparation

| Date | What was prepared |
|---|---|
| 8 Dec 2026 | Clarified the text-PDF and archive search plans. Aligned the API, demo scope, offline setup, and privacy rules. Prepared loopback-only launch settings, Git ignores, and frontend dependency manifests. |
| 10 Dec 2026 | Documented backend design decision to run only `Qwen3-VL-4B-Instruct-GGUF` for performance reasons and convert PDFs with `pypdf`. |
| 11 Dec 2026, 08:14 CET | Documented the Phase 2 image quality handoff, internal page checker contract and acceptance tests in `docs/image-quality.md`. Planning only. |
| 11 Dec 2026, 08:19 CET | Documented branch ownership, pull requests, conflict handling and Windows verification in `CONTRIBUTING.md`. Linked the plan from the README, agent rules and project context. |

## Event build log

Start logging event work at the organizer's build start on Fri 11 Dec 2026. Record one timestamped row per change and note any adopted template. Use this table for the README's “built today” section. Preparation counts separately.

| Time | Person | What was built | Files |
|---|---|---|---|
| 12:25 | Julius | Document complete Figma design tokens, all 9 screens, glass shard styling, and 3D galaxy zoom animation specs | app/README.md, docs/hackathon-log.md |
| 12:55 | Julius | Phone app scaffold (`mobile/`) with Mobile Home from Figma, API client + mock, galaxy background with zoom stages, tab bar, optimistic auto-filing | mobile/, .gitignore |
| 13:15 | Julius | Phone app Search (ask, cited source card, follow-ups), Folders with glass shards and galaxy zoom stages, folder detail, Settings with live health values | mobile/ |
| 13:05 | Julius | Native Android shell with Capacitor 9.1.1 (`mobile/android`), debug APK built and launched on the Pixel emulator | mobile/android/, mobile/capacitor.config.ts, mobile/package.json |
| 13:25 | Julius | Galaxy zoom reworked to match Figma: clockwise rotation, 750 ms Smart Animate curve, folder and document shards fly out of the galaxy into their rows, rows fade in after the camera move, GPU layers only while moving | mobile/src |
| 13:45 | Julius | Phone: fade mask above tab bar and search input now works on Android (alpha gradient in px instead of luminance SVG mask); galaxy zoom and shard flights moved to compositor animations (CSS transitions, Web Animations API) for smooth playback on the phone | mobile/src |
| 13:55 | Julius | Phone: bottom padding follows the tab bar so the last card always scrolls clear of the fade; health polling pauses in the background; light system bar icons via Capacitor SystemBars | mobile/ |
