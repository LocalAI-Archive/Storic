"""Read invoice data from UBL and CII without loading DTDs or expanding entities."""

import math
from datetime import date
from xml.etree import ElementTree as ET

from .schemas import InvalidInputError

MAX_XML = 4 * 1024 * 1024


class _InvoiceTree(ET.TreeBuilder):
    def doctype(self, name, pubid, system):
        raise ValueError("DTDs are not allowed.")


def _amount(value):
    if not value:
        return None
    number = float(value)
    if not math.isfinite(number):
        raise ValueError
    return number


def _text(root, path):
    return (root.findtext(path) or "").strip() or None


def _fields(root):
    # Prefixes vary among XRechnung, ZUGFeRD, Factur-X and UBL exporters.
    for node in root.iter():
        node.tag = node.tag.rsplit("}", 1)[-1]

    if root.tag == "Invoice":
        party = "AccountingSupplierParty/Party/"
        sender = (_text(root, party + "PartyLegalEntity/RegistrationName")
                  or _text(root, party + "PartyName/Name"))
        issued = _text(root, "IssueDate")
        number = _text(root, "ID")
        currency = _text(root, "DocumentCurrencyCode")
        total = "LegalMonetaryTotal/"
        net = _text(root, total + "TaxExclusiveAmount")
        gross = _text(root, total + "TaxInclusiveAmount")
        payable = _text(root, total + "PayableAmount")
        vat = _text(root, "TaxTotal/TaxAmount")
        lines = root.findall("InvoiceLine/Item")
    elif root.tag == "CrossIndustryInvoice":
        transaction = "SupplyChainTradeTransaction/"
        sender = _text(root, transaction + "ApplicableHeaderTradeAgreement/SellerTradeParty/Name")
        issued = _text(root, "ExchangedDocument/IssueDateTime/DateTimeString")
        number = _text(root, "ExchangedDocument/ID")
        settlement = transaction + "ApplicableHeaderTradeSettlement/"
        currency = _text(root, settlement + "InvoiceCurrencyCode")
        total = settlement + "SpecifiedTradeSettlementHeaderMonetarySummation/"
        net = _text(root, total + "TaxBasisTotalAmount")
        vat = _text(root, total + "TaxTotalAmount")
        gross = _text(root, total + "GrandTotalAmount")
        payable = _text(root, total + "DuePayableAmount")
        lines = root.findall(transaction + "IncludedSupplyChainTradeLineItem/SpecifiedTradeProduct")
    else:
        raise ValueError
    if not number or not (sender or gross or payable):
        raise ValueError
    issued = date.fromisoformat(issued).isoformat() if issued else None
    items = []
    for line in lines:
        values = [_text(line, key) for key in ("Name", "Description", "SellerAssignedID",
                  "GlobalID", "SellersItemIdentification/ID", "StandardItemIdentification/ID")]
        item = ""
        for value in values:
            if value and value not in item:
                item = f"{item} {value}".strip()
        if item:
            items.append(item)
    return dict(invoice_number=number, date=issued, sender=sender, currency=currency,
                amount=_amount(gross or payable), gross_amount=_amount(gross), net_amount=_amount(net),
                vat_amount=_amount(vat), items=items)


def extract(data: bytes) -> tuple[dict, str]:
    try:
        if not 0 < len(data) <= MAX_XML:
            raise ValueError
        root = ET.fromstring(data, parser=ET.XMLParser(target=_InvoiceTree()))
        fields = _fields(root)
    except (ValueError, LookupError, ET.ParseError, OverflowError):
        raise InvalidInputError("Choose a valid UBL or CII invoice XML file.") from None

    title = f"Invoice {fields['invoice_number']}"
    company = fields["sender"] or "Unknown"
    stamp = (fields["date"] or "Undated").replace("-", "_")
    fields.update(doc_type="invoice", title=title, suggested_folder="Invoices",
                  suggested_filename=f"{stamp}_{company}_{fields['invoice_number']}".replace("/", "_"),
                  summary=f"{title} · {company}", confidence=1.0,
                  reason="Structured electronic invoice.")
    # Keep searchable line details and notes, excluding binary attachments.
    lines = [title, f"Sender: {company}"]
    for key in ("date", "currency", "net_amount", "vat_amount", "gross_amount"):
        if fields[key] is not None:
            lines.append(f"{key.replace('_', ' ').title()}: {fields[key]}")
    lines.extend(fields["items"])
    for node in root.iter():
        if len(node) or "BinaryObject" in node.tag:
            continue
        value = (node.text or "").strip()
        if value:
            lines.append(f"{node.tag}: {value}")
    return fields, "\n".join(lines)
