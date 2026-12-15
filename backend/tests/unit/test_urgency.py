"""UT-URG: Dringlichkeit aus dem Gesprächstext erkennen, damit der Bot Vorgänge selbst markiert (US-43)."""

import pytest

from app.models.enums import Marker
from app.services.urgency import decide, detect


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Hatte gestern einen Auffahrunfall", Marker.UNFALL_VERSICHERUNG),
        ("Wildunfall, Scheinwerfer kaputt", Marker.UNFALL_VERSICHERUNG),
        ("Die Versicherung schickt einen Gutachter", Marker.UNFALL_VERSICHERUNG),
        ("Mein Auto springt nicht an", Marker.DRINGEND),
        ("Der Wagen springt seit heute morgen nicht mehr an", Marker.DRINGEND),
        ("Panne auf der B200, bin liegengeblieben", Marker.DRINGEND),
        ("Die rote Warnleuchte ist an", Marker.DRINGEND),
        ("Öldruck-Lampe leuchtet", Marker.DRINGEND),
        ("Unter der Motorhaube kommt Rauch raus", Marker.DRINGEND),
        ("Bremse versagt fast", Marker.DRINGEND),
        ("Panne nach einem Unfall", Marker.UNFALL_VERSICHERUNG),  # Unfall geht vor
    ],
)
def test_detects_urgent_calls(text: str, expected: Marker) -> None:
    """UT-URG-01: Typische Schilderungen werden erkannt; Unfall/Versicherung hat Vorrang vor „Dringend“."""
    assert detect([text]) == expected


@pytest.mark.parametrize(
    "text",
    [
        "Inspektion nächste Woche",
        "Das Auto ist unfallfrei",  # „unfallfrei“ ist kein Unfall
        "Wie hoch ist der Verbrauch?",  # „rauch“ steckt in „Verbrauch“
        "Termin in der Zeitspanne von 8 bis 10",  # „panne“ steckt in „Zeitspanne“
        "Die Warnleuchte für den Reifendruck ist gelb",
        "",
    ],
)
def test_ordinary_calls_stay_unmarked(text: str) -> None:
    """UT-URG-02: Alltägliche Anliegen und Wörter, die nur ähnlich aussehen, lösen keine Markierung aus."""
    assert detect([text]) is None


def test_ai_statement_and_text_are_combined() -> None:
    """UT-URG-03: Angabe der KI zählt; die Wortprüfung greift, wenn die KI nichts angibt; Unbekanntes wird ignoriert."""
    assert decide("dringend", ["Inspektion"]) == Marker.DRINGEND
    assert decide(None, ["Auto springt nicht an"]) == Marker.DRINGEND
    assert decide("dringend", ["Auffahrunfall"]) == Marker.UNFALL_VERSICHERUNG
    assert decide("wartet_auf_teile", ["Inspektion"]) is None  # nur Mitarbeitende
    assert decide("egal", [None, "Ölwechsel"]) is None
