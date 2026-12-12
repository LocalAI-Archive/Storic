"""Desktop operations shared by FastAPI and direct Python callers."""

import json
import math
import re
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path, PureWindowsPath
from uuid import uuid4

from pydantic import ValidationError

from . import db, evidence, local_ai, pdf_extract, quality_checked, storage, xml_extract
from . import prompts_default as prompts
from .schemas import (
    ALLOWED_FOLDERS, DOC_TYPE_TO_FOLDER, DocumentAnalysis, DocumentItem, DocumentList,
    DocumentQuality, FiledDocument, FileError, FolderCount, FolderOverview, HealthStatus,
    InvalidInputError, InvalidModelResponseError, Response, SearchAnswer,
)


def get_health() -> Response[HealthStatus]:
    return Response(result=local_ai.check_health())


_NUMBER = re.compile(r"-?\d+(?:[.,]\d+)?")


def _number(value) -> float | None:
    """A model amount as a finite number, or None. "12,50" and "12.50" both count; anything else
    (thousands separators, currency signs, words) is dropped instead of failing the analysis."""
    if isinstance(value, bool):
        return None
    try:
        if isinstance(value, (int, float)):
            number = float(value)
        elif isinstance(value, str) and _NUMBER.fullmatch(value.strip()):
            number = float(value.strip().replace(",", "."))
        else:
            return None
    except OverflowError:
        return None
    return number if math.isfinite(number) else None


def _confidence(value) -> float:
    """A missing or out-of-range confidence sends the document to review instead of failing it."""
    number = _number(value)
    return number if number is not None and 0 <= number <= 1 else 0.5


def _quality(fields: dict, checks=None, pages=None) -> DocumentQuality:
    missing = []
    if fields["doc_type"] in ("invoice", "receipt"):
        missing = [k for k in ("sender", "date", "amount", "currency")
                   if fields.get(k) is None or not str(fields[k]).strip()]
    math_ok = None
    totals = [fields.get(k) for k in ("net_amount", "vat_amount", "gross_amount")]
    if all(value is not None for value in totals):
        net, vat, gross = (Decimal(str(value)) for value in totals)
        # Printed shipping, fees and surcharges (positive) or discounts and credits (negative)
        # sit between subtotal and total; a missing or malformed list counts as none.
        extras = fields.get("other_charges")
        extras = [Decimal(str(v)) for v in extras if isinstance(v, (int, float)) and not isinstance(v, bool)] \
            if isinstance(extras, list) else []
        if all(n.is_finite() for n in (net, vat, gross, *extras)):
            math_ok = abs(net + vat + sum(extras, Decimal(0)) - gross) <= Decimal("0.02")
    matches = evidence.check_fields(fields, pages) if pages else None
    issues = []
    if missing:
        issues.append("Missing: " + ", ".join(missing) + ".")
    if matches is not None:
        # Field matches stay visible in the preview, but a value printed in another format
        # (US date, "$" instead of USD) is not a reason to stop the document: the test set
        # showed this flagged correct invoices far more often than wrong ones.
        if not matches and not missing:
            issues.append("No extracted fields could be checked against the PDF.")
        if fields["suggested_folder"] != DOC_TYPE_TO_FOLDER[fields["doc_type"]] and fields["doc_type"] not in ("other", "letter"):
            issues.append("The folder and document type disagree.")
    if math_ok is False:
        issues.append("The invoice totals do not add up.")
    if any(c.status == "yellow" for c in checks or []):
        issues.append("Check image quality.")
    return DocumentQuality(status="yellow" if issues else "green", image_checks=checks,
                           field_matches=matches, missing_fields=missing, math_ok=math_ok,
                           message=" ".join(issues) or None)


def analyze_document(path: Path, original_filename: str | None = None) -> Response[DocumentAnalysis]:
    try:
        with path.open("rb") as stream:
            data = stream.read(pdf_extract.MAX_BYTES + 1)
    except OSError:
        raise FileError() from None
    return analyze_bytes(data, original_filename or path.name)


_UNSUPPORTED_IMAGES = {".heic", ".heif", ".webp", ".avif", ".gif", ".bmp", ".tif", ".tiff"}


