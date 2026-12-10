"""Tagesfilter, gesammeltes Löschen abgeschlossener Vorgänge und Erledigt-Status im Kalender (US-28 bis US-30)."""

from datetime import timedelta

from app.core.time import now_local
from app.models import CallbackRequest, Conversation
from tests.conftest import future_slot


def _callback(client, headers, name: str) -> dict:
    res = client.post(
        "/api/callbacks", json={"name": name, "phone": "0170 1234567", "reason": "Rückfrage"}, headers=headers
    )
    assert res.status_code == 201, res.text
    return res.json()


def _appointment(client, headers, start=None) -> dict:
    body = {"customer_name": "Tina Test", "customer_phone": "0461 555000", "service_type": "Inspektion"}
    if start is not None:
        body["requested_start"] = start.isoformat()
    res = client.post("/api/appointments", json=body, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


def test_ct_day_01_lists_filter_by_day(client, staff_headers, db) -> None:
    """CT-DAY-01: Rückrufe nach Eingangstag, Gespräche nach Gesprächstag, Termine nach Termintag."""
    today = now_local().date()
    yesterday = today - timedelta(days=1)

    old_cb, new_cb = _callback(client, staff_headers, "Alt"), _callback(client, staff_headers, "Neu")
    db.get(CallbackRequest, old_cb["id"]).created_at = now_local() - timedelta(days=1)
    conv = client.post("/api/conversations", json={"caller_name": "Gestern"}, headers=staff_headers).json()
    db.get(Conversation, conv["id"]).started_at = now_local() - timedelta(days=1)
    db.commit()

    def names(path: str, day, key: str) -> list[str]:
        res = client.get(path, params={"day": day.isoformat()}, headers=staff_headers)
        assert res.status_code == 200, res.text
        return [item[key] for item in res.json()]

    assert names("/api/callbacks", today, "name") == [new_cb["name"]]
    assert names("/api/callbacks", yesterday, "name") == [old_cb["name"]]
    assert names("/api/conversations", yesterday, "caller_name") == ["Gestern"]
    assert names("/api/conversations", today, "caller_name") == []

    slot = future_slot(9, 30)
    planned = _appointment(client, staff_headers, slot)
    _appointment(client, staff_headers)  # ohne Zeitfenster -> erscheint bei keinem Tag
    assert [
        a["id"]
        for a in client.get("/api/appointments", params={"day": slot.date().isoformat()}, headers=staff_headers).json()
    ] == [planned["id"]]
    assert client.get("/api/appointments", params={"day": "kein-datum"}, headers=staff_headers).status_code == 422


def test_ct_del_01_delete_finished_callbacks_and_conversations(client, staff_headers) -> None:
    """CT-DEL-01: Erledigte Rückrufe und Gespräche gesammelt löschen; offene bleiben unangetastet."""
    done, still_open = _callback(client, staff_headers, "Erledigt"), _callback(client, staff_headers, "Offen")
    client.patch(f"/api/callbacks/{done['id']}", json={"status": "erledigt"}, headers=staff_headers)

    res = client.post(
        "/api/callbacks/delete-finished", json={"ids": [done["id"], still_open["id"]]}, headers=staff_headers
    )
    assert res.status_code == 409  # alles oder nichts
    assert client.get(f"/api/callbacks/{done['id']}", headers=staff_headers).status_code == 200

    res = client.post("/api/callbacks/delete-finished", json={"ids": [done["id"]]}, headers=staff_headers)
    assert res.json() == {"deleted": 1}
    assert client.get(f"/api/callbacks/{done['id']}", headers=staff_headers).status_code == 404
    assert client.get(f"/api/callbacks/{still_open['id']}", headers=staff_headers).status_code == 200

    conv = client.post("/api/conversations", json={"caller_name": "Fertig"}, headers=staff_headers).json()
    res = client.post("/api/conversations/delete-finished", json={"ids": [conv["id"]]}, headers=staff_headers)
    assert res.status_code == 409
    client.patch(f"/api/conversations/{conv['id']}", json={"status": "erledigt"}, headers=staff_headers)
    res = client.post("/api/conversations/delete-finished", json={"ids": [conv["id"]]}, headers=staff_headers)
    assert res.json() == {"deleted": 1}


def test_ct_del_02_delete_finished_appointments_frees_nothing_open(client, staff_headers) -> None:
    """CT-DEL-02: Nur erledigte, abgelehnte oder abgesagte Terminanfragen lassen sich gesammelt löschen."""
    rejected = _appointment(client, staff_headers)
    client.post(f"/api/appointments/{rejected['id']}/status", json={"status": "abgelehnt"}, headers=staff_headers)
    pending = _appointment(client, staff_headers, future_slot(11, 30))

    res = client.post(
        "/api/appointments/delete-finished", json={"ids": [rejected["id"], pending["id"]]}, headers=staff_headers
    )
    assert res.status_code == 409
    assert "noch nicht abgeschlossen" in res.json()["detail"]

    assert client.post(
        "/api/appointments/delete-finished", json={"ids": [rejected["id"]]}, headers=staff_headers
    ).json() == {"deleted": 1}
    assert (
        client.post(
            "/api/appointments/delete-finished", json={"ids": [rejected["id"]]}, headers=staff_headers
        ).status_code
        == 404
    )
    assert client.post("/api/appointments/delete-finished", json={"ids": []}, headers=staff_headers).status_code == 422
    assert client.post("/api/appointments/delete-finished", json={"ids": [pending["id"]]}).status_code == 401


def test_ct_cal_03_calendar_shows_appointment_status(client, staff_headers) -> None:
    """CT-CAL-03: Kalendereinträge zeigen den Status der Terminanfrage – erledigte Termine sind erkennbar."""
    slot = future_slot(13, 30)
    appt = _appointment(client, staff_headers, slot)
    for status in ("bestaetigt", "erledigt"):
        res = client.post(f"/api/appointments/{appt['id']}/status", json={"status": status}, headers=staff_headers)
        assert res.status_code == 200, res.text

    params = {"start": slot.replace(hour=0, minute=0).isoformat(), "end": (slot + timedelta(days=1)).isoformat()}
    events = client.get("/api/calendar/events", params=params, headers=staff_headers).json()
    termin = next(e for e in events if e["appointment_request_id"] == appt["id"])
    assert termin["appointment_status"] == "erledigt"
    assert all(e["appointment_status"] is None for e in events if e["event_type"] == "blocker")
