"""Routineleistungen, die die Sprach-KI ohne Mitarbeiter verbindlich buchen darf.

Welche davon direkt buchbar sind, legt die Werkstatt in den Einstellungen fest
(``CompanySettings.auto_confirm_services``, Standard: Reifenwechsel und Ölwechsel). Dort kann sie auch
eigene Leistungen ergänzen (``custom_routine_services``, US-39): Eine eigene Leistung gilt als genannt,
wenn alle Wörter ihres Namens oder eines ihrer Suchwörter im Text vorkommen – ein einzelnes
allgemeines Wort wie „wechseln“ reicht also nicht.

Die KI übergibt die Leistung als freien Text („Reifenwechsel auf Winterreifen“). Der Text wird
deshalb hier auf bekannte Leistungen abgebildet. Im Zweifel gilt immer: **keine** Direktbuchung,
sondern eine Anfrage, die ein Mitarbeiter bestätigt. Das ist der Fall, wenn
- keine bekannte Leistung erkannt wird,
- mindestens eine erkannte Leistung nicht direkt buchbar ist (z. B. „Ölwechsel und Bremsen“) oder
- Leistung oder Notizen auf ein Problem hindeuten („Geräusch“, „Unfall“, „defekt“ …).
"""

from __future__ import annotations

import re

from app.models.company import DEFAULT_AUTO_CONFIRM
from app.services.knowledge_service import normalize

# Schlüssel -> (Anzeigename, Wortstämme in normalisierter Schreibweise)
ROUTINE_SERVICES: dict[str, tuple[str, tuple[str, ...]]] = {
    "reifenwechsel": (
        "Reifenwechsel",
        ("reifenwechsel", "raederwechsel", "radwechsel", "reifen", "raeder", "sommerreifen", "winterreifen"),
    ),
    "oelwechsel": ("Ölwechsel", ("oelwechsel", "oelservice", "motoroel", "oel")),
    "inspektion": ("Inspektion", ("inspektion", "wartung")),
    "klimaservice": ("Klimaservice", ("klimaservice", "klimaanlage", "klimawartung", "klima")),
    "hauptuntersuchung": ("Hauptuntersuchung (HU)", ("hauptuntersuchung", "hu", "tuev", "tuv")),
    "batterie": ("Batteriewechsel", ("batteriewechsel", "batterie", "autobatterie")),
}

__all__ = ["DEFAULT_AUTO_CONFIRM", "ROUTINE_SERVICES", "choices", "is_auto_confirmable", "problem_hint_in"]

CUSTOM_PREFIX = "eigen_"

# Hinweise auf ein Problem oder eine nicht planbare Arbeit -> immer ein Mitarbeiter
PROBLEM_HINTS: tuple[str, ...] = (
    "bremse",
    "unfall",
    "schaden",
    "reparatur",
    "defekt",
    "kaputt",
    "geraeusch",
    "quietsch",
    "klapper",
    "fehler",
    "warnleuchte",
    "kontrollleuchte",
    "diagnose",
    "leck",
    "verliert",
    "riss",
    "platt",
    "lack",
    "kupplung",
    "getriebe",
    "zahnriemen",
    "auspuff",
    "motorschaden",
)

MIN_STEM_IN_WORD = 5  # „reifen“ steckt in „winterreifenwechsel“, „hu“ aber nicht in „schuh“


def _words(text: str | None) -> list[str]:
    return re.findall(r"[a-z0-9]+", normalize(text or ""))


def _matches(word: str, stem: str) -> bool:
    return word == stem or (len(stem) >= MIN_STEM_IN_WORD and stem in word)


def _phrase_in(words: list[str], phrase: str) -> bool:
    """Alle Wörter der Phrase kommen (auch als Wortteil, siehe ``_matches``) im Text vor."""
    needed = _words(phrase)
    return bool(needed) and all(any(_matches(w, n) for w in words) for n in needed)


def recognized_services(service_type: str | None, custom: list[dict] | None = None) -> set[str]:
    """Schlüssel aller Routineleistungen (fest und eigene), die im Text der Leistung vorkommen."""
    words = _words(service_type)
    found = {key for key, (_, stems) in ROUTINE_SERVICES.items() if any(_matches(w, s) for w in words for s in stems)}
    for service in custom or []:
        phrases = [service.get("label", ""), *service.get("keywords", [])]
        if any(_phrase_in(words, p) for p in phrases):
            found.add(service["key"])
    return found


def problem_hint_in(text: str | None) -> str | None:
    """Erstes Problem-Stichwort im Text (z. B. „bremse“), sonst ``None``."""
    words = _words(text)
    return next((hint for hint in PROBLEM_HINTS if any(hint in w for w in words)), None)


def has_problem_hint(*texts: str | None) -> bool:
    """Ob Leistung oder Notiz auf einen Defekt oder eine Reparatur hindeutet."""
    return any(problem_hint_in(text) for text in texts)


def is_auto_confirmable(
    service_type: str | None, notes: str | None, enabled: list[str] | None, custom: list[dict] | None = None
) -> bool:
    """Ob eine Anfrage ohne Mitarbeiter verbindlich gebucht werden darf (Zeitfenster prüft der Aufrufer)."""
    found = recognized_services(service_type, custom)
    if not found or has_problem_hint(service_type, notes):
        return False
    # Nur erkannte Routineleistungen zählen; enthält der Text weitere Wörter wie „Bremsen“, greift has_problem_hint.
    return found <= set(enabled or [])


def choices() -> list[dict[str, str]]:
    """Auswahl für die Einstellungen im Dashboard."""
    return [{"key": key, "label": label} for key, (label, _) in ROUTINE_SERVICES.items()]
