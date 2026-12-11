"""Offline round trips with real files, SQLite, and a mocked local model."""

import base64
import hashlib
import json
from io import BytesIO
from pathlib import Path
from unittest.mock import Mock
from zipfile import ZipFile

import pytest
from pypdf import PdfWriter

from backend import config, local_ai, schemas, services
from .test_backend_acceptance import ANALYSIS, META, ask, client, confirm, error, pdf, result

DATA = Path(__file__).resolve().parents[1] / "testdata"
INVOICES = [row for row in json.loads((DATA / "expected.json").read_text("utf-8"))["documents"]
            if row["file"].startswith(("xml/", "pdf_xml/"))]

# One-pixel PNG and JPEG. The quality checker and text recognition are upstream.
PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR42mNgAAAAAgAB5Sfe/AAAAABJRU5ErkJggg=="
)
JPEG = base64.b64decode(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwg"
    "JC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAA"
    "AAAACP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AP7//2Q=="
)


def file_and_find(client, draft, term, page, mime):
    assert not result(client.get("/api/documents"))["documents"]
    filed = result(confirm(client, draft["upload_id"], draft["suggested_filename"]))
    [doc] = result(client.get("/api/documents?folder=Invoices"))["documents"]
    assert doc["document_id"] == filed["document_id"]
    assert result(client.get("/api/folders"))["total_documents"] == 1
    download = client.get(doc["file_url"])
    assert download.headers["content-type"] == mime
    assert hashlib.sha256(download.content).hexdigest() == filed["sha256"] == doc["sha256"]
    [source] = ask(client, f"Find {term}", {"keywords": [term]})["sources"]
    assert source["document_id"] == filed["document_id"]
    assert source["page"] == page and term in source["snippet"]
    saved = services.get_document_analysis(filed["document_id"]).result
    assert saved.model_dump() == draft
    return download


@pytest.mark.parametrize("invoice", INVOICES, ids=lambda item: item["file"])
def test_einvoice_round_trip(client, invoice):
    path = DATA / invoice["file"]
    mime = "application/xml" if path.suffix == ".xml" else "application/pdf"
    raw = path.read_bytes()
    draft = result(client.post("/api/documents/analyze", files={"file": (path.name, raw, mime)}))
    local_ai.chat_json.assert_not_called()
    for key in ("doc_type", "sender", "date", "amount", "currency", "invoice_number",
                "net_amount", "vat_amount", "gross_amount"):
        assert draft[key] == invoice[key]
    assert draft["quality"]["math_ok"] is True
    assert draft["suggested_filename"].endswith(path.suffix)
    assert draft["suggested_folder"] == invoice["folder"]
    model = invoice["key_terms"][0]
    assert any(model in item for item in draft["items"])
    if path.suffix == ".xml":
        error(confirm(client, draft["upload_id"], "wrong.pdf"), "invalid_input")
    download = file_and_find(client, draft, model, 1, mime)
    assert download.content == raw
    if path.suffix == ".xml":
        assert download.headers["content-disposition"].startswith("attachment")
        assert download.headers["x-content-type-options"] == "nosniff"


@pytest.mark.parametrize("encoding", ["utf-8", "utf-16"])
def test_reject_invoice_dtd(client, encoding):
    xml = """<!DOCTYPE Invoice [<!ENTITY x "untrusted">]>
    <Invoice><ID>&x;</ID><LegalMonetaryTotal><TaxInclusiveAmount>1</TaxInclusiveAmount>
    </LegalMonetaryTotal></Invoice>"""
    response = client.post("/api/documents/analyze", files={"file": ("bad.xml", xml.encode(encoding))})
    assert response.status_code == 422
    error(response, "invalid_input")
    assert not list((config.ARCHIVE_DIR / "_inbox").glob("*"))
    local_ai.chat_json.assert_not_called()


