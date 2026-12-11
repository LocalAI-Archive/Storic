"""Small, archive-local filing examples. Never put past page text in a prompt."""
import re
from pathlib import Path


_KINDS = {
    "invoice": r"\b(?:\w*rechnung|invoice)\b",
    "receipt": r"\b(?:quittung|kassenbon|receipt)\b",
    "insurance": r"\b(?:\w*versicherungsschein|versicherungspolice|insurance policy)\b",
    "contract": r"\b(?:\w*vertrag|contract|agreement)\b",
    "bank": r"\b(?:kontoauszug|bank statement)\b",
    "tax": r"\b(?:\w*steuerbescheid|tax assessment)\b",
}


def _kind(text):
    # The heading is more informative than incidental mentions in the footer.
    matches = [(m.start(), kind) for kind, pattern in _KINDS.items()
               if (m := re.search(pattern, text[:1200], re.I))]
    return min(matches)[1] if matches else None


def _words(text):
    return " ".join(re.findall(r"[^\W_]+", text.casefold()))


def remember(conn, document_id, analysis, filename, folder, first_page):
    suggested = analysis["suggested_filename"]
    if filename == suggested and folder == analysis["suggested_folder"]:
        conn.execute("DELETE FROM filing_examples WHERE document_id=?", (document_id,))
        return
    sender = _words(analysis.get("sender") or "")
    kind = _kind(first_page)
    if not kind or len(sender) < 3 or len(sender) > 80 or f" {sender} " not in f" {_words(first_page)} ":
        return
    # Only reuse a changed subject. Never propagate dates, paths or dedup suffixes.
    prefix, _, subject = Path(suggested).stem.rpartition("_")
    stem = Path(filename).stem
    slug = stem.removeprefix(prefix + "_")
    if slug == subject or not re.fullmatch(r"[^\W\d_]{3,48}", slug):
        slug = None
    if (subject.casefold() in {"document", "unknown", "purchase"} or len(subject) < 4
            or subject.casefold() not in _words(first_page).replace(" ", "")):
        subject = None
        slug = None
    target = folder if folder != analysis["suggested_folder"] else None
    conn.execute("DELETE FROM filing_examples WHERE document_id=?", (document_id,))
    if target or slug:
        conn.execute("""
            INSERT INTO filing_examples(document_id,sender,kind,subject,folder,slug)
            VALUES (?,?,?,?,?,?)
        """, (document_id, sender, kind, subject, target, slug))


def lookup(conn, first_page):
    kind = _kind(first_page)
    if not kind:
        return None
    words = " " + _words(first_page) + " "
    for row in conn.execute("""
        SELECT sender,subject,folder,slug FROM filing_examples
        WHERE kind=? ORDER BY rowid DESC LIMIT 200
    """, (kind,)):
        if f" {row['sender']} " not in words:
            continue
        subject = row["subject"]
        if subject and subject.casefold() not in words.replace(" ", ""):
            continue
        example = {"sender": row["sender"], "kind": kind}
        if row["folder"]:
            example["suggested_folder"] = row["folder"]
        if row["slug"] and subject:
            example.update(subject=subject, short_slug=row["slug"])
        if len(example) > 2:
            return example
    return None
