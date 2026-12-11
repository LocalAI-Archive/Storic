"""Only server-generated IDs and validated basenames reach the filesystem."""

import hashlib
import re
from contextlib import contextmanager, suppress
from itertools import count
from pathlib import Path, PureWindowsPath

from . import config
from .schemas import ALLOWED_FOLDERS, FileError, InvalidInputError


MEDIA_TYPES = {
    ".pdf": "application/pdf", ".xml": "application/xml", ".zip": "application/zip",
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
}


def sanitize_filename(name: str, suffix: str = ".pdf") -> str:
    if suffix not in MEDIA_TYPES:
        raise InvalidInputError()
    if ".." in name or "/" in name or "\\" in name or PureWindowsPath(name).drive:
        raise InvalidInputError("Choose a filename without a path.")
    ext = PureWindowsPath(name).suffix.lower()
    stem = name[:-len(ext)] if ext in MEDIA_TYPES else name
    stem = re.sub(r'[<>:"|?*\x00-\x1f\x7f]', "_", stem).strip(" .")
    stem = stem.encode()[:180].decode(errors="ignore").rstrip(" .")
    if not stem or PureWindowsPath(stem).is_reserved():
        raise InvalidInputError("Choose a Windows-safe filename.")
    return stem + suffix


def checked(path: Path) -> Path:
    if path.is_symlink() or path.is_junction() or path.resolve() != path:
        raise FileError()
    return path


def directory(name: str) -> Path:
    path = checked(config.ARCHIVE_DIR.resolve() / name)
    path.mkdir(parents=True, exist_ok=True)
    return path


def database_path() -> Path:
    root = directory(".attic")
    for suffix in ("-wal", "-shm", "-journal"):
        checked(root / ("index.db" + suffix))
    return checked(root / "index.db")


def staged_path(upload_id: str, suffix: str = ".pdf") -> Path:
    if suffix not in MEDIA_TYPES or not re.fullmatch(r"[a-zA-Z0-9_-]+", upload_id):
        raise FileError()
    return checked(directory("_inbox") / f"{upload_id}{suffix}")


def validate_destination(folder: str, filename: str) -> None:
    if folder not in ALLOWED_FOLDERS:
        raise InvalidInputError("Choose an archive folder.")
    suffix = PureWindowsPath(filename).suffix.lower()
    if suffix not in MEDIA_TYPES or sanitize_filename(filename, suffix) != filename[:-len(suffix)] + suffix:
        raise InvalidInputError("Choose a Windows-safe filename.")


def document_path(folder: str, filename: str) -> Path:
    validate_destination(folder, filename)
    return checked(config.ARCHIVE_DIR.resolve() / folder / filename)


@contextmanager
def write_new(path: Path, data: bytes):
    """Keep the original untouched until the caller commits its database work."""
    stream = path.open("xb")
    try:
        with stream:
            stream.write(data)
        yield hashlib.sha256(data).hexdigest()
    except BaseException:
        path.unlink(missing_ok=True)
        raise


@contextmanager
def publish(source: Path, folder: str, filename: str, sha256: str):
    validate_destination(folder, filename)
    ext = Path(filename).suffix
    if ext.lower() != source.suffix.lower():
        raise InvalidInputError("Keep the original file extension.")
    created = not (config.ARCHIVE_DIR.resolve() / folder).exists()
    root = directory(folder)
    data = source.read_bytes()
    for number in count(1):
        suffix = "" if number == 1 else f"_{number}"
        stem = filename[:-len(ext)].encode()[:180 - len(suffix)].decode(errors="ignore")
        path = checked(root / (stem + suffix + ext))
        if path.exists():
            continue
        with write_new(path, data) as digest:
            if digest != sha256:
                raise FileError()
            yield path.name, created
        # A locked stale Inbox copy must not undo a successful commit.
        with suppress(OSError):
            source.unlink()
        return
