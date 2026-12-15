"""Dringlichkeit eines Anrufs erkennen: Der Bot markiert Vorgänge selbst (US-43).

Zwei Wege, damit es nicht allein von der KI abhängt:

1. Die KI gibt im Werkzeug ``urgency`` an („dringend“ oder „unfall_versicherung“).
2. Das Backend prüft zusätzlich die Texte des Vorgangs (Anliegen, Notiz, Zusammenfassung) auf feste
   Wortmuster, etwa „Unfall“, „springt nicht an“ oder „rote Warnleuchte“.

Der Bot setzt nur diese beiden Markierungen. „Wartet auf Teile“ und „Rückfrage beim Kunden“ kann er am
Telefon nicht wissen; sie bleiben den Mitarbeitenden vorbehalten. Unfall/Versicherung geht vor „Dringend“,
weil es genauer sagt, was zu tun ist.
"""

import re
from collections.abc import Iterable

from app.models.enums import Marker
from app.services.knowledge_service import normalize

BOT_MARKERS = (Marker.UNFALL_VERSICHERUNG, Marker.DRINGEND)  # Reihenfolge = Vorrang

PATTERNS: dict[Marker, tuple[str, ...]] = {
    Marker.UNFALL_VERSICHERUNG: (
        r"unfall(?!frei)",  # auch Auffahr-, Wildunfall; „unfallfrei“ ist kein Unfall
        r"zusammengestossen|zusammenstoss",
        r"\bangefahren",
        r"blechschaden|hagelschaden",
        r"versicherung",
        r"gutachte[nr]",
        r"\b(teil|voll)?kasko",
    ),
    Marker.DRINGEND: (
        r"springt\w* (\w+ ){0,4}nicht (mehr )?an",
        r"\bpanne",
        r"liegen ?geblieben",
        r"abschlepp",
        r"brems\w* (\w+ )?(versag|geht nicht|gehen nicht|funktionier\w* nicht)",
        r"\brote? (\w+ )?(warn|kontroll)leuchte",
        r"(warn|kontroll)leuchte\w* (\w+ )?rot\b",
        r"oeldruck",
        r"\brauch\b|\braucht\b|qualm",
        r"ueberhitz",
        r"faehrt nicht mehr",
    ),
}


def detect(texts: Iterable[str | None]) -> Marker | None:
    """Markierung aus festen Wortmustern in den Texten, sonst ``None``."""
    text = " ".join(normalize(t) for t in texts if t)
    for marker in BOT_MARKERS:
        if any(re.search(p, text) for p in PATTERNS[marker]):
            return marker
    return None


def decide(stated: str | None, texts: Iterable[str | None]) -> Marker | None:
    """Kombiniert die Angabe der KI mit der Wortprüfung; unbekannte Angaben der KI werden ignoriert."""
    candidates = {detect(texts)}
    if stated in {m.value for m in BOT_MARKERS}:
        candidates.add(Marker(stated))
    return next((m for m in BOT_MARKERS if m in candidates), None)
