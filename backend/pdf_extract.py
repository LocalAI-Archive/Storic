"""Extract selectable text with a wall-clock limit, preserving PDF page numbers."""

import io
import json
import subprocess
import sys

MAX_BYTES = 50 * 1024 * 1024
UNREADABLE = "Attic couldn't read this PDF. Upload an unlocked PDF with selectable text."


def _read_pages(data: bytes) -> list[str]:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(data))
    if reader.is_encrypted:
        return []
    texts = []
    for index in range(len(reader.pages)):
        try:
            text = reader.pages[index].extract_text().strip()
        except Exception:
            # A broken content stream need not invalidate the other pages.
            text = ""
        texts.append(text)
    return texts


def extract(data: bytes, filename: str) -> tuple[dict[int, str], list[str]]:
    from .schemas import InvalidInputError

    if not filename.lower().endswith(".pdf") or not 0 < len(data) <= MAX_BYTES:
        raise InvalidInputError()
    if not data.startswith(b"%PDF-"):
        raise InvalidInputError(UNREADABLE)
    # A worker process lets us stop a stuck parser on both Windows and Linux.
    try:
        worker = subprocess.run(
            [sys.executable, "-I", __file__], input=data, stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, timeout=30, check=True,
        )
        texts = json.loads(worker.stdout)
    except (subprocess.SubprocessError, ValueError):
        raise InvalidInputError(UNREADABLE) from None

    pages = {n: text for n, text in enumerate(texts, 1) if text}
    if not pages:
        raise InvalidInputError(UNREADABLE)
    skipped = [str(n) for n, text in enumerate(texts, 1) if not text]
    warnings = ["Skipped unreadable or blank pages: " + ", ".join(skipped)] if skipped else []
    return pages, warnings


if __name__ == "__main__":
    print(json.dumps(_read_pages(sys.stdin.buffer.read())))
