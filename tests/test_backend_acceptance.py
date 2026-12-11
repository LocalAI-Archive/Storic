"""Exercise the desktop API with real PDF extraction, files and SQLite."""

import hashlib
import json
import sqlite3
from contextlib import closing
from datetime import date, timedelta
from io import BytesIO
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from backend import config, db, local_ai, schemas
from backend.api import app

ANALYSIS = {
    "doc_type": "invoice", "title": "Purchase", "sender": "Shop",
    "amount": 119, "currency": "EUR", "date": "2025-03-14", "items": [],
    "summary": "Purchase from Shop", "language": "de", "confidence": 0.9,
    "suggested_filename": "2025_03_14_Shop_Purchase.pdf",
    "suggested_folder": "Invoices", "reason": "Billed purchase",
}
META = schemas.ResponseMeta(model="test", device="CPU", duration_s=0.1, tokens_per_s=10)
ANSWER = {"status": "answered", "answer": "Found it.", "cited_refs": ["P1"]}


def pdf(*pages, encrypted=False):
    writer = PdfWriter()
    for text in pages:
        page = writer.add_blank_page(width=400, height=400)
        if not text:
            continue
        stream = DecodedStreamObject()
        if text == "image":
            stream.set_data(b"q 50 0 0 50 0 0 cm BI /W 1 /H 1 /CS /G /BPC 8 ID \x80 EI Q")
        else:
            font = DictionaryObject({
                NameObject("/Type"): NameObject("/Font"),
                NameObject("/Subtype"): NameObject("/Type1"),
                NameObject("/BaseFont"): NameObject("/Helvetica"),
            })
            page["/Resources"][NameObject("/Font")] = DictionaryObject({NameObject("/F1"): font})
            stream.set_data(f"BT /F1 12 Tf 10 200 Td ({text}) Tj ET".encode())
        page.replace_contents(stream)
    if encrypted:
        writer.encrypt("locked")
    output = BytesIO()
    writer.write(output)
    return output.getvalue()


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "ARCHIVE_DIR", tmp_path / "archive")
    monkeypatch.setattr(local_ai, "chat_json", Mock(return_value=(ANALYSIS.copy(), META)))
    base = f"http://{config.BACKEND_HOST}:{config.BACKEND_PORT}"
    with TestClient(app, base_url=base, headers={"Origin": config.CORS_ORIGINS[0]}) as api:
        yield api


def result(response):
    assert response.status_code == 200, response.text
    data = response.json()
    assert set(data) == {"ok", "result", "warnings", "meta", "error"}
    assert data["ok"] is True and data["error"] is None
    return data["result"]


def error(response, code):
    assert response.status_code >= 400, response.text
    data = response.json()
    assert set(data) == {"ok", "result", "warnings", "meta", "error"}
    assert data["ok"] is False and data["result"] is None
    assert data["error"]["code"] == code and data["error"]["message"]
    assert str(config.ARCHIVE_DIR) not in str(data)
    return data["error"]["message"]


def upload(client, data, name="test.pdf"):
    return client.post("/api/documents/analyze", files={"file": (name, data, "application/pdf")})


def preview(client, *pages, **fields):
    local_ai.chat_json.return_value = (ANALYSIS | fields, META)
    return result(upload(client, pdf(*pages)))["upload_id"]


def confirm(client, upload_id, filename="purchase.pdf", folder="Invoices"):
    return client.post("/api/documents/file", json={
        "upload_id": upload_id, "filename": filename, "folder": folder,
    })


def ask(client, question, hints, answer=ANSWER):
    local_ai.chat_json.reset_mock()
    keywords = hints if isinstance(hints, Exception) else (hints, META)
    local_ai.chat_json.side_effect = [keywords, (answer, META)]
    return result(client.post("/api/ask", json={"question": question}))


def index():
    return closing(sqlite3.connect(config.ARCHIVE_DIR / ".attic" / "index.db"))


@pytest.mark.parametrize("data", [b"%PDF-not valid", pdf("image"), pdf("locked", encrypted=True)],
                         ids=["corrupt", "image-only", "encrypted"])
