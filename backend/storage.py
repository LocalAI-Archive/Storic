"""Only server-generated IDs and validated basenames reach the filesystem."""

import hashlib
import re
from contextlib import contextmanager, suppress
from itertools import count
from pathlib import Path, PureWindowsPath

from . import config
from .schemas import ALLOWED_FOLDERS, FileError, InvalidInputError


def sanitize_filename(name: str) -> str:
    if ".." in name or "/" in name or "\\" in name or PureWindowsPath(name).drive:
        raise InvalidInputError("Choose a PDF filename without a path.")
    stem = name[:-4] if name.lower().endswith(".pdf") else name
    stem = re.sub(r'[<>:"|?*\x00-\x1f\x7f]', "_", stem).strip(" .")
    stem = stem.encode()[:180].decode(errors="ignore").rstrip(" .")
    if not stem or PureWindowsPath(stem).is_reserved():
        raise InvalidInputError("Choose a Windows-safe PDF filename.")
    return stem + ".pdf"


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


def staged_path(upload_id: str) -> Path:
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", upload_id):
        raise FileError()
    return checked(directory("_inbox") / f"{upload_id}.pdf")


def validate_destination(folder: str, filename: str) -> None:
    if folder not in ALLOWED_FOLDERS:
        raise InvalidInputError("Choose an archive folder.")
    if not filename.lower().endswith(".pdf") or sanitize_filename(filename)[:-4] != filename[:-4]:
        raise InvalidInputError("Choose a Windows-safe PDF filename.")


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
    created = not (config.ARCHIVE_DIR.resolve() / folder).exists()
    root = directory(folder)
    data = source.read_bytes()
    for number in count(1):
        suffix = "" if number == 1 else f"_{number}"
        stem = filename[:-4].encode()[:180 - len(suffix)].decode(errors="ignore")
        path = checked(root / (stem + suffix + filename[-4:]))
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
