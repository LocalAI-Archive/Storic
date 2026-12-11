"""Transactional Inbox, filed originals and page-level evidence."""

import json
import re
import sqlite3
from contextlib import closing, contextmanager, suppress
from datetime import date
from pathlib import Path
from uuid import uuid4

from . import preferences, storage
from .schemas import (
    ALLOWED_FOLDERS, DocumentAnalysis, DocumentItem, FiledDocument, FileError,
    InvalidInputError, NotFileableError, SearchError, SearchSource,
)

_SCHEMA = """
PRAGMA journal_mode = WAL;
BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS uploads (
    upload_id TEXT PRIMARY KEY, original_filename TEXT, staged_relpath TEXT,
    sha256 TEXT, analysis_json TEXT, warnings_json TEXT, pages_json TEXT,
    status TEXT NOT NULL CHECK(status IN ('staged','filed','ineligible','failed')),
    document_id TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS documents (
    document_id TEXT PRIMARY KEY, upload_id TEXT UNIQUE REFERENCES uploads(upload_id),
    filename TEXT, folder TEXT, folder_created INTEGER, doc_type TEXT, title TEXT,
    date TEXT, sender TEXT, amount REAL, currency TEXT, summary TEXT, language TEXT,
    sha256 TEXT, status TEXT NOT NULL DEFAULT 'filed' CHECK(status = 'filed'),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS document_pages (
    id INTEGER PRIMARY KEY, document_id TEXT REFERENCES documents(document_id),
    page_number INTEGER NOT NULL CHECK(page_number >= 1), text TEXT NOT NULL,
    UNIQUE(document_id, page_number)
);
CREATE VIRTUAL TABLE IF NOT EXISTS pages_fts USING fts5(
    text, filename, folder, sender, title, summary, doc_type, date,
    document_id UNINDEXED, page_number UNINDEXED
);
COMMIT;
"""


@contextmanager
def _connect(*, searching=False):
    try:
        with closing(sqlite3.connect(storage.database_path())) as conn:
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON")
            # Only initialize a new archive. A missing index in an existing
            # archive is a search failure, never an empty set of matches.
            if not conn.execute("SELECT 1 FROM sqlite_master WHERE name='uploads'").fetchone():
                conn.executescript(_SCHEMA)
            # Additive migration for archives created before filing preferences.
            conn.execute("""
                CREATE TABLE IF NOT EXISTS filing_examples (
                    document_id TEXT UNIQUE REFERENCES documents(document_id) ON DELETE CASCADE,
                    sender TEXT, kind TEXT, subject TEXT, folder TEXT, slug TEXT
                )
            """)
            yield conn
    except sqlite3.Error:
        raise (SearchError() if searching else FileError()) from None
    except OSError:
        raise FileError() from None


def cleanup_stale_uploads(conn, max_age_hours: int = 24) -> int:
    with conn:
        rows = conn.execute("""
            DELETE FROM uploads
            WHERE status != 'filed' AND created_at < datetime('now', ?)
            RETURNING upload_id, staged_relpath
        """, (f"-{int(max_age_hours)} hours",)).fetchall()
    for upload_id, staged_relpath in rows:
        if staged_relpath:
            with suppress(OSError, FileError):
                storage.staged_path(upload_id, Path(staged_relpath).suffix).unlink(missing_ok=True)
    return len(rows)


def stage(data: bytes, analysis: DocumentAnalysis, warnings: list[str], pages: dict[int, str]):
    with _connect() as conn:
        cleanup_stale_uploads(conn)
        path = storage.staged_path(analysis.upload_id, Path(analysis.suggested_filename).suffix)
        with storage.write_new(path, data) as digest, conn:
            conn.execute("""
                INSERT INTO uploads (upload_id,original_filename,staged_relpath,sha256,
                                     analysis_json,warnings_json,pages_json,status)
                VALUES (?,?,?,?,?,?,?,'staged')
            """, (analysis.upload_id, analysis.original_filename, "_inbox/" + path.name,
                  digest, analysis.model_dump_json(), json.dumps(warnings), json.dumps(pages)))


def _index_pages(conn, document_id, pages):
    conn.executemany("""
        INSERT INTO document_pages(document_id,page_number,text) VALUES (?,?,?)
    """, ((document_id, int(n), text) for n, text in pages.items()))
    conn.execute("""
        INSERT INTO pages_fts(rowid,text,filename,folder,sender,title,summary,doc_type,
                              date,document_id,page_number)
        SELECT p.id,p.text,d.filename,d.folder,d.sender,d.title,d.summary,d.doc_type,
               d.date,d.document_id,p.page_number
        FROM document_pages p JOIN documents d USING(document_id)
        WHERE d.document_id = ?
    """, (document_id,))


def _filed(conn, upload_id):
    row = conn.execute("""
        SELECT document_id, filename, folder, folder_created, sha256
        FROM documents WHERE upload_id = ?
    """, (upload_id,)).fetchone()
    return FiledDocument(**row, indexed=True)


