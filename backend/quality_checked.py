"""Consume ordered pages supplied by the trusted local quality checker."""

import hashlib
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from pydantic import ValidationError

from . import local_ai, prompts_default
from .pdf_extract import MAX_BYTES
from .schemas import (
    FileError, InvalidInputError, InvalidModelResponseError, NotFileableError, PageQuality,
)


def analyze(paths: list[Path], checks: list[dict]):
    if not 1 <= len(paths) <= 8 or len(paths) != len(checks):
        raise InvalidInputError("Provide one quality result for each of 1–8 images.")
    try:
        quality = [PageQuality.model_validate(check) for check in checks]
    except ValidationError:
        raise InvalidInputError("Invalid page quality result.") from None
    warnings = []
    for n, check in enumerate(quality, 1):
        if check.status == "red":
            raise NotFileableError(f"Retake page {n} before filing.")
        if (check.page_number != n or len(set(check.issues)) != len(check.issues)
                or (check.issues and check.status == "green")):
            raise InvalidInputError("Check page order and quality results.")
        if check.status == "yellow":
            warnings.append(f"Review image quality on page {n} before filing.")

    images = []
    remaining = MAX_BYTES
    for path in paths:
        try:
            with path.open("rb") as stream:
                image = stream.read(remaining + 1)
        except OSError:
            raise FileError() from None
        remaining -= len(image)
        suffix = path.suffix.lower()
        png = suffix == ".png" and image.startswith(b"\x89PNG\r\n\x1a\n")
        jpeg = suffix in (".jpg", ".jpeg") and image.startswith(b"\xff\xd8\xff")
        if remaining < 0 or not (png or jpeg):
            raise InvalidInputError("Choose PNG or JPEG pages up to 50 MB in total.")
        images.append(image)

    fields, meta = local_ai.vision_json(prompts_default.VISION, images)
    texts = fields.get("page_texts")
    if (not isinstance(texts, list) or len(texts) != len(images)
            or not all(isinstance(t, str) and t.strip() for t in texts)):
        raise InvalidModelResponseError()
    if not fields.get("suggested_filename"):
        stamp = str(fields.get("date") or "Undated").replace("-", "_")
        fields["suggested_filename"] = (
            f"{stamp}_{fields.get('sender') or 'Unknown'}_{fields.get('invoice_number') or 'Document'}"
        )
    fields["page_sha256"] = [hashlib.sha256(image).hexdigest() for image in images]
    if len(images) == 1:
        data, name = images[0], paths[0].name
    else:
        # One archive entry, with ordered byte-for-byte originals, no transcoding.
        buffer = BytesIO()
        with ZipFile(buffer, "w") as archive:
            for n, (path, image) in enumerate(zip(paths, images), 1):
                archive.writestr(f"page-{n:03}{path.suffix.lower()}", image)
        data, name = buffer.getvalue(), "Pages.zip"
    return data, name, dict(enumerate(texts, 1)), warnings, fields, meta, quality
