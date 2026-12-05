"""Conservative text normalization and script/language hints."""

import re
import unicodedata

from app.schemas.analysis import LanguageLabel

ETHIOPIC_RE = re.compile(r"[\u1200-\u137F\u1380-\u139F\u2D80-\u2DDF\uAB00-\uAB2F]")
LATIN_RE = re.compile(r"[A-Za-z]")
AMHARIC_LATIN_HINTS = {
    "eshi", "ish", "anchi", "ante", "ene", "betam", "aydelem", "aydelehim",
    "enkuan", "selam", "minim", "tinish", "tef",
}
ENGLISH_HINTS = {
    "a", "an", "and", "are", "be", "can", "do", "for", "from", "hello",
    "help", "her", "hurt", "i", "is", "it", "kill", "my", "not", "please",
    "she", "the", "this", "to", "will", "you", "your", "safe", "thank", "thanks",
}


def normalize_text(text: str) -> str:
    normalized = unicodedata.normalize("NFKC", text)
    return re.sub(r"\s+", " ", normalized).strip()


def has_ethiopic(text: str) -> bool:
    return bool(ETHIOPIC_RE.search(text))


def detect_language(text: str, hint: LanguageLabel | None = None) -> LanguageLabel:
    has_eth = has_ethiopic(text)
    has_lat = bool(LATIN_RE.search(text))
    if has_eth and has_lat:
        return LanguageLabel.MIXED
    if has_eth:
        return LanguageLabel.AM

    words = set(re.findall(r"[a-z]+", text.lower()))
    if words & AMHARIC_LATIN_HINTS:
        return LanguageLabel.AM_LATN if not (words & ENGLISH_HINTS) else LanguageLabel.MIXED
    english_hits = words & ENGLISH_HINTS
    if len(english_hits) >= 2 or (len(words) <= 2 and english_hits):
        return LanguageLabel.EN
    if hint and hint in {LanguageLabel.AM_LATN, LanguageLabel.AM, LanguageLabel.EN}:
        # A hint influences only otherwise-unknown Latin text; it does not override script evidence.
        return hint if has_lat else LanguageLabel.UNKNOWN
    return LanguageLabel.UNKNOWN