def file_document(upload_id: str, filename: str, folder: str) -> FiledDocument:
    with _connect() as conn:
        # Serialize confirmations before reading status or allocating a filename.
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("SELECT * FROM uploads WHERE upload_id = ?", (upload_id,)).fetchone()
        if row and row["status"] == "filed":
            conn.rollback()
            return _filed(conn, upload_id)
        if not row or row["status"] != "staged":
            raise NotFileableError()
        source = storage.staged_path(upload_id, Path(row["staged_relpath"]).suffix)
        if not source.is_file():
            raise NotFileableError()
        fields = json.loads(row["analysis_json"])
        checks = fields["quality"].get("image_checks")
        if source.suffix in {".png", ".jpg", ".jpeg", ".zip"}:
            if not checks or any(c["status"] not in {"green", "yellow"} for c in checks):
                raise NotFileableError()
        document_id = "doc_" + uuid4().hex
        # Commit before removing the Inbox copy. Any failure removes the new copy.
        with storage.publish(source, folder, filename, row["sha256"]) as (name, created), conn:
            conn.execute("""
                INSERT INTO documents (document_id,upload_id,filename,folder,folder_created,
                    doc_type,title,date,sender,amount,currency,summary,language,sha256)
                VALUES (:document_id,:upload_id,:filename,:folder,:created,
                    :doc_type,:title,:date,:sender,:amount,:currency,:summary,:language,:sha256)
            """, dict(fields, document_id=document_id, upload_id=upload_id, filename=name,
                      folder=folder, created=created, sha256=row["sha256"]))
            pages = json.loads(row["pages_json"])
            _index_pages(conn, document_id, pages)
            if source.suffix == ".pdf":
                preferences.remember(conn, document_id, fields, filename, folder, next(iter(pages.values())))
            conn.execute("UPDATE uploads SET status='filed',document_id=? WHERE upload_id=?",
                         (document_id, upload_id))
            return _filed(conn, upload_id)


def filing_example(first_page):
    with _connect() as conn:
        return preferences.lookup(conn, first_page)


def edit_document(document_id: str, filename: str, folder: str) -> DocumentItem:
    with _connect() as conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("""
            SELECT d.*, u.analysis_json FROM documents d JOIN uploads u USING(upload_id)
            WHERE d.document_id=?
        """, (document_id,)).fetchone()
        if not row:
            raise FileError()
        source = storage.document_path(row["folder"], row["filename"])
        if not source.is_file():
            raise FileError()
        item = DocumentItem(**row, file_url=f"/api/documents/{document_id}/file")
        if (filename, folder) == (item.filename, item.folder):
            return item
        with storage.publish(source, folder, filename, item.sha256) as (name, created), conn:
            conn.execute("""
                UPDATE documents SET filename=?,folder=?,folder_created=? WHERE document_id=?
            """, (name, folder, created, document_id))
            conn.execute("UPDATE pages_fts SET filename=?,folder=? WHERE document_id=?",
                         (name, folder, document_id))
            if source.suffix.lower() == ".pdf":
                page = conn.execute("""
                    SELECT text FROM document_pages WHERE document_id=? ORDER BY page_number LIMIT 1
                """, (document_id,)).fetchone()
                if page:
                    preferences.remember(conn, document_id, json.loads(row["analysis_json"]),
                                         filename, folder, page["text"])
            return item.model_copy(update={"filename": name, "folder": folder})


def list_documents(folder: str | None = None) -> list[DocumentItem]:
    if folder is not None and folder not in ALLOWED_FOLDERS:
        raise InvalidInputError("Choose an archive folder.")
    with _connect() as conn:
        rows = conn.execute("""
            SELECT document_id,filename,folder,doc_type,date,sender,amount,currency,status,sha256
            FROM documents WHERE ? IS NULL OR folder = ? ORDER BY created_at DESC, rowid DESC
        """, (folder, folder))
        return [DocumentItem(**row, file_url=f"/api/documents/{row['document_id']}/file")
                for row in rows]


def folder_counts() -> dict[str, int]:
    with _connect() as conn:
        return dict(conn.execute("SELECT folder,count(*) FROM documents GROUP BY folder"))


def get_document_file(document_id: str) -> tuple[Path, str]:
    with _connect() as conn:
        row = conn.execute("SELECT folder,filename FROM documents WHERE document_id = ?",
                           (document_id,)).fetchone()
        if not row:
            raise FileError()
        path = storage.document_path(row["folder"], row["filename"])
        if not path.is_file():
            raise FileError()
        return path, row["filename"]


def get_document_analysis(document_id: str) -> DocumentAnalysis:
    with _connect() as conn:
        row = conn.execute("""
            SELECT analysis_json FROM uploads WHERE document_id = ? AND status = 'filed'
        """, (document_id,)).fetchone()
        if not row:
            raise FileError()
        return DocumentAnalysis.model_validate_json(row["analysis_json"])


def _date(value) -> date | None:
    try:
        return date.fromisoformat(value)
    except (ValueError, TypeError):
        return None


