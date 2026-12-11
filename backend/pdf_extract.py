"""Extract selectable text with a wall-clock limit, preserving PDF page numbers."""

import base64
import io
import json
import subprocess
import sys

MAX_BYTES = 50 * 1024 * 1024
UNREADABLE = "Storic couldn't read this PDF. Upload an unlocked PDF with selectable text."


def _read_pages(data: bytes, xml_limit: int):
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(data))
    if reader.is_encrypted or not len(reader.pages):
        return [], []
    texts = []
    for index in range(len(reader.pages)):
        try:
            text = reader.pages[index].extract_text().strip()
        except Exception:
            # A broken content stream need not invalidate the other pages.
            text = ""
        texts.append(text)
    attachments = []
    for name in reader.attachments:
        if name.lower().endswith(".xml"):
            for raw in reader.attachments[name]:
                if len(raw) > xml_limit or len(attachments) >= 8:
                    raise ValueError
                attachments.append(base64.b64encode(raw).decode("ascii"))
    return texts, attachments


def extract_document(data: bytes, filename: str):
    from . import xml_extract
    from .schemas import InvalidInputError

    if not filename.lower().endswith(".pdf") or not 0 < len(data) <= MAX_BYTES:
        raise InvalidInputError()
    if not data.startswith(b"%PDF-"):
        raise InvalidInputError(UNREADABLE)
    # A worker process lets us stop a stuck parser on both Windows and Linux.
    try:
        worker = subprocess.run(
            [sys.executable, "-I", __file__, str(xml_extract.MAX_XML)], input=data,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=30, check=True,
        )
        texts, attachments = json.loads(worker.stdout)
    except (subprocess.SubprocessError, ValueError):
        raise InvalidInputError(UNREADABLE) from None

    fields = None
    warnings = []
    for encoded in attachments:
        try:
            invoice, text = xml_extract.extract(base64.b64decode(encoded))
        except InvalidInputError:
            continue  # Non-invoice XML is not evidence.
        if fields is not None:
            raise InvalidInputError("Upload only one electronic invoice per document.")
        fields = invoice
        # The attachment belongs to the document, not a physical PDF page.
        texts[0] = (texts[0] + "\n[Embedded invoice XML]\n" + text).strip()
    pages = {n: text for n, text in enumerate(texts, 1) if text}
    if not pages:
        raise InvalidInputError(UNREADABLE)
    skipped = [str(n) for n, text in enumerate(texts, 1) if not text]
    if skipped:
        warnings.append("Skipped unreadable or blank pages: " + ", ".join(skipped))
    return pages, warnings, fields


def extract(data: bytes, filename: str) -> tuple[dict[int, str], list[str]]:
    pages, warnings, _ = extract_document(data, filename)
    return pages, warnings


if __name__ == "__main__":
    print(json.dumps(_read_pages(sys.stdin.buffer.read(), int(sys.argv[1]))))
