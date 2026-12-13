"""UT-RTN: Erkennung direkt buchbarer Routineleistungen (app.services.routine_services)."""

import pytest

from app.services.routine_services import has_problem_hint, is_auto_confirmable, recognized_services

ENABLED = ["reifenwechsel", "oelwechsel"]


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Reifenwechsel", {"reifenwechsel"}),
        ("Räderwechsel auf Winterreifen", {"reifenwechsel"}),
        ("Öl wechseln", {"oelwechsel"}),
        ("Inspektion und Ölwechsel", {"inspektion", "oelwechsel"}),
        ("TÜV / HU", {"hauptuntersuchung"}),
        ("Lackierung Wohnmobil", set()),
        ("Schuhe", set()),  # „hu“ nur als ganzes Wort
    ],
)
def test_rtn_01_recognizes_services(text: str, expected: set[str]) -> None:
    """UT-RTN-01: Freitext der KI wird auf bekannte Leistungen abgebildet."""
    assert recognized_services(text) == expected


def test_rtn_02_enabled_routine_service_is_auto_confirmable() -> None:
    """UT-RTN-02: freigegebene Routineleistung ohne Problemhinweis -> direkt buchbar."""
    assert is_auto_confirmable("Reifenwechsel", "VW Golf, Winterreifen eingelagert", ENABLED)
    assert is_auto_confirmable("Ölwechsel", None, ENABLED)


def test_rtn_03_not_enabled_or_mixed_services_need_staff() -> None:
    """UT-RTN-03: nicht freigegebene oder gemischte Leistungen -> Anfrage für Mitarbeiter."""
    assert not is_auto_confirmable("Inspektion", None, ENABLED)
    assert not is_auto_confirmable("Inspektion und Ölwechsel", None, ENABLED)
    assert not is_auto_confirmable("Lackierung", None, ENABLED)
    assert not is_auto_confirmable("Reifenwechsel", None, [])


@pytest.mark.parametrize(
    ("service", "notes"),
    [
        ("Reifenwechsel", "Reifen verliert Luft"),
        ("Ölwechsel und Bremsen prüfen", None),
        ("Reifenwechsel", "Es quietscht beim Bremsen"),
        ("Ölwechsel", "Ölkontrollleuchte leuchtet"),
    ],
)
def test_rtn_04_problem_hints_block_direct_booking(service: str, notes: str | None) -> None:
    """UT-RTN-04: Hinweise auf Defekt oder Reparatur -> immer ein Mitarbeiter."""
    assert has_problem_hint(service, notes)
    assert not is_auto_confirmable(service, notes, ENABLED)


WIPER = {"key": "eigen_wischer", "label": "Scheibenwischer wechseln", "keywords": ["Wischblätter"]}


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Scheibenwischer wechseln", True),
        ("neue Wischblätter", True),
        ("Wischblaetter tauschen", True),  # Umlaut-Schreibweise wie am Telefon erkannt
        ("Kühlwasser wechseln", False),  # nur „wechseln“ reicht nicht
        ("Scheibenwischer quietscht", False),  # Problem-Hinweis
    ],
)
def test_rtn_05_custom_service_needs_whole_name_or_keyword(text: str, expected: bool) -> None:
    """UT-RTN-05: Eigene Leistung (US-39) gilt nur bei ganzem Namen oder Suchwort und ohne Problem-Hinweis."""
    assert is_auto_confirmable(text, None, ["eigen_wischer"], [WIPER]) is expected


def test_rtn_06_custom_service_must_be_enabled() -> None:
    """UT-RTN-06: Erkannt, aber nicht angehakt -> Anfrage; gemischt mit nicht freigegebener Leistung -> Anfrage."""
    assert recognized_services("Scheibenwischer wechseln", [WIPER]) == {"eigen_wischer"}
    assert not is_auto_confirmable("Scheibenwischer wechseln", None, ENABLED, [WIPER])
    assert not is_auto_confirmable("Scheibenwischer wechseln und Inspektion", None, ["eigen_wischer"], [WIPER])
