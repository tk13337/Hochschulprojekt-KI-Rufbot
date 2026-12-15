"""AT-11..14: Direktbuchung von Routineleistungen durch die Sprach-KI (US-26).

Wie die übrigen Akzeptanztests auf der Tool-Ebene: genau die Aufrufe, die der Sprachagent ausführt.
"""

from datetime import timedelta

from tests.acceptance.test_call_scenarios import tool
from tests.conftest import future_slot


def _book(client, h, service: str, start, **extra) -> dict:
    return tool(
        client,
        h,
        "create_appointment_request",
        customer_name="Rita Routine",
        customer_phone="0461 123456",
        service_type=service,
        requested_start=start.isoformat(),
        **extra,
    )


def test_at11_routine_service_is_booked_directly(client, voice_session, staff_headers) -> None:
    """AT-11: Reifenwechsel mit freiem Zeitfenster -> sofort verbindlich, Kalender bestätigt, Mail an Kunden."""
    _, h = voice_session
    res = _book(client, h, "Reifenwechsel", future_slot(9, 30), customer_email="rita@example.org")
    assert res["success"] is True and res["confirmed"] is True and res["status"] == "bestaetigt"
    assert "VERBINDLICH" in res["message"]

    appt = client.get(f"/api/appointments/{res['appointment_id']}", headers=staff_headers).json()
    assert appt["status"] == "bestaetigt"
    assert appt["calendar_event"]["status"] == "bestaetigt"
    assert [n["event"] for n in appt["notifications"]] == ["termin_bestaetigt"]
    history = client.get(f"/api/activity/appointment/{res['appointment_id']}", headers=staff_headers).json()
    assert any("direkt verbindlich gebucht" in e["message"] for e in history)


def test_at12_other_services_stay_requests(client, voice_session, staff_headers) -> None:
    """AT-12: Inspektion (nicht freigegeben) und Reifenwechsel mit Problem -> weiterhin nur Anfrage."""
    _, h = voice_session
    insp = _book(client, h, "Inspektion", future_slot(9, 30))
    tyre = _book(client, h, "Reifenwechsel", future_slot(13, 30), notes="Reifen verliert Luft")  # Inspektion: 3 h
    for res in (insp, tyre):
        assert res["confirmed"] is False and res["status"] == "vorgeschlagen"
        assert "NICHT verbindlich" in res["message"]


def test_at13_workshop_can_switch_direct_booking_off(client, voice_session, admin_headers) -> None:
    """AT-13: Werkstatt nimmt alle Leistungen aus der Direktbuchung -> Ölwechsel wird nur angefragt."""
    _, h = voice_session
    settings = client.get("/api/settings/company", headers=admin_headers).json()
    settings["auto_confirm_services"] = []
    assert client.put("/api/settings/company", json=settings, headers=admin_headers).status_code == 200

    res = _book(client, h, "Ölwechsel", future_slot(9, 30))
    assert res["confirmed"] is False and res["status"] == "vorgeschlagen"


def test_at14_caller_moves_directly_booked_appointment(client, voice_session, staff_headers) -> None:
    """AT-14: direkt gebuchten Termin im selben Gespräch verlegen -> neuer Slot verbindlich, alter wieder frei."""
    _, h = voice_session
    first = future_slot(9, 30)
    booked = _book(client, h, "Ölwechsel", first)
    new_start = first + timedelta(hours=4)
    res = tool(
        client,
        h,
        "reschedule_appointment_request",
        appointment_id=booked["appointment_id"],
        new_start=new_start.isoformat(),
    )
    assert res["success"] is True and res["confirmed"] is True

    appt = client.get(f"/api/appointments/{booked['appointment_id']}", headers=staff_headers).json()
    assert appt["status"] == "bestaetigt"
    assert appt["requested_start"].startswith(new_start.strftime("%Y-%m-%dT%H:%M"))
    free = tool(client, h, "check_availability", date_from=first.date().isoformat(), days=1, max_results=10)["slots"]
    assert first.strftime("%Y-%m-%dT%H:%M") in [s["start"] for s in free]


def test_at16_conversation_with_only_direct_booking_can_be_resolved(client, voice_session, staff_headers) -> None:
    """AT-16: Nur ein direkt gebuchter Termin -> Gespräch darf 'erledigt' sein; mit Anfrage bleibt es 'offen'."""
    conv_id, h = voice_session
    _book(client, h, "Reifenwechsel", future_slot(9, 30))
    tool(
        client,
        h,
        "save_conversation_summary",
        category="terminwunsch",
        concern="Reifenwechsel",
        summary="Reifenwechsel verbindlich gebucht.",
        resolved=True,
    )
    assert client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()["status"] == "erledigt"

    _book(client, h, "Inspektion", future_slot(11, 30))
    tool(
        client,
        h,
        "save_conversation_summary",
        category="terminwunsch",
        concern="Reifenwechsel und Inspektion",
        summary="Reifenwechsel gebucht, Inspektion angefragt.",
        resolved=True,
    )
    assert client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()["status"] == "offen"


def test_at29_workshop_adds_own_direct_booking_service(client, voice_session, admin_headers) -> None:
    """AT-29: Werkstatt ergänzt „Scheibenwischer wechseln“ -> Bot bucht es direkt; ohne Haken nur Anfrage (US-39)."""
    _, h = voice_session
    settings = client.get("/api/settings/company", headers=admin_headers).json()
    settings["custom_routine_services"] = [
        {"key": "eigen_wischer", "label": "Scheibenwischer wechseln", "keywords": ["Wischblätter"]}
    ]
    settings["auto_confirm_services"] = [*settings["auto_confirm_services"], "eigen_wischer"]
    assert client.put("/api/settings/company", json=settings, headers=admin_headers).status_code == 200

    booked = _book(client, h, "Wischblätter erneuern", future_slot(9, 30))
    assert booked["confirmed"] is True and booked["status"] == "bestaetigt"

    settings["auto_confirm_services"] = [k for k in settings["auto_confirm_services"] if k != "eigen_wischer"]
    assert client.put("/api/settings/company", json=settings, headers=admin_headers).status_code == 200
    asked = _book(client, h, "Scheibenwischer wechseln", future_slot(11, 30))
    assert asked["confirmed"] is False and asked["status"] == "vorgeschlagen"