def test_unreadable_pdf(client, data):
    response = upload(client, data)
    assert response.status_code == 422
    assert error(response, "invalid_input") == (
        "Storic couldn't read this PDF. Upload an unlocked PDF with selectable text."
    )
    local_ai.chat_json.assert_not_called()
    assert not list((config.ARCHIVE_DIR / "_inbox").glob("*"))
    assert not result(client.get("/api/documents"))["documents"]
    with index() as conn:
        for table in ("uploads", "documents", "document_pages", "pages_fts"):
            assert conn.execute(f"SELECT count(*) FROM {table}").fetchone() == (0,)


@pytest.mark.parametrize("confidence", [0.2, 0.95])
def test_preview_confirmation_and_stream(client, confidence):
    data = pdf("", "Rechnung Waschmaschine WGG14400")
    local_ai.chat_json.return_value = (ANALYSIS | {"confidence": confidence}, META)
    response = upload(client, data)
    draft = result(response)
    assert draft["confidence"] == confidence
    assert draft["original_filename"] == "test.pdf"
    assert any("1" in warning for warning in response.json()["warnings"])
    assert not result(client.get("/api/documents"))["documents"]
    staged = config.ARCHIVE_DIR / "_inbox" / (draft["upload_id"] + ".pdf")
    assert staged.read_bytes() == data

    filed = result(confirm(client, draft["upload_id"], "edited.pdf", "Taxes"))
    assert filed["folder"] == "Taxes" and filed["filename"] == "edited.pdf"
    assert filed["indexed"] and filed["sha256"] == hashlib.sha256(data).hexdigest()
    assert not staged.exists()
    assert result(confirm(client, draft["upload_id"])) == filed
    assert result(client.get("/api/documents?folder=Invoices"))["documents"] == []
    [item] = result(client.get("/api/documents?folder=Taxes"))["documents"]
    assert item["file_url"] == f"/api/documents/{filed['document_id']}/file"
    original = client.get(item["file_url"])
    assert original.headers["content-type"] == "application/pdf"
    assert original.content == data

    answer = ask(client, "Find WGG14400", {"keywords": ["WGG14400"], "inferred_folder": "Invoices"})
    [source] = answer["sources"]
    assert source["page"] == 2 and "WGG14400" in source["snippet"]
    for key in ("filename", "folder", "document_id"):
        assert source[key] == filed[key]


@pytest.mark.parametrize(("fields", "missing", "math_ok", "status"), [
    ({"sender": None, "currency": None}, ["sender", "currency"], None, "yellow"),
    ({"doc_type": "letter", "amount": None, "date": None}, [], None, "green"),
    ({"net_amount": 100, "vat_amount": 19, "gross_amount": 119.02}, [], True, "green"),
    ({"net_amount": 100, "vat_amount": 19, "gross_amount": 120}, [], False, "yellow"),
    # Shipping and a discount between subtotal and total are part of the sum.
    ({"net_amount": 100, "vat_amount": 19, "gross_amount": 124,
      "other_charges": [10, -5]}, [], True, "green"),
    ({"net_amount": 100, "vat_amount": 19, "gross_amount": 150,
      "other_charges": [10]}, [], False, "yellow"),
    ({"net_amount": 100, "vat_amount": 19, "gross_amount": 119,
      "other_charges": "shipping"}, [], True, "green"),
])
def test_quality(client, fields, missing, math_ok, status):
    local_ai.chat_json.return_value = (ANALYSIS | fields, META)
    quality = result(upload(client, pdf("Shop 14.03.2025 119,00 EUR")))["quality"]
    assert quality["missing_fields"] == missing
    assert quality["image_checks"] is None and quality["math_ok"] is math_ok
    assert quality["status"] == status


def test_filing_eligibility(client):
    upload_id = preview(client, "Draft")
    with index() as conn:
        conn.execute("UPDATE uploads SET status='ineligible'")
        conn.commit()
    for key in (upload_id, "upl_unknown"):
        response = confirm(client, key)
        assert response.status_code == 409
        error(response, "not_fileable")


