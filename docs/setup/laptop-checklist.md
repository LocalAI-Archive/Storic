# Laptop setup checklist

Prepare the dependencies before 11 Dec. The Windows demo uses Python 3.12, Node.js 24, Git, and the Lemonade chat model on Julius's RTX 5070 laptop. Record actual results in [tested setups](tested-setups.md).

## Windows and model

- [ ] Verify `py -3.12 --version`, `node --version`, `npm.cmd --version`, and `git --version`.
- [ ] Clone to `C:\dev\localhack-team`, outside OneDrive. Use synthetic documents. Keep real archives outside the checkout.
- [ ] Install the Lemonade version linked from the [README](../../README.md). Check `http://127.0.0.1:13305/api/v1/health`.
- [ ] Download `Qwen3-4B-Instruct-2507-GGUF` and make one local JSON chat request while online. Prepare the CUDA backend on the RTX 5070 and Vulkan as fallback. Verify the selected runtime in Lemonade and Task Manager, then verify that the downloaded model loads after restarting offline.
- [ ] If preparing Ollama as a fallback, download the configured chat model, test the full flow with the alternate loopback URL and model from `.env.example`, and record which setup worked before relying on it.

## Python wheelhouse

From the repository root with internet access:

```powershell
py -3.12 -m pip download --only-binary=:all: -r requirements.txt -d wheelhouse
```

With networking disabled, create a fresh Python 3.12 virtual environment and install from the wheelhouse using `pip install --no-index --only-binary=:all: --find-links wheelhouse -r requirements.txt`. Run `pip check` in that environment. Check that the selected Python build can create an SQLite FTS5 table. Record the result on the demo laptop.

## Frontend dependency preparation

Use the tracked, pinned `app/package.json` and `app/package-lock.json` on the same Windows Node.js 24 installation that will run the demo. These manifests are preparation. Build the Storic UI during the event.

```powershell
New-Item -ItemType Directory -Force _local/storic-frontend-prep
Copy-Item app/package.json,app/package-lock.json _local/storic-frontend-prep
Push-Location _local/storic-frontend-prep
npm.cmd ci --no-audit --no-fund
'<!doctype html><meta charset="utf-8"><title>Frontend smoke test</title><p>Frontend smoke test</p>' |
    Set-Content -Encoding utf8 index.html
Pop-Location
```

- [ ] With networking disabled, return to that scratch directory, run `npm.cmd ci --offline --no-audit --no-fund`, then `npm.cmd run build`. Optionally run `npm.cmd run dev -- --host 127.0.0.1 --strictPort` and open the blank page. Keep the scratch page outside `app/`.
- [ ] Keep the npm cache on the demo laptop. If the manifests change, refresh and reverify the cache for the new lockfile. Log any adopted starter or template when it becomes part of the build.

After app entry points exist, run the [full offline test](offline-test.md). Preparation results apply only to the components actually exercised.
