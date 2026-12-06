# Offline test (Wi-Fi off)

> Run once at home, repeat on the event morning and after the feature freeze. Record results in [[setup/tested-setups|tested setups]].

## Preparation (still online)
- [ ] All models pulled, every model type run once (backends cached), see [[setup/laptop-checklist|laptop checklist]]
- [ ] Python packages installed or wheelhouse available
- [ ] Set offline switches:
```powershell
lemonade config set offline=true no_fetch_executables=true auto_check_model_updates=false
```
- [ ] Values visible in `%USERPROFILE%\.config\lemonade\config.json`
- [ ] No cloud providers configured in Lemonade or GAIA

## Test
1. [ ] **Wi-Fi off** (Win+A → Wi-Fi tile), unplug LAN
2. [ ] Quit Lemonade via the tray and restart it
3. [ ] `curl.exe http://localhost:13305/api/v1/health` returns `status`
4. [ ] `lemonade list --downloaded` shows all required models
5. [ ] Load and pin the main model: `lemonade load Qwen3-4B-Instruct-2507-GGUF --ctx-size 8192 --pinned` ⚠️ (check `--pinned` in the docs)
6. [ ] `/api/v1/health` shows the expected `device` (iGPU/NPU), Task Manager shows load
7. [ ] `.\start.ps1` starts the app, full demo flow works (upload → preview → file → ask). **Time it:** ___ s
8. [ ] Browser console/network: no missing CDN fonts or scripts
9. [ ] Badge shows "offline ✓"
10. [ ] Ollama backup: `ollama run qwen3:4b-instruct-2507-q4_K_M "Say hello"`
11. [ ] Note numbers: tok/s from `curl.exe http://localhost:13305/api/v1/stats`, seconds per document, errors

## Afterwards
- [ ] Back online for updates: `lemonade config set offline=false no_fetch_executables=false` ⚠️ (only after the event)