def test_collisions_and_order(client):
    ids = []
    for suffix in ("", "_2", "_3"):
        original = pdf("Text" + suffix)
        draft = result(upload(client, original))
        filed = result(confirm(client, draft["upload_id"]))
        assert filed["filename"] == f"purchase{suffix}.pdf"
        ids.append(filed["document_id"])
    docs = result(client.get("/api/documents"))["documents"]
    assert [doc["document_id"] for doc in docs] == ids[::-1]
    for doc in docs:
        assert hashlib.sha256(client.get(doc["file_url"]).content).hexdigest() == doc["sha256"]
    folders = result(client.get("/api/folders"))
    assert folders["total_documents"] == 3
    assert [f["name"] for f in folders["folders"]] == [
        "Invoices", "Contracts", "Insurance", "Bank", "Taxes", "Medical", "Other",
    ]
    assert [f["count"] for f in folders["folders"]] == [3, 0, 0, 0, 0, 0, 0]


def test_index_failure_is_retryable(client):
    key = preview(client, "Rechnung")
    with index() as conn:
        conn.execute("""CREATE TRIGGER reject_page BEFORE INSERT ON document_pages
                        BEGIN SELECT RAISE(ABORT, 'simulated index failure'); END""")
    error(confirm(client, key), "file_error")
    assert not result(client.get("/api/documents"))["documents"]
    assert not ask(client, "Rechnung", {"keywords": ["Rechnung"]})["sources"]
    with index() as conn:
        conn.execute("DROP TRIGGER reject_page")
    filed = result(confirm(client, key))
    assert filed["filename"] == "purchase.pdf"
    assert result(confirm(client, key)) == filed
    assert len(result(client.get("/api/documents"))["documents"]) == 1
    assert len(list((config.ARCHIVE_DIR / "Invoices").glob("*.pdf"))) == 1
    with index() as conn:
        assert conn.execute("SELECT count(*) FROM pages_fts").fetchone() == (1,)


@pytest.fixture
def archive(client):
    recent = (date.today() - timedelta(days=390)).isoformat()
    first = preview(client, "", "Rechnung Waschmaschine WGG14400", date=recent,
                    summary="Whitegoods")
    target = result(confirm(client, first, "first.pdf"))
    old = preview(client, "Rechnung Waschmaschine WGG12200", date="2016-01-03")
    result(confirm(client, old, "second.pdf"))
    other = preview(client, "Mietvertrag", doc_type="contract", summary="Lease")
    result(confirm(client, other, "lease.pdf", "Contracts"))
    return target


def test_bilingual_approximate_date_ranking(client, archive):
    answer = ask(client, "Which washing machine did I buy about a year ago?", {
        "keywords": ["washing machine", "Waschmaschine"], "inferred_folder": "Invoices",
        "approx_date": (date.today() - timedelta(days=365)).isoformat(),
    })
    [source] = answer["sources"]
    assert source["document_id"] == archive["document_id"]
    assert source["page"] == 2 and "WGG14400" in source["snippet"]
    passages = json.loads(local_ai.chat_json.call_args.args[1])["passages"]
    assert {p["filename"] for p in passages} == {"first.pdf", "second.pdf"}


@pytest.mark.parametrize(("question", "hints"), [
    ("Find invoices from 2001-01-01 to 2001-12-31",
     {"explicit_date_from": "2001-01-01", "explicit_date_to": "2001-12-31"}),
    ("Find Waschmaschine only in the Contracts folder", {"explicit_folder": "Contracts"}),
    ("Xylophone", {"keywords": ["Xylophone"]}),
])
def test_no_hits_after_broadening(client, archive, question, hints):
    reply = ask(client, question, {"keywords": ["Waschmaschine"]} | hints)
    assert reply["sources"] == [] and reply["answer"]
    assert local_ai.chat_json.call_count == 1


@pytest.mark.parametrize("hints", [
    {}, {"keywords": "bad shape"}, schemas.InvalidModelResponseError(),
    {"keywords": ['invalid " OR * NOT (mouse)']},
])
def test_original_question_fallback(client, archive, hints):
    [source] = ask(client, "Find WGG14400", hints)["sources"]
    assert source["document_id"] == archive["document_id"]


