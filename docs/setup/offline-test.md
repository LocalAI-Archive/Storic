# Offline test on the Windows demo laptop

Use synthetic PDFs only. Record the exact commit, model, runtime device, and observed timings in [tested setups](tested-setups.md).

## Before the event

Use the [laptop checklist](laptop-checklist.md) to verify three offline components independently: local Lemonade chat, a clean Python installation from the wheelhouse, and a clean npm installation and build of the blank frontend starter. The end-to-end Storic test starts once both app entry points exist.

## After frontend and backend integration

1. On the demo laptop, update `main` before disconnecting. Use the prepared `wheelhouse/` and the npm cache for the committed lockfile. Configure the local model in `.env` and set `VITE_USE_MOCK=false`.
2. Turn Wi-Fi off, unplug Ethernet, and restart Lemonade. Confirm the local chat model loads and responds.
3. From the repo root, launch `.\start.ps1 -Offline`. It installs Python wheels from `wheelhouse/` and runs npm in offline mode against `app/package-lock.json`. Wait for both services and open the printed frontend address.
4. Upload a text PDF, inspect the preview, confirm filing, and ask the prepared question. Open the source and verify the cited page. Check that the model and device in the badge match the running setup.
5. Verify the API and frontend are listening on `127.0.0.1` only. Confirm that the default archive and npm output are ignored by Git. Check the browser network panel for missing assets or requests to non-loopback hosts.
6. Time startup and both model interactions. Rehearse after the freeze with the same commit, model, and fixture. Record a backup video from an actual successful run.