def analyze_bytes(data: bytes, filename: str) -> Response[DocumentAnalysis]:
    name = PureWindowsPath(filename).name
    if name.lower().endswith(".xml"):
        fields, text = xml_extract.extract(data)
        return _stage(data, name, {1: text}, [], fields)
    if Path(name).suffix.lower() in _UNSUPPORTED_IMAGES and not quality_checked.image_suffix(data):
        raise InvalidInputError("Choose a JPEG or PNG photo. HEIC, WebP and other formats are not supported yet.")
    if quality_checked.image_suffix(data):
        # Photos from the phone camera or gallery: the server checks them itself.
        return _stage(*quality_checked.analyze_upload(data, name))
    pages, warnings, fields = pdf_extract.extract_document(data, name)
    if fields is not None:
        return _stage(data, name, pages, warnings, fields)
    # Keep room for the reply on the demo laptop's 6k context. Index every page.
    text = "\n".join(f"[Page {n}] {page}" for n, page in pages.items())
    if len(text) > 10000:
        text = text[:7000] + "\n[...]\n" + text[-3000:]
        warnings.append("Preview uses excerpts. All readable pages will be indexed.")
    example = db.filing_example(next(iter(pages.values())))
    if example:
        text = json.dumps({"local_example": example, "document": text}, ensure_ascii=False)
    fields, meta = local_ai.chat_json(prompts.ANALYZE, text)
    return _stage(data, name, pages, warnings, fields, meta, text_pdf=True)


def analyze_images(paths: list[Path], checks: list[dict]) -> Response[DocumentAnalysis]:
    """Internal handoff only. Never accept unverified quality claims from HTTP."""
    return _stage(*quality_checked.analyze(paths, checks))


_FOLDER_BY_LOWER = {folder.lower(): folder for folder in ALLOWED_FOLDERS}