def test_phrase_broadening_and_summary_evidence(client, archive):
    reply = ask(client, "Which appliance?", {"keywords": ["Waschmaschine Turbo"]})
    assert "Waschmaschine" in reply["sources"][0]["snippet"]
    reply = ask(client, "Whitegoods", {"keywords": ["Whitegoods"]})
    [source] = reply["sources"]
    assert source["document_id"] == archive["document_id"]
    assert "WGG14400" in source["snippet"] and "Whitegoods" not in source["snippet"]


def test_ambiguous_search(client, archive):
    reply = ask(client, "Which washer?", {"keywords": ["Waschmaschine"]},
                {"status": "ambiguous", "answer": "Which date?", "cited_refs": ["P1"]})
    assert reply["sources"] == [] and "?" in reply["answer"]
    assert len(json.loads(local_ai.chat_json.call_args.args[1])["passages"]) == 2


@pytest.mark.parametrize(("status", "refs"), [
    ("insufficient_evidence", ["P1"]), ("answered", ["P999"]), ("answered", []),
])
def test_unsupported_answers(client, archive, status, refs):
    reply = ask(client, "Warranty on WGG14400?", {"keywords": ["WGG14400"]},
                {"status": status, "answer": "100 years", "cited_refs": refs})
    assert local_ai.chat_json.call_count == 2
    assert reply["sources"] == [] and "100 years" not in reply["answer"]


def test_search_failure(client, archive, monkeypatch):
    monkeypatch.setattr(db, "_retrieve", Mock(side_effect=sqlite3.OperationalError("private")))
    local_ai.chat_json.return_value = ({"keywords": ["Rechnung"]}, META)
    response = client.post("/api/ask", json={"question": "Rechnung"})
    assert response.status_code == 500
    assert "private" not in error(response, "search_error")


def test_health(client, monkeypatch):
    health = schemas.HealthStatus(host_label="Desktop · local", active_model="test", device="GPU")
    monkeypatch.setattr(local_ai, "check_health", Mock(return_value=health))
    assert result(client.get("/api/health")) == health.model_dump()
    local_ai.check_health.side_effect = schemas.ServerOfflineError()
    error(client.get("/api/health"), "server_offline")


def test_missing_index_is_an_error(client, archive):
    with index() as conn:
        conn.execute("DROP TABLE pages_fts")
    local_ai.chat_json.return_value = ({"keywords": ["Waschmaschine"]}, META)
    response = client.post("/api/ask", json={"question": "Find a washer"})
    assert response.status_code == 500
    error(response, "search_error")


def test_keyword_failure_preserves_explicit_range(client, archive):
    reply = ask(client, "Find WGG14400 from 2001-01-01 to 2001-12-31",
                schemas.InvalidModelResponseError())
    assert reply["sources"] == []
    assert local_ai.chat_json.call_count == 1


def test_unknown_category_and_unsafe_suggestion(client):
    local_ai.chat_json.return_value = (ANALYSIS | {
        "doc_type": "unknown", "suggested_folder": "../Other",
        "suggested_filename": "../archive.pdf",
    }, META)
    draft = result(upload(client, pdf("Uncategorized"), r"C:\private\test.pdf"))
    assert draft["original_filename"] == "test.pdf"
    assert draft["doc_type"] == "other" and draft["suggested_folder"] == "Other"
    assert draft["suggested_filename"] == "2025_03_14_Shop_Purchase.pdf"


def test_second_upload_uses_its_own_normalized_fields(client):
    local_ai.chat_json.return_value = (ANALYSIS, META)
    first = result(upload(client, pdf("Purchase")))
    result(confirm(client, first["upload_id"], first["suggested_filename"]))
    local_ai.chat_json.return_value = (ANALYSIS | {
        "date": "4.3.2026", "sender": "Müller & Partner", "doc_type": "letter",
        "title": "Brief: Hauptinteressensgruppe", "suggested_filename": "wrong.pdf",
    }, META)
    second = result(upload(client, pdf("Hauptinteressensgruppe")))
    assert second["suggested_filename"] == "2026_03_04_MüllerPartner_Hauptinteressensgruppe.pdf"


