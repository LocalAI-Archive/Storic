# Laptop setup checklist

> Everyone copies the template below under their name and ticks it off. Also record results (model, tok/s) in [[setup/tested-setups|tested setups]].

## Template

### Laptop of: _name_ · CPU: _…_ · RAM: _… GB_
**Basics**
- [ ] Check CPU: `Get-CimInstance Win32_Processor | Select-Object Name` → Ryzen AI 300/400/Max = NPU possible
- [ ] Python 3.12: `py -3.12 --version`
- [ ] Git: `git --version`
- [ ] Adrenalin driver ≥ 26.11.2 (AMD only)
- [ ] **NPU driver ≥ 32.0.203.311** (Ryzen AI 300/400/Max only): Task Manager → NPU0, `C:\Windows\System32\AMD\xrt-smi examine`
- [ ] Lemonade v2026.50.5 installed via `lemonade.msi`, tray icon visible
- [ ] `curl.exe http://localhost:13305/api/v1/health` responds
- [ ] Note the output of `lemonade backends`
- [ ] Free space on `C:` ≥ 20 GB

**Models**
```powershell
lemonade pull Qwen3-4B-Instruct-2507-GGUF
lemonade pull Qwen3-VL-4B-Instruct-GGUF
lemonade pull Qwen3-Embedding-0.6B-GGUF
lemonade pull bge-reranker-v2-m3-GGUF
lemonade pull Qwen3-0.6B-GGUF
lemonade list --downloaded
```
- [ ] All required models without errors
- [ ] XDNA 2 only, optional: `lemonade pull Qwen3-4B-Instruct-2507-NPU`, `lemonade backends install flm:npu`, `flm pull qwen3-it:4b`, `flm pull embed-gemma:300m` ⚠️
- [ ] **Do not** pull `Gemma-4-E2B-it-NPU`, `Gemma-4-E4B-it-NPU`, `Qwen3.5-9B-NPU` (15–21 GB)

**Trigger backends once** (installs missing backends; required before going offline)
```powershell
lemonade backends install llamacpp:vulkan
lemonade backends install llamacpp:cpu
lemonade backends
```
- [ ] Ran one chat with `Qwen3-4B-Instruct-2507-GGUF`
- [ ] Ran one vision request with a photo of a receipt
- [ ] Ran one embedding and one rerank request
- [ ] `lemonade config set max_loaded_models=2`

**Python environment**
```powershell
cd C:\dev\localhack-team
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip download -r requirements.txt -d wheelhouse
```
- [ ] venv installed, `.\start.ps1` runs
- [ ] Wheelhouse created (offline install)

**Backup**
- [ ] Ollama installed, `ollama pull qwen3:4b-instruct-2507-q4_K_M` and `ollama pull qwen3-vl:4b`
- [ ] `ollama ps` shows "100% GPU", otherwise set `OLLAMA_VULKAN=1` and `OLLAMA_IGPU_ENABLE=1`
- [ ] Only one LLM server running at a time

## Julius
_(paste template here)_

## Backend (teammate)
_(paste template here)_

## Person 3
_(paste template here)_

## Person 4
_(paste template here)_