def _normalize_date(value) -> str | None:
    if not isinstance(value, str):
        return None
    text = value.strip()
    if not text:
        return None
    try:
        return date.fromisoformat(text).isoformat()
    except ValueError:
        pass
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}[T ].*", text):
        try:
            return date.fromisoformat(text[:10]).isoformat()
        except ValueError:
            return None
    match = re.fullmatch(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", text)
    if match:
        day, month, year = (int(part) for part in match.groups())
        try:
            return date(year, month, day).isoformat()
        except ValueError:
            return None
    match = re.fullmatch(r"(\d{4})([-/.])(\d{1,2})\2(\d{1,2})", text)
    if match:
        year, _, month, day = match.groups()
        try:
            return date(int(year), int(month), int(day)).isoformat()
        except ValueError:
            return None
    return None


def _normalize_folder(value, doc_type: str) -> str:
    if value is None:
        return DOC_TYPE_TO_FOLDER[doc_type]
    if isinstance(value, str):
        cleaned = value.strip()
        if not cleaned:
            return DOC_TYPE_TO_FOLDER[doc_type]
        return _FOLDER_BY_LOWER.get(cleaned.lower(), "Other")
    return "Other"


def _filename_part(value, *, subject=False):
    if not isinstance(value, str):
        return ""
    words = re.findall(r"[^\W_]+", value)
    if subject:
        categories = {"invoice", "receipt", "contract", "terms", "letter", "other",
                      "rechnung", "quittung", "vertrag", "brief", "beleg", "pdf"}
        words = [word for word in words if word.casefold() not in categories][:4]
    # Bound each component separately so a long sender cannot erase the subject.
    return "".join(w[:1].upper() + w[1:] for w in words).encode()[:80].decode(errors="ignore")


def _suggest_filename(fields, suffix):
    stamp = (fields["date"] or "Undated").replace("-", "_")
    company = _filename_part(fields.get("sender")) or "Unknown"
    items = fields.get("items")
    candidates = (fields.get("short_slug"), items[0] if isinstance(items, list) and items else None,
                  fields.get("title"), fields.get("invoice_number"))
    for value in candidates:
        slug = _filename_part(value, subject=True)
        if slug and slug.casefold() not in {company.casefold(), fields["doc_type"]}:
            break
    else:
        slug = "Document"
    return storage.sanitize_filename(f"{stamp}_{company}_{slug}", suffix)


def _stage(data, name, pages, warnings, fields, meta=None, checks=None, *, text_pdf=False):
    suffix = Path(name).suffix.lower()
    fields = fields.copy()
    if not checks:
        fields.pop("page_sha256", None)
    try:
        kind = str(fields.get("doc_type")).lower().strip()
        fields["doc_type"] = kind if kind in DOC_TYPE_TO_FOLDER else "other"
        fields["suggested_folder"] = _normalize_folder(fields.get("suggested_folder"), fields["doc_type"])
        fields["date"] = _normalize_date(fields.get("date"))
        for key in ("amount", "net_amount", "vat_amount", "gross_amount"):
            if key in fields:
                fields[key] = _number(fields[key])
        fields["confidence"] = _confidence(fields.get("confidence"))
        suggested = _suggest_filename(fields, suffix)
        fields.update(upload_id="upl_" + uuid4().hex, original_filename=name,
                      suggested_filename=suggested, quality=_quality(fields, checks, pages if text_pdf else None))
        if text_pdf:
            for key in ("net_amount", "vat_amount", "gross_amount", "invoice_number"):
                fields.pop(key, None)
        analysis = DocumentAnalysis.model_validate(fields)
    except (ValidationError, InvalidOperation, TypeError, AttributeError) as exc:
        raise InvalidModelResponseError() from exc
    if analysis.quality.message:
        warnings.append(analysis.quality.message)
    if analysis.confidence < 0.6:
        warnings.append("Low confidence. Review the filename and folder before filing.")
    db.stage(data, analysis, warnings, pages)
    return Response(result=analysis, warnings=warnings, meta=meta)


def file_document(upload_id: str, filename: str, folder: str) -> Response[FiledDocument]:
    return Response(result=db.file_document(upload_id, filename, folder))


def edit_document(document_id: str, filename: str, folder: str) -> Response[DocumentItem]:
    return Response(result=db.edit_document(document_id, filename, folder))


def list_folders() -> Response[FolderOverview]:
    counts = db.folder_counts()
    folders = [FolderCount(name=f, count=counts.get(f, 0)) for f in ALLOWED_FOLDERS]
    return Response(result=FolderOverview(total_documents=sum(counts.values()), folders=folders))


def list_documents(folder: str | None = None) -> Response[DocumentList]:
    return Response(result=DocumentList(documents=db.list_documents(folder)))


def get_document_analysis(document_id: str) -> Response[DocumentAnalysis]:
    return Response(result=db.get_document_analysis(document_id))


def get_document_file(document_id: str) -> tuple[Path, str]:
    return db.get_document_file(document_id)


def ask_archive(question: str, *, previous_question=None, previous_document_ids=None,
                document_id=None) -> Response[SearchAnswer]:
    question = question.strip()
    if not question:
        raise InvalidInputError("Enter a question.")
    query_data = {"today": date.today().isoformat(), "question": question}
    if previous_question and not document_id:
        query_data["previous_question"] = previous_question
    query = json.dumps(query_data, ensure_ascii=False)
    try:
        hints, meta = local_ai.chat_json(prompts.KEYWORDS, query)
    except InvalidModelResponseError:
        hints, meta = {}, None
    follow_up = previous_question and not document_id and hints.get("follow_up") is True
    scope = [document_id] if document_id else previous_document_ids if follow_up else None
    hits = db.search(question, hints, scope)
    if not hits:
        return Response(result=SearchAnswer(answer="I couldn't find a matching document.",
                                            sources=[]), meta=meta)
    refs = {f"P{i}": hit for i, hit in enumerate(hits[:6], 1)}
    passages = [dict(ref_id=key, filename=hit.filename, page=hit.page, text=hit.snippet)
                for key, hit in refs.items()]
    payload = {"question": question, "passages": passages}
    if follow_up:
        payload["previous_question"] = previous_question
    prompt = json.dumps(payload, ensure_ascii=False)
    result, meta = local_ai.chat_json(prompts.ANSWER, prompt)
    status, answer, cited = (result.get(k) for k in ("status", "answer", "cited_refs"))
    sources = []
    if isinstance(cited, list) and status == "answered":
        for key in cited:
            if isinstance(key, str):
                hit = refs.get(key[1:-1] if key.startswith("[") and key.endswith("]") else key)
                if hit and hit not in sources:
                    sources.append(hit)
    if status == "ambiguous":
        if not isinstance(answer, str) or "?" not in answer:
            answer = "Which seller, purchase date or model did you mean?"
    elif not sources or not isinstance(answer, str) or not answer.strip():
        answer, sources = "I couldn't find enough evidence in the retrieved pages.", []
    return Response(result=SearchAnswer(answer=answer, sources=sources), meta=meta)