def test_filename_uses_subject_and_omits_category(client):
    local_ai.chat_json.return_value = (ANALYSIS | {
        "short_slug": "Rechnung / Waschmaschine WQ7742", "sender": "Nordbogen Technik",
    }, META)
    draft = result(upload(client, pdf("Waschmaschine")))
    assert draft["suggested_filename"] == "2025_03_14_NordbogenTechnik_WaschmaschineWQ7742.pdf"


@pytest.mark.parametrize(("raw_date", "expected"), [
    ("14.03.2025", "2025-03-14"),
    ("2025/03/14", "2025-03-14"),
    ("2025.3.4", "2025-03-04"),
    ("2025-3-4", "2025-03-04"),
    ("20250314", "2025-03-14"),
    ("2025-03-14T12:30:00Z", "2025-03-14"),
])
def test_date_normalization(client, raw_date, expected):
    local_ai.chat_json.return_value = (ANALYSIS | {"date": raw_date}, META)
    draft = result(upload(client, pdf("Invoice March 2025")))
    assert draft["date"] == expected
    if raw_date == "14.03.2025":
        filed = result(confirm(client, draft["upload_id"], "march.pdf", "Invoices"))
        reply = ask(client, "Find Invoice from 2025-03-01 to 2025-03-31", {
            "keywords": ["Invoice"],
            "explicit_date_from": "2025-03-01",
            "explicit_date_to": "2025-03-31",
        })
        [source] = reply["sources"]
        assert source["document_id"] == filed["document_id"]


@pytest.mark.parametrize("raw_date", ["March 2025", "2025-02-31", "unknown", 12345])
def test_invalid_date_marks_invoice_yellow(client, raw_date):
    local_ai.chat_json.return_value = (ANALYSIS | {"doc_type": "invoice", "date": raw_date}, META)
    draft = result(upload(client, pdf("Invoice missing valid date")))
    assert draft["date"] is None
    assert "date" in draft["quality"]["missing_fields"]
    assert draft["quality"]["status"] == "yellow"


@pytest.mark.parametrize(("doc_type", "suggested_folder", "expected"), [
    ("invoice", None, "Invoices"),
    ("contract", "   ", "Contracts"),
    ("invoice", " taxes ", "Taxes"),
    ("invoice", "NonExistent", "Other"),
])
def test_suggested_folder_fallback_and_matching(client, doc_type, suggested_folder, expected):
    local_ai.chat_json.return_value = (
        ANALYSIS | {"doc_type": doc_type, "suggested_folder": suggested_folder},
        META,
    )
    draft = result(upload(client, pdf("Folder test")))
    assert draft["suggested_folder"] == expected


def test_stale_inbox_cleanup_preserves_fresh_and_filed(client):
    stale_id = preview(client, "Stale draft")
    fresh_id = preview(client, "Fresh draft")
    filed_id = preview(client, "Filed invoice")
    filed = result(confirm(client, filed_id, "kept.pdf", "Invoices"))

    stale_file = config.ARCHIVE_DIR / "_inbox" / f"{stale_id}.pdf"
    fresh_file = config.ARCHIVE_DIR / "_inbox" / f"{fresh_id}.pdf"
    filed_file = config.ARCHIVE_DIR / "Invoices" / filed["filename"]
    assert stale_file.is_file() and fresh_file.is_file() and filed_file.is_file()

    with index() as conn:
        conn.execute(
            "UPDATE uploads SET created_at = datetime('now', '-25 hours') WHERE upload_id = ?",
            (stale_id,),
        )
        conn.execute(
            "UPDATE uploads SET created_at = datetime('now', '-48 hours') WHERE upload_id = ?",
            (filed_id,),
        )
        conn.commit()

    trigger_id = preview(client, "Trigger cleanup")
    assert (config.ARCHIVE_DIR / "_inbox" / f"{trigger_id}.pdf").is_file()

    assert not stale_file.exists()
    assert fresh_file.is_file()
    assert filed_file.is_file()

    with index() as conn:
        assert conn.execute("SELECT 1 FROM uploads WHERE upload_id = ?", (stale_id,)).fetchone() is None
        assert conn.execute("SELECT status FROM uploads WHERE upload_id = ?", (fresh_id,)).fetchone() == ("staged",)
        assert conn.execute("SELECT status FROM uploads WHERE upload_id = ?", (filed_id,)).fetchone() == ("filed",)

    [doc] = result(client.get("/api/documents"))["documents"]
    assert doc["document_id"] == filed["document_id"]
    assert result(confirm(client, filed_id, "kept.pdf", "Invoices")) == filed

