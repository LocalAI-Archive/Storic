"""Analyze photographed or scanned pages with the local vision model.

Pages come either from the trusted local quality checker (`analyze`) or as one photo uploaded over
HTTP (`analyze_upload`), which the server checks itself and never takes quality claims from.
"""

import hashlib
import struct
from io import BytesIO
from pathlib import Path, PureWindowsPath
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
        if remaining < 0 or image_suffix(image) != {".jpeg": ".jpg"}.get(suffix, suffix):
            raise InvalidInputError("Choose PNG or JPEG pages up to 50 MB in total.")
        images.append(image)
    return _read_pages(images, [path.name for path in paths], warnings, quality)


# A phone photo of an A4 page needs about 1000 px on the short side for small print to stay legible.
# Below 480 px the page cannot be read at all. Thresholds are a first guess, not calibrated.
MIN_SHORT_SIDE_PX = 1000
UNREADABLE_SHORT_SIDE_PX = 480


def image_suffix(data: bytes) -> str | None:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    return None


def _jpeg_info(data: bytes) -> tuple[tuple[int, int] | None, int]:
    """Return the pixel size and the EXIF orientation (1 = upright) from the JPEG headers."""
    orientation, pos = 1, 2
    while pos + 4 <= len(data):
        if data[pos] != 0xFF:
            return None, orientation
        marker = data[pos + 1]
        if marker == 0xFF:
            pos += 1
            continue
        if marker in (0x01, *range(0xD0, 0xD9)):
            pos += 2
            continue
        (length,) = struct.unpack(">H", data[pos + 2:pos + 4])
        segment = data[pos + 4:pos + 2 + length]
        if marker == 0xE1 and segment.startswith(b"Exif\0\0"):
            orientation = _exif_orientation(segment[6:]) or orientation
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC) and len(segment) >= 5:
            height, width = struct.unpack(">HH", segment[1:5])
            return (width, height), orientation
        if marker == 0xDA:
            break
        pos += 2 + length
    return None, orientation


def _exif_orientation(tiff: bytes) -> int | None:
    try:
        order = {b"II": "<", b"MM": ">"}[tiff[:2]]
        (offset,) = struct.unpack(order + "I", tiff[4:8])
        (count,) = struct.unpack(order + "H", tiff[offset:offset + 2])
        for n in range(count):
            entry = tiff[offset + 2 + 12 * n:offset + 14 + 12 * n]
            tag, kind = struct.unpack(order + "HH", entry[:4])
            if tag == 0x0112 and kind == 3:
                value = struct.unpack(order + "H", entry[8:10])[0]
                return value if 1 <= value <= 8 else None
    except (KeyError, struct.error):
        return None
    return None


def check_upload(data: bytes) -> dict:
    """Check one uploaded photo on the server. Only the resolution can be measured without an image
    decoder. Blur, glare and cut-off edges are not checked yet, so every photo waits for review."""
    if data.startswith(b"\x89PNG"):
        size = struct.unpack(">II", data[16:24]) if data[12:16] == b"IHDR" else None
        orientation = 1
    else:
        size, orientation = _jpeg_info(data)
    issues, metrics, red = [], {}, False
    if size and min(size) > 0:
        metrics.update(width_px=float(size[0]), height_px=float(size[1]))
        if min(size) < MIN_SHORT_SIDE_PX:
            issues.append("low_resolution")
            red = min(size) < UNREADABLE_SHORT_SIDE_PX
    metrics["exif_orientation"] = float(orientation)
    issues.append("check_incomplete")
    return {"page_number": 1, "status": "red" if red else "yellow", "issues": issues, "metrics": metrics}


def upright_hint(data: bytes) -> str | None:
    """Phones often save the pixels sideways and store the rotation in EXIF, which the model ignores."""
    _, orientation = _jpeg_info(data) if data.startswith(b"\xff\xd8") else (None, 1)
    turns = {3: "upside down", 6: "rotated 90 degrees counterclockwise", 8: "rotated 90 degrees clockwise"}
    return turns.get(orientation)


def analyze_upload(data: bytes, filename: str):
    """One photo from the phone or the desktop. The quality result is computed here, never sent."""
    suffix = image_suffix(data)
    if suffix is None or len(data) > MAX_BYTES:
        raise InvalidInputError("Choose a PDF, or a JPEG or PNG photo up to 50 MB.")
    check = check_upload(data)
    if check["status"] == "red":
        raise NotFileableError("This photo is too small to read. Take it again closer to the page.")
    stem = PureWindowsPath(filename).stem.strip() or "Photo"
    quality = [PageQuality.model_validate(check)]
    return _read_pages([data], [stem + suffix], ["Review image quality on page 1 before filing."], quality,
                       hint=upright_hint(data))


def _read_pages(images: list[bytes], names: list[str], warnings: list[str], quality, *, hint=None):
    fields, meta = local_ai.vision_json(prompts_default.VISION, images, hint=hint)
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
        data, name = images[0], names[0]
    else:
        # One archive entry, with ordered byte-for-byte originals, no transcoding.
        buffer = BytesIO()
        with ZipFile(buffer, "w") as archive:
            for n, (page_name, image) in enumerate(zip(names, images), 1):
                archive.writestr(f"page-{n:03}{Path(page_name).suffix.lower()}", image)
        data, name = buffer.getvalue(), "Pages.zip"
    return data, name, dict(enumerate(texts, 1)), warnings, fields, meta, quality
