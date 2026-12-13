"""AT-27, AT-28: Gesprächsstatus folgt den daraus entstandenen Anfragen (US-38, ADR-17)."""

import pytest

from app.api.routes import public as public_routes
from tests.acceptance.test_call_scenarios import tool
from tests.acceptance.test_direct_booking import _book
from tests.conftest import future_slot


@pytest.fixture(autouse=True)
def _reset_status_limiter():
    public_routes.status_limiter.reset()


def _conv_status(client, headers, conv_id: int) -> str:
    return client.get(f"/api/conversations/{conv_id}", headers=headers).json()["status"]


def _call_with_booking_and_request(client, voice_session) -> tuple[int, dict, dict]:
    """Ein Anruf: Reifenwechsel direkt gebucht, Inspektion nur angefragt (Szenario aus dem Team-Test)."""
    conv_id, h = voice_session
    tyre = _book(client, h, "Reifenwechsel", future_slot(9, 30))
    insp = _book(client, h, "Inspektion", future_slot(11, 30))
    assert tyre["confirmed"] is True and insp["confirmed"] is False
    tool(
        client,
        h,
        "save_conversation_summary",
        category="terminwunsch",
        concern="Reifenwechsel und Inspektion",
        summary="Reifenwechsel gebucht, Inspektion angefragt.",
        resolved=False,
    )
    return conv_id, tyre, insp


def test_at27_conversation_done_once_last_request_confirmed(client, voice_session, staff_headers) -> None:
    """AT-27: Gespräch bleibt offen, bis der Mitarbeiter die Inspektion bestätigt – dann von selbst erledigt."""
    conv_id, _, insp = _call_with_booking_and_request(client, voice_session)
    assert _conv_status(client, staff_headers, conv_id) == "offen"

    res = client.post(
        f"/api/appointments/{insp['appointment_id']}/status", json={"status": "bestaetigt"}, headers=staff_headers
    )
    assert res.status_code == 200, res.text
    assert _conv_status(client, staff_headers, conv_id) == "erledigt"


def test_at28_change_request_reopens_conversation(client, voice_session, staff_headers) -> None:
    """AT-28: Wünscht der Kunde später einen anderen Termin, ist das Gespräch wieder offen."""
    conv_id, tyre, insp = _call_with_booking_and_request(client, voice_session)
    client.post(
        f"/api/appointments/{insp['appointment_id']}/status", json={"status": "bestaetigt"}, headers=staff_headers
    )
    assert _conv_status(client, staff_headers, conv_id) == "erledigt"

    appt = client.get(f"/api/appointments/{tyre['appointment_id']}", headers=staff_headers).json()
    res = client.post(
        "/api/public/appointment-change-request",
        json={"reference_code": appt["reference_code"], "phone": "0461 123456", "wish": "lieber nachmittags"},
    )
    assert res.status_code == 201, res.text
    assert _conv_status(client, staff_headers, conv_id) == "offen"