@pytest.mark.parametrize(("total", "expected"), [(1234.56, True), (234.56, False)])
def test_pdf_evidence_overrides_high_model_certainty(client, total, expected):
    local_ai.chat_json.return_value = (ANALYSIS | {"confidence": 0.98, "amount": total}, META)
    quality = result(upload(client, pdf("Shop 14.03.2025 Total 1.234,56 EUR")))["quality"]
    assert quality["field_matches"] == dict(sender=True, date=True, amount=expected, currency=True)
    # A field missing from the PDF text is shown, but no longer blocks the document.
    assert quality["status"] == "green"


def test_follow_up_only_uses_cited_document_and_fresh_pages(client, archive):
    local_ai.chat_json.side_effect = [({"follow_up": True, "keywords": ["unmatched"]}, META),
                                     (ANSWER, META)]
    body = {"question": "What model was it?", "previous_question": "Find my washer",
            "previous_document_ids": [archive["document_id"]]}
    reply = result(client.post("/api/ask", json=body))
    assert [s["document_id"] for s in reply["sources"]] == body["previous_document_ids"]
    prompt = json.loads(local_ai.chat_json.call_args.args[1])
    assert prompt["previous_question"] == body["previous_question"]
    assert [p["filename"] for p in prompt["passages"]] == ["first.pdf"]


def test_new_topic_ignores_previous_document(client, archive):
    local_ai.chat_json.side_effect = [({"follow_up": False, "keywords": ["Mietvertrag"]}, META),
                                     (ANSWER, META)]
    body = {"question": "Find the lease", "previous_question": "Washer?",
            "previous_document_ids": [archive["document_id"]]}
    reply = result(client.post("/api/ask", json=body))
    assert reply["sources"][0]["filename"] == "lease.pdf"
    assert "previous_question" not in json.loads(local_ai.chat_json.call_args.args[1])


def test_explicit_document_respects_filters_and_context_limit(client, archive):
    local_ai.chat_json.return_value = ({"keywords": ["Waschmaschine"], "explicit_folder": "Contracts"}, META)
    body = {"question": "Only in Contracts", "document_id": archive["document_id"]}
    assert not result(client.post("/api/ask", json=body))["sources"]
    assert client.post("/api/ask", json=body | {"previous_question": "x"*601}).status_code == 422


def test_analysis_includes_contrasting_few_shot_examples(client):
    result(upload(client, pdf("Unrelated purchase")))
    system, text = local_ai.chat_json.call_args.args
    assert '"suggested_folder":"Invoices"' in system
    assert '"suggested_folder":"Contracts"' in system
    assert "Nordlicht Mobil" not in text
    assert local_ai.chat_json.call_count == 1


def test_review_correction_used_once_only_for_matching_uploads(client):
    key = preview(client, "Shop Rechnung Internet PRIVATE-OLD-DETAIL", short_slug="Internet",
                  suggested_folder="Contracts")
    result(confirm(client, key, "2025_03_14_Shop_Breitband.pdf", "Invoices"))
    local_ai.chat_json.reset_mock()
    result(upload(client, pdf("Shop Rechnung Internet March")))
    assert local_ai.chat_json.call_count == 1
    prompt = local_ai.chat_json.call_args.args[1]
    assert "PRIVATE-OLD-DETAIL" not in prompt
    assert json.loads(prompt)["local_example"] == {
        "sender": "shop", "kind": "invoice", "subject": "Internet",
        "short_slug": "Breitband", "suggested_folder": "Invoices"}
    for other in ("Shop Internetvertrag", "OtherShop Rechnung Internet", "Shop Rechnung Furniture"):
        result(upload(client, pdf(other)))
        assert "local_example" not in local_ai.chat_json.call_args.args[1]


