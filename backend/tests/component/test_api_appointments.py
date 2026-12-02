"""CT-APPT: Terminverwaltung über die REST-API (Komponenten-Ebene, inkl. Datenbank)."""

from datetime import timedelta

from app.models import CalendarEvent
from tests.conftest import future_slot

NEW = {"customer_name": "Erika Test", "customer_phone": "0461 123456", "service_type": "Inspektion"}


def _create(client, headers, **extra):
    res = client.post("/api/appointments", json={**NEW, **extra}, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


def test_create_request_without_slot_is_open(client, staff_headers) -> None:
    """CT-APPT-01: Anfrage ohne Zeitfenster -> Status offen, Telefonnummer normalisiert."""
    appt = _create(client, staff_headers)
    assert appt["status"] == "offen"
    assert appt["customer_phone"] == "+49461123456"
    assert appt["calendar_event"] is None


def test_create_with_slot_is_proposed_not_confirmed(client, staff_headers) -> None:
    """CT-APPT-02: Mit Zeitfenster -> vorgeschlagen + Kalender reserviert, NICHT bestätigt."""
    start = future_slot()
    appt = _create(client, staff_headers, requested_start=start.isoformat())
    assert appt["status"] == "vorgeschlagen"
    assert appt["calendar_event"]["status"] == "reserviert"


def test_double_booking_is_rejected(client, staff_headers) -> None:
    """CT-APPT-03: zweite Anfrage im selben Fenster -> 409."""
    start = future_slot()
    _create(client, staff_headers, requested_start=start.isoformat())
    res = client.post("/api/appointments", json={**NEW, "requested_start": start.isoformat()}, headers=staff_headers)
    assert res.status_code == 409
    assert "belegt" in res.json()["detail"]


def test_failed_double_booking_leaves_no_orphan_request(client, staff_headers, db) -> None:
    """CT-APPT-04: abgelehnte Doppelbuchung legt keinen Datensatz an."""
    start = future_slot()
    _create(client, staff_headers, requested_start=start.isoformat())
    client.post("/api/appointments", json={**NEW, "requested_start": start.isoformat()}, headers=staff_headers)
    db.rollback()
    assert len(client.get("/api/appointments", headers=staff_headers).json()) == 1


def test_confirm_flow(client, staff_headers) -> None:
    """CT-APPT-05: offen -> vorgeschlagen -> bestätigt -> erledigt."""
    appt = _create(client, staff_headers)
    res = client.post(
        f"/api/appointments/{appt['id']}/propose", json={"start": future_slot().isoformat()}, headers=staff_headers
    )
    assert res.json()["status"] == "vorgeschlagen"
    res = client.post(f"/api/appointments/{appt['id']}/status", json={"status": "bestaetigt"}, headers=staff_headers)
    assert res.json()["status"] == "bestaetigt"
    assert res.json()["calendar_event"]["status"] == "bestaetigt"
    res = client.post(f"/api/appointments/{appt['id']}/status", json={"status": "erledigt"}, headers=staff_headers)
    assert res.json()["status"] == "erledigt"


def test_cannot_confirm_open_request_without_slot(client, staff_headers) -> None:
    """CT-APPT-06: offen -> bestätigt ist verboten."""
    appt = _create(client, staff_headers)
    res = client.post(f"/api/appointments/{appt['id']}/status", json={"status": "bestaetigt"}, headers=staff_headers)
    assert res.status_code == 409


def test_reject_releases_calendar_slot(client, staff_headers, db) -> None:
    """CT-APPT-07: Ablehnen gibt das Zeitfenster frei."""
    start = future_slot()
    appt = _create(client, staff_headers, requested_start=start.isoformat())
    client.post(f"/api/appointments/{appt['id']}/status", json={"status": "abgelehnt"}, headers=staff_headers)
    assert db.query(CalendarEvent).count() == 0
    # Fenster ist wieder buchbar
    _create(client, staff_headers, requested_start=start.isoformat())


def test_reschedule_moves_reservation(client, staff_headers, db) -> None:
    """CT-APPT-08: Zeitfenster ändern verschiebt die Reservierung (kein zweiter Eintrag)."""
    start = future_slot(10, 30)
    appt = _create(client, staff_headers, requested_start=start.isoformat())
    new_start = start + timedelta(hours=2)
    res = client.post(
        f"/api/appointments/{appt['id']}/propose", json={"start": new_start.isoformat()}, headers=staff_headers
    )
    assert res.status_code == 200
    assert db.query(CalendarEvent).count() == 1
    assert res.json()["requested_start"].startswith(new_start.isoformat()[:16])


def test_slot_in_past_rejected(client, staff_headers) -> None:
    """CT-APPT-09"""
    res = client.post(
        "/api/appointments", json={**NEW, "requested_start": "2020-01-06T10:30:00"}, headers=staff_headers
    )
    assert res.status_code == 400


def test_invalid_phone_rejected(client, staff_headers) -> None:
    """CT-APPT-10: unvollständige Nummer -> 422."""
    res = client.post("/api/appointments", json={**NEW, "customer_phone": "0461 12"}, headers=staff_headers)
    assert res.status_code == 422


def test_filter_by_status_and_delete(client, staff_headers) -> None:
    """CT-APPT-11"""
    a = _create(client, staff_headers)
    _create(client, staff_headers, requested_start=future_slot().isoformat())
    assert len(client.get("/api/appointments?status=offen", headers=staff_headers).json()) == 1
    assert client.delete(f"/api/appointments/{a['id']}", headers=staff_headers).status_code == 204
    assert client.get(f"/api/appointments/{a['id']}", headers=staff_headers).status_code == 404
