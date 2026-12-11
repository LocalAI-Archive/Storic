# backend/ – Backend (Lemonade integration)

Desktop backend for the local archive. Run the offline suite from the repository root with `python -m pytest -v`.

See the [Windows installation guide for Julius’s agent](../README.md#windows-11-backend-installation) for setup and end-to-end checks.

- Develop on Linux with Python 3.12. **Windows 11 is the demo and compatibility target.** Use platform-independent filesystem operations, keep the archive path configurable, and verify the filing flow and local Lemonade on the actual Windows demo laptop.
- One central module (e.g. `backend/local_ai.py`) is the **only** place with URL and model names; values come from `.env`.
- Use local Lemonade for the demo. The desktop client accepts a loopback model endpoint, bypasses network proxies for it, and follows no redirects. A separately rehearsed local Ollama setup can serve as backup. Send `extra_body={"enable_thinking": False}` to Lemonade.
- Functions, HTTP endpoints, and return format as described in `docs/interface.md`.
- `backend/prompts/`: prompts (prompts & quality area, branch `prompts`).

## HTTP API (`backend/api.py`, FastAPI)

- `start.ps1` binds FastAPI to `BACKEND_HOST=127.0.0.1` and Vite to the same loopback address, on ports 8000 and 5173 by default. It rejects non-loopback hosts and supplies the matching API URL and CORS origin. Follow the [API contract](../docs/interface.md) for Host and write-Origin validation.
- The desktop API runs for a single trusted user of the host. Keep the model endpoint and archive private. Android will reuse the API through the authorized proxy described below.
- Resolve opaque IDs on the server. Validate logical destination folders and basenames before moving files. API and startup diagnostics omit archive paths, document text, and credentials.

## Desktop demo architecture

- **Single model & PDF workflow:** For performance reasons, the backend runs **only `Qwen3-VL-4B-Instruct-GGUF`** as the sole local model. PDF files are converted to text per page using **`pypdf`** for upload → analyze → preview → confirm/file → ask with sources. Support health, folder and document lists, and viewing the cited PDF. Reject unreadable PDFs with HTTP 422 / `invalid_input`. Keep original page numbers and warn about skipped pages when extraction partially succeeds. See the [build schedule](../docs/schedule.md) for milestones.
- **Post-demo:** Photos and scans with the local vision model and [OpenCV quality checks](../docs/image-quality.md), native Android via Tailscale, deadline radar, Docker, and model selection.
- **Persistence & search (`ARCHIVE_DIR/.attic/index.db`):** Local SQLite stores Inbox metadata, filed document metadata, SHA-256 hashes, and extracted page text in an **FTS5** table. Use synthetic files in the default Git-ignored demo archive. Keep real archives outside the checkout.
- **Naming & folders:** Fixed, flat folders only (`Invoices`, `Contracts`, `Insurance`, `Bank`, `Taxes`, `Medical`, `Other`), **no subfolders**; the LLM must pick one of these names, otherwise `Other`. Filenames follow `YYYY_MM_DD_Company_ShortSlug.ext` (no `doc_type` in filename), sanitized by the backend for Windows safety with `_2`, `_3` deduplication.
- **2-step retrieval (`ask_archive`):** Use bilingual keyword variants, original-question fallback terms, and SQLite FTS5 plus metadata. Approximate dates and inferred folders influence ranking. Retry an empty retrieval with broader terms while keeping explicit constraints. The answer uses retrieved pages and the backend resolves their citation IDs. See the [API contract](../docs/interface.md).

### Additional local inputs

- Send a standalone UBL or CII invoice to the same multipart analysis endpoint as a PDF. An XML file has one logical page. Embedded invoice XML supplements the first PDF page with a marked section, even when the page has no selectable text. This is a document-level attachment, so the cited page may not show the XML fields visually. PDFs without usable text or a supported invoice still return HTTP 422.
- The parser rejects DTDs, limits each XML input to 4 MiB and reads invoice fields without inference. It does not certify XRechnung, PDF/A or Factur-X compliance. Multiple supported invoice attachments are rejected to avoid combining different invoices.
- For a trusted local checker, call `services.analyze_images(paths, checks)` with ordered PNG/JPEG paths and matching [page quality results](../docs/image-quality.md). Keep this handoff internal. The browser cannot supply its own quality approval. Up to eight pages and 50 MiB in total are accepted. A red result blocks analysis. Yellow requires review. The local vision model returns page transcripts and one set of fields.
- Confirm with `services.file_document(upload_id, filename, folder)`, retaining the suggested extension. A single image remains unchanged. A group is one ZIP containing the original pages in order. `services.get_document_analysis(document_id)` returns saved page checks and per-page hashes. The file route serves the original media type and forces non-PDF downloads as attachments.

### Acceptance checks

- Upload a corrupt PDF and an image-only PDF. Both return HTTP 422 / `invalid_input` and leave no fileable Inbox entry or indexed pages. A PDF with text on page 2 and a blank first page succeeds with a warning and is cited as page 2.
- Verify that the desktop API rejects writes from any origin other than the configured frontend and that no desktop service listens on LAN interfaces.
- Check that both high-confidence and low-confidence previews require a click to file. An edited name or allowed folder takes effect on confirmation. Verify that filing refuses ineligible uploads, never overwrites an existing file, and can retry a move/index failure without creating a duplicate.
- File two similar invoices and one unrelated PDF. Ask in English for the German invoice using an approximate date that misses the actual date. Verify the right document and page are returned. With an explicit date range that excludes both invoices, verify that search respects it. Verify the original-question fallback with an empty keyword response.
- Use a fixture where a multiword phrase yields zero hits but a component term finds the intended PDF. Verify that the broader pass recovers it. Ask a question that fits both invoices and verify that the answer asks for a distinguishing detail.
- Ask for an absent document and for a fact the retrieved pages do not support. Verify empty sources in both cases. Simulate an index failure and verify `search_error`.

## Native Android and remote access rules

- Build the native APK and system photo picker after the event. Extend the shared API for staged photo listings and authorized photo downloads. Use opaque upload/document IDs as in the desktop contract.
- Before enabling access, keep FastAPI on loopback behind [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) with HTTPS. Limit access to the owner's approved client through tailnet access rules and verify they deny other tailnet clients. Keep Funnel, router forwarding, and direct LAN listeners disabled. Expose only the archive API. Keep Lemonade and Vite private.
- Separate trusted proxy requests from desktop browser calls. Authorize the remote client before accepting reads or writes. Do not treat CORS, an opaque document ID, or identity headers from a direct client as authorization.
- With synthetic files and Wi-Fi off, verify that the approved Samsung can open, upload, confirm filing, and reopen a photo over mobile data. Verify that a client outside the permitted tailnet policy cannot list, download, or change documents. Record the results in [tested setups](../docs/setup/tested-setups.md) before using personal files.

## Demo rehearsal and Docker trial

1. **Rehearse natively on Windows first.** On Julius's laptop, launch from `main` with `.\start.ps1 -Offline` and local Lemonade. With Wi-Fi off and Ethernet disconnected, run upload → preview → confirm → file → ask and verify the cited page. Record startup time and response time for the test document and question.
2. **Try Docker after the event.** Keep Lemonade on the host and use a separately configured private container-to-host connection. Publish any desktop ports to loopback only. Mount persistent archive storage and verify search after container recreation.
3. **Compare on the same laptop.** Use the same model, document, and question. Compare installation steps, startup time, and response time. Repeat the offline flow and recreate the container to verify that the filed PDF still appears in search. Record measured results in [tested setups](../docs/setup/tested-setups.md).
4. **Keep the native setup as the reference.** Record whether Docker passes the same offline and privacy checks.
