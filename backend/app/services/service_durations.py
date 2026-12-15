"""Wie lange ein Termin den Kalender belegt, je nach Leistung (US-44).

Die Dauer richtet sich nach den Angaben der Wissensbasis („Ölwechsel dauert etwa 30 Minuten“,
„Inspektion meist 2 bis 4 Stunden“). Bei einer Spanne wird so geplant, dass der Termin in der Regel
reicht. Nennt der Anrufer mehrere Leistungen („Ölwechsel und Reifenwechsel“), werden die Zeiten
addiert. Für unbekannte Leistungen, Reparaturen und eigene Routineleistungen gilt die Standarddauer aus
den Einstellungen (``CompanySettings.appointment_slot_minutes``); ein Mitarbeiter kann den Termin beim
Bestätigen anpassen.
"""

from __future__ import annotations

from app.services.routine_services import _matches, _words, recognized_services

# Feste Routineleistungen (Schlüssel aus routine_services.ROUTINE_SERVICES) -> Minuten
ROUTINE_MINUTES: dict[str, int] = {
    "reifenwechsel": 45,  # Wissensbasis: 30 bis 45 Minuten
    "oelwechsel": 30,  # Wissensbasis: etwa 30 Minuten
    "inspektion": 180,  # Wissensbasis: meist 2 bis 4 Stunden
    "hauptuntersuchung": 60,  # Wissensbasis: etwa eine Stunde
    "klimaservice": 60,  # Wissensbasis: etwa eine Stunde
    "batterie": 30,
}

# Weitere häufige Leistungen, die nie direkt gebucht werden, aber planbar sind: Schlüssel -> (Minuten, Wortstämme)
OTHER_MINUTES: dict[str, tuple[int, tuple[str, ...]]] = {
    "bremsen": (120, ("brems",)),
    "zahnriemen": (240, ("zahnriemen",)),
    "achsvermessung": (60, ("achsvermessung", "spurvermessung", "spureinstellung")),
}

MAX_MINUTES = 480  # ein Arbeitstag; mehr plant ein Mitarbeiter von Hand


def recognized_minutes(service_type: str | None) -> dict[str, int]:
    """Erkannte Leistungen mit ihrer Dauer in Minuten, z. B. ``{"oelwechsel": 30}``."""
    found = {key: ROUTINE_MINUTES[key] for key in recognized_services(service_type) if key in ROUTINE_MINUTES}
    words = _words(service_type)
    for key, (minutes, stems) in OTHER_MINUTES.items():
        if any(_matches(w, s) for w in words for s in stems):
            found[key] = minutes
    return found


def minutes_for(service_type: str | None, default: int) -> int:
    """Dauer eines Termins für diese Leistung; ohne erkannte Leistung die Standarddauer ``default``."""
    found = recognized_minutes(service_type)
    if not found:
        return default
    return min(sum(found.values()), MAX_MINUTES)
