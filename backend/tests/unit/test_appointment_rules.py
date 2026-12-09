"""UT-APPT: Statusregeln für Terminanfragen (Unit-Ebene)."""

import pytest

from app.models.enums import AppointmentStatus as S
from app.services.appointment_service import can_transition

ALLOWED = [
    (S.OFFEN, S.VORGESCHLAGEN),
    (S.OFFEN, S.ABGELEHNT),
    (S.VORGESCHLAGEN, S.BESTAETIGT),
    (S.VORGESCHLAGEN, S.ABGELEHNT),
    (S.VORGESCHLAGEN, S.OFFEN),
    (S.BESTAETIGT, S.ERLEDIGT),
    (S.BESTAETIGT, S.ABGELEHNT),
    # Absage durch den Kunden, solange der Termin noch bevorsteht
    (S.OFFEN, S.STORNIERT),
    (S.VORGESCHLAGEN, S.STORNIERT),
    (S.BESTAETIGT, S.STORNIERT),
]


@pytest.mark.parametrize(("current", "target"), ALLOWED)
def test_allowed_transitions(current: S, target: S) -> None:
    """UT-APPT-01: erlaubte Übergänge laut Zustandsautomat."""
    assert can_transition(current, target)


@pytest.mark.parametrize(
    ("current", "target"),
    [(a, b) for a in S for b in S if a != b and (a, b) not in ALLOWED],
)
def test_all_other_transitions_are_forbidden(current: S, target: S) -> None:
    """UT-APPT-02: insbesondere offen -> bestaetigt (keine Bestätigung ohne Zeitfenster)
    und keine Änderung nach erledigt/abgelehnt."""
    assert not can_transition(current, target)
