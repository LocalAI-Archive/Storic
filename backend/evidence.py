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


# Month names as printed on English and German invoices (full and three-letter forms).
_MONTHS = {
    1: ("january", "januar", "jan", "jän"), 2: ("february", "februar", "feb"), 3: ("march", "märz", "mar", "mär"),
    4: ("april", "apr"), 5: ("may", "mai"), 6: ("june", "juni", "jun"), 7: ("july", "juli", "jul"),
    8: ("august", "aug"), 9: ("september", "sept", "sep"), 10: ("october", "oktober", "oct", "okt"),
    11: ("november", "nov"), 12: ("december", "dezember", "dec", "dez"),
}
# Printed symbols for ISO codes; checked only next to a number to avoid matching words.
_SYMBOLS = {"usd": r"(?:us)?\$", "gbp": "£", "eur": "€", "zar": r"\br", "nad": r"n\$", "zmw": r"\bk",
            "chf": r"\bfr\.?", "jpy": "¥", "inr": "₹", "pln": "zł"}


def _date_present(value, text):
    d = date.fromisoformat(value)
    y, m, day = d.year, d.month, d.day
    names = "|".join(re.escape(n) for n in _MONTHS[m])
    patterns = (
        rf"{y}[-./]0?{m}[-./]0?{day}",                      # 2024-03-12, 2024/03/12
        rf"0?{day}[-./]0?{m}[-./]{y}",                      # 12.03.2024
        rf"0?{m}/0?{day}/{y}",                              # US 03/12/2024
        rf"0?{day}\.?[\s-]*(?:{names})\.?[\s,-]*{y}",       # 12 March 2024, 12. März 2024, 12-Mar-2024
        rf"(?:{names})\.?\s+0?{day}(?:st|nd|rd|th)?,?\s+{y}",  # March 12, 2024
    )
    return any(re.search(rf"(?<!\d){p}(?!\d)", text) for p in patterns)


def _currency_present(code, text):
    if re.search(rf"\b{re.escape(code)}\b", text):
        return True
    symbol = _SYMBOLS.get(code)
    return bool(symbol and re.search(rf"{symbol}\s?-?\d|\d\s?{symbol}", text))


def check_fields(fields, pages):
    text = "\n".join(pages.values()).casefold()
    # "43 126,25" or "1'234.50": drop space and apostrophe thousands separators for the amount check.
    grouped = re.sub(r"(?<=\d)[ \u00a0\u202f'’](?=\d{3}(?!\d))", "", text)
    checks = {}
    sender = fields.get("sender")
    if sender and sender.strip():
        words = re.findall(r"[^\W_]+", sender.casefold())
        normalized = " ".join(re.findall(r"[^\W_]+", text))
        checks["sender"] = bool(words) and f" {' '.join(words)} " in f" {normalized} "
    if fields.get("date"):
        checks["date"] = _date_present(fields["date"], text)
    if fields.get("amount") is not None:
        # Credit notes print the total with a sign the model may drop, so either sign counts.
        value = fields["amount"]
        checks["amount"] = any(_amount_present(v, src) for v in (value, -value) for src in (text, grouped))
    if fields.get("currency"):
        code = fields["currency"].casefold()
        # Some PDFs print the currency only as a glyph the text layer cannot map (e.g. "€" as U+FFFD);
        # with no code or symbol in the text at all there is nothing to check against.
        found = _currency_present(code, text)
        if found or "\ufffd" not in text:
            checks["currency"] = found
    return checks
