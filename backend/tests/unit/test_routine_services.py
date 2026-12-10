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