def test_filed_edit_updates_index_original_and_local_example(client):
    data = pdf("Shop Rechnung Internet 14.03.2025 119 EUR")
    local_ai.chat_json.return_value = (ANALYSIS | {"short_slug": "Internet"}, META)
    draft = result(upload(client, data))
    filed = result(confirm(client, draft["upload_id"], draft["suggested_filename"]))
    url = "/api/documents/" + filed["document_id"]
    assert client.options(url, headers={"Access-Control-Request-Method": "PATCH"}).status_code == 200
    edit = {"filename": "2025_03_14_Shop_Breitband.pdf", "folder": "Bank"}
    updated = result(client.patch(url, json=edit))
    assert updated["document_id"] == filed["document_id"]
    assert updated["sha256"] == filed["sha256"]
    assert not (config.ARCHIVE_DIR / "Invoices" / filed["filename"]).exists()
    assert client.get(updated["file_url"]).content == data
    assert result(client.patch(url, json=edit)) == updated
    assert db.search("Breitband", {"explicit_folder": "Bank"})[0].filename == edit["filename"]
    assert db.filing_example("Shop Rechnung Internet")["short_slug"] == "Breitband"
    result(client.patch(url, json={"filename": filed["filename"], "folder": filed["folder"]}))
    assert db.filing_example("Shop Rechnung Internet") is None


def test_edit_failure_keeps_original_and_does_not_learn(client):
    key = preview(client, "Shop Rechnung Internet", short_slug="Internet")
    filed = result(confirm(client, key, "2025_03_14_Shop_Internet.pdf"))
    url = "/api/documents/" + filed["document_id"]
    for name in ("../escape.pdf", "unsafe.xml"):
        error(client.patch(url, json={"filename": name, "folder": "Other"}), "invalid_input")
    with index() as conn:
        conn.execute("DROP TABLE pages_fts")
    error(client.patch(url, json={"filename": "Edited.pdf", "folder": "Bank"}), "file_error")
    assert client.get(url + "/file").status_code == 200
    assert not (config.ARCHIVE_DIR / "Bank" / "Edited.pdf").exists()
    assert db.filing_example("Shop Rechnung Internet") is None


def test_automatic_collision_does_not_create_preference(client):
    for _ in range(2):
        key = preview(client, "Shop Rechnung Internet", short_slug="Internet")
        result(confirm(client, key, "2025_03_14_Shop_Internet.pdf"))
    assert db.filing_example("Shop Rechnung Internet") is None


@pytest.mark.parametrize(("text", "fields", "expected"), [
    ("Date: 03/12/2024 TOTAL $372.49", {"date": "2024-03-12", "amount": 372.49, "currency": "USD"},
     dict(date=True, amount=True, currency=True)),
    ("Date: 6 July 2026 TOTAL N$ 57,776.37", {"date": "2026-07-06", "amount": 57776.37, "currency": "NAD"},
     dict(date=True, amount=True, currency=True)),
    ("Invoice date March 12, 2024 TOTAL R 43 126,25", {"date": "2024-03-12", "amount": 43126.25, "currency": "ZAR"},
     dict(date=True, amount=True, currency=True)),
    ("Datum 12. März 2024 Gesamt 6.702,90 €", {"date": "2024-03-12", "amount": 6702.9, "currency": "EUR"},
     dict(date=True, amount=True, currency=True)),
    ("TOTAL CREDIT R -17 511,94 on 2025/03/24", {"date": "2025-03-24", "amount": 17511.94, "currency": "ZAR"},
     dict(date=True, amount=True, currency=True)),
    ("Date: 03/12/2024 TOTAL $372.49", {"date": "2024-12-04", "amount": 372.5, "currency": "GBP"},
     dict(date=False, amount=False, currency=False)),
])
def test_evidence_accepts_common_print_formats(text, fields, expected):
    from backend import evidence
    assert evidence.check_fields(fields, {1: text}) == expected
