"""Check whether extracted values occur in selectable PDF text."""
import re
from datetime import date
from decimal import Decimal


def _amount_present(value, text):
    amount = Decimal(str(value))
    if not amount.is_finite() or abs(amount) >= 10**15:
        return False
    # Compare complete money tokens, with either German or English separators.
    for token in re.findall(r"(?<![\d.,-])-?\d+(?:[.,]\d+)*(?!\d)", text):
        if len(token) > 24:
            continue
        for pattern, group, point in (
            (r"-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?", ".", ","),
            (r"-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?", ",", "."),
        ):
            if re.fullmatch(pattern, token) and Decimal(token.replace(group, "").replace(point, ".")) == amount:
                return True
    return False


def check_fields(fields, pages):
    text = "\n".join(pages.values()).casefold()
    checks = {}
    sender = fields.get("sender")
    if sender and sender.strip():
        words = re.findall(r"[^\W_]+", sender.casefold())
        normalized = " ".join(re.findall(r"[^\W_]+", text))
        checks["sender"] = bool(words) and f" {' '.join(words)} " in f" {normalized} "
    if fields.get("date"):
        d = date.fromisoformat(fields["date"])
        checks["date"] = bool(re.search(
            rf"(?<!\d)(?:{d.year}[-./]0?{d.month}[-./]0?{d.day}|0?{d.day}[-./]0?{d.month}[-./]{d.year})(?!\d)", text))
    if fields.get("amount") is not None:
        checks["amount"] = _amount_present(fields["amount"], text)
    if fields.get("currency"):
        code = fields["currency"].casefold()
        checks["currency"] = bool(re.search(rf"\b{re.escape(code)}\b", text)) or (
            code == "eur" and "€" in text)
    return checks
