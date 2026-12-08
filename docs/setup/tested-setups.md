# What actually worked

> This table takes priority over assumptions (rule 9 in `AGENTS.md`). Only enter real measurements.

| Laptop / OS | Commit or starter lockfile | Check performed | Model / actual backend and device | Start / analyze / ask timing | Date | Result |
|---|---|---|---|---|---|---|
| Linux / PowerShell 7.5.4 | 8 Dec preparation | Launcher with simulated Python, npm, and health calls | â€” | â€” | 8 Dec 2026 | Verified offline options, loopback arguments, configuration rejection, and npm failure handling. |
| Linux x64 / Node.js 22.23.3 | Committed frontend lockfile | Clean npm offline install and build of a temporary React + TypeScript starter | â€” | â€” | 8 Dec 2026 | Build passed. Windows cache and Vite startup remain to be tested on the demo laptop. |
| Linux host / Windows x64 wheel target | Pinned Python requirements | Resolve Windows CPython 3.12 wheels and evaluate Windows dependency markers | â€” | â€” | 8 Dec 2026 | Found wheels satisfying 54 applicable requirements. Windows installation remains to be tested on the demo laptop. |
| Windows 11 / RTX 5070 Laptop 8 GB | Pinned Python requirements | Fresh Python 3.12.10 venv, `pip check`, wheelhouse download, SQLite FTS5 table | — | — | 8 Dec 2026 | Passed. FTS5 available (SQLite 3.49.1). Offline install from the wheelhouse not yet tested. |
| Windows 11 / RTX 5070 Laptop 8 GB / Node.js 24.21.0 | Lockfile with Tailwind CSS 4.3.5 and Framer Motion 15.0.2 | `npm.cmd ci --offline` and build of a scratch page using Tailwind and Framer Motion | — | — | 8 Dec 2026 | Build passed. |
| Windows 11 / RTX 5070 Laptop 8 GB | Lemonade 2026.50.5 | One JSON text request and one invoice photo request while online | `Qwen3-VL-4B-Instruct-GGUF` (Q4_K_M), llamacpp CUDA b12973 sm_120, GPU, ctx 10005 | First text call incl. model load 7.8 s, image extraction 3.5 s | 8 Dec 2026 | Correct JSON for both. About 5.3 GB VRAM used by the model. Offline restart not yet tested. |
| Windows 11 / RTX 5070 Laptop 8 GB | Lemonade 2026.50.5, wheelhouse, frontend lockfile | Wi-Fi off: restart Lemonade, text + photo request, fresh venv from wheelhouse with `pip check`, `npm.cmd ci --offline` and build | `Qwen3-VL-4B-Instruct-GGUF` (Q4_K_M), llamacpp CUDA, GPU, ctx 6015 after restart | Text incl. model load 4.5 s, image 1.2 s, whole check 36 s | 8 Dec 2026 | Passed offline. Context size dropped from 10005 to 6015 after the restart; set it explicitly before relying on long PDFs. |