def test_non_invoice_attachment_cannot_make_scan_fileable(client):
    writer = PdfWriter(clone_from=BytesIO(pdf("image")))
    writer.add_attachment("factur-x.xml", b"<metadata/>")
    out = BytesIO()
    writer.write(out)
    response = client.post("/api/documents/analyze", files={"file": ("scan.pdf", out.getvalue())})
    assert response.status_code == 422
    error(response, "invalid_input")
    local_ai.chat_json.assert_not_called()


def check(page, status="green"):
    return {"page_number": page, "status": status, "issues": [] if status == "green" else ["blur"],
            "metrics": {"laplacian_variance": 12.4}}


@pytest.fixture
def photos(tmp_path, monkeypatch):
    paths = [tmp_path / "front.png", tmp_path / "back.jpg"]
    for path, data in zip(paths, (PNG, JPEG)):
        path.write_bytes(data)
    monkeypatch.setattr(local_ai, "vision_json", Mock(return_value=(ANALYSIS | {
        "page_texts": ["Shop RT993"], "net_amount": 100, "vat_amount": 19, "gross_amount": 119,
    }, META)))
    return paths


@pytest.mark.parametrize(("index", "status", "mime"), [(0, "green", "image/png"), (1, "yellow", "image/jpeg")])
def test_prechecked_image(client, photos, index, status, mime):
    page = photos[index]
    checks = [check(1, status)]
    response = services.analyze_images([page], checks)
    draft = response.result.model_dump()
    assert draft["quality"]["status"] == status
    assert draft["quality"]["image_checks"] == checks
    assert bool(response.warnings) == (status == "yellow")
    assert draft["suggested_filename"].endswith(page.suffix)
    assert file_and_find(client, draft, "RT993", 1, mime).content == page.read_bytes()


def test_grouped_images_preserve_order_originals_and_quality(client, photos):
    local_ai.vision_json.return_value[0]["page_texts"] = ["Sender: Shop", "Total TX997 119 EUR"]
    draft = services.analyze_images(photos, [check(1), check(2)]).result.model_dump()
    local_ai.vision_json.assert_called_once()
    assert draft["quality"]["missing_fields"] == [] and draft["quality"]["math_ok"] is True
    assert draft["page_sha256"] == [hashlib.sha256(data).hexdigest() for data in (PNG, JPEG)]
    download = file_and_find(client, draft, "TX997", 2, "application/zip")
    with ZipFile(BytesIO(download.content)) as archive:
        assert archive.namelist() == ["page-001.png", "page-002.jpg"]
        assert [archive.read(name) for name in archive.namelist()] == [PNG, JPEG]


@pytest.mark.parametrize(("checks", "exc"), [
    ([check(1), check(2, "red")], schemas.NotFileableError),
    ([check(1)], schemas.InvalidInputError),
    ([check(2), check(1)], schemas.InvalidInputError),
    ([check(1), check(2) | {"metrics": {"blur": float("nan")}}], schemas.InvalidInputError),
])
def test_invalid_or_red_group_never_reaches_model_or_inbox(client, photos, checks, exc):
    with pytest.raises(exc):
        services.analyze_images(photos, checks)
    local_ai.vision_json.assert_not_called()
    assert not list((config.ARCHIVE_DIR / "_inbox").glob("*"))
    assert not result(client.get("/api/documents"))["documents"]


def test_incomplete_vision_output_never_staged(client, photos):
    with pytest.raises(schemas.InvalidModelResponseError):
        services.analyze_images(photos, [check(1), check(2)])
    assert not list((config.ARCHIVE_DIR / "_inbox").glob("*"))


def test_vision_uses_inline_originals_in_order(client):
    local_ai.vision_json("Read the pages", [PNG, JPEG])
    parts = local_ai.chat_json.call_args.args[1]
    urls = [part["image_url"]["url"] for part in parts if part["type"] == "image_url"]
    assert urls == [f"data:image/{mime};base64,{base64.b64encode(data).decode('ascii')}"
                    for mime, data in (("png", PNG), ("jpeg", JPEG))]
