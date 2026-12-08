# What actually worked

> This table takes priority over assumptions (rule 9 in `AGENTS.md`). Only enter real measurements.

| Laptop / OS | Commit or starter lockfile | Check performed | Model / actual backend and device | Start / analyze / ask timing | Date | Result |
|---|---|---|---|---|---|---|
| Linux / PowerShell 7.5.4 | 8 Dec preparation | Launcher with simulated Python, npm, and health calls | — | — | 8 Dec 2026 | Verified offline options, loopback arguments, configuration rejection, and npm failure handling. |
| Linux x64 / Node.js 22.23.3 | Committed frontend lockfile | Clean npm offline install and build of a temporary React + TypeScript starter | — | — | 8 Dec 2026 | Build passed. Windows cache and Vite startup remain to be tested on the demo laptop. |
| Linux host / Windows x64 wheel target | Pinned Python requirements | Resolve Windows CPython 3.12 wheels and evaluate Windows dependency markers | — | — | 8 Dec 2026 | Found wheels satisfying 54 applicable requirements. Windows installation remains to be tested on the demo laptop. |