def _retrieve(conn, terms, hints, scope):
    literals = ['"' + term.replace('"', '""') + '"' for term in dict.fromkeys(terms)
                if re.search(r"\w", term)]
    expression = " OR ".join(literals)
    folder = hints.get("explicit_folder")
    since = _date(hints.get("explicit_date_from"))
    until = _date(hints.get("explicit_date_to"))
    params = {
        "scope": json.dumps(scope) if scope else None,
        "folder": folder if folder in ALLOWED_FOLDERS else None,
        "since": since.isoformat() if since else None,
        "until": until.isoformat() if until else None,
    }
    # Metadata is duplicated in FTS for retrieval only. Evidence always comes
    # from the matching original page, even when only the summary matches.
    filters = """
          AND (:scope IS NULL OR d.document_id IN (SELECT value FROM json_each(:scope)))
          AND (:folder IS NULL OR d.folder = :folder)
          AND (:since IS NULL OR d.date >= :since)
          AND (:until IS NULL OR d.date <= :until)
    """
    if not literals:
        if not scope:
            return []
        # Follow-ups can ask for a fact whose wording never occurs verbatim.
        return conn.execute("""
            SELECT d.document_id,d.filename,d.folder,d.date,p.page_number,p.text,0 AS rank
            FROM document_pages p JOIN documents d ON d.document_id=p.document_id
            WHERE 1
        """ + filters + " ORDER BY p.page_number,p.id LIMIT 6", params).fetchall()
    query = """
        SELECT d.document_id,d.filename,d.folder,d.date,p.page_number,p.text,
               bm25(pages_fts,5,1,1,2,2,1,1,1) AS rank
        FROM pages_fts JOIN document_pages p ON p.id=pages_fts.rowid
        JOIN documents d ON d.document_id=p.document_id
        WHERE pages_fts MATCH :expression
    """ + filters + " ORDER BY rank, p.id LIMIT 100"
    matches = conn.execute(query, dict(params, expression=f"text : ({expression})")).fetchall()
    if len(matches) < 6:
        return conn.execute(query, dict(params, expression=expression)).fetchall()
    return matches


_STOP = set("""a an and about at by for from find get i in is it me my of on or please
    only folder show that the to was what when where which who with ago year last bought
    ich meine mein die der das ein eine von für mit im in am und suche finde mir den""".split())


def search(question: str, hints: dict, scope=None) -> list[SearchSource]:
    hints = hints.copy() if isinstance(hints, dict) else {}
    # Preserve unambiguous ISO ranges even when keyword extraction fails.
    bounds = re.search(r"\b(\d{4}-\d{2}-\d{2})\s+(?:to|through|and|bis|und|–|-)\s+(\d{4}-\d{2}-\d{2})\b",
                       question, re.I)
    if bounds and all(_date(value) for value in bounds.groups()):
        hints["explicit_date_from"], hints["explicit_date_to"] = bounds.groups()
    elif re.search(r"\b(about|around|roughly|approximately|circa|etwa|ungefähr)\s+"
                   r"(?:\d+|a|one|two|three|ein\w*|zwei|drei)\b", question, re.I):
        hints["approx_date"] = hints.get("approx_date") or hints.get("explicit_date_from")
        hints.pop("explicit_date_from", None)
        hints.pop("explicit_date_to", None)
    words = [w for w in re.findall(r"[^\W_]+", question) if w.lower() not in _STOP]
    folder = hints.get("explicit_folder")
    if folder in ALLOWED_FOLDERS:
        words = [w for w in words if w.lower() != folder.lower()]
    keywords = hints.get("keywords")
    terms = []
    if isinstance(keywords, list):
        terms = [t.strip()[:160] for t in keywords[:48] if isinstance(t, str) and t.strip()]
    # Keep proper names and product codes that a translation might discard.
    if terms:
        terms += [w for w in words if w != w.lower() or any(c.isdigit() for c in w)]
    else:
        terms = words
    with _connect(searching=True) as conn:
        rows = _retrieve(conn, terms, hints, scope)
        if not rows:
            terms = words + [word for phrase in terms for word in phrase.split()]
            rows = _retrieve(conn, terms, hints, scope)

        if not rows and scope:
            rows = _retrieve(conn, [], hints, scope)

    approx = _date(hints.get("approx_date"))
    sources = []
    for row in rows:
        text = row["text"]
        lower = text.lower()
        hits = {term.lower(): lower.find(term.lower()) for term in terms if term.lower() in lower}
        # Prefer specific product codes over a generic heading on long pages.
        anchor = max(hits, key=lambda t: (any(c.isdigit() for c in t), len(t)), default="")
        start = max(0, hits.get(anchor, 0) - 500)
        score = -row["rank"] + len(hits)
        if row["folder"] == hints.get("inferred_folder"):
            score += 0.4
        actual = _date(row["date"])
        if approx and actual:
            score += 1 / (1 + abs((actual - approx).days) / 180)
        sources.append(SearchSource(
            document_id=row["document_id"], filename=row["filename"], folder=row["folder"],
            page=row["page_number"], snippet=text[start:start + 1600], score=score,
        ))
    return sorted(sources, key=lambda source: source.score, reverse=True)[:6]
