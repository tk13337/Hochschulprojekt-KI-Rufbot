"""CT-SELF: Kunden sagen Termine selbst ab oder wünschen einen anderen Termin (Termin-Statusseite)."""

import pytest
from sqlalchemy import select

from app.api.routes import public as public_routes
from app.core.config import get_settings
from app.models import AppointmentRequest, CalendarEvent, Notification
from app.models.enums import NotificationEvent, NotificationStatus
from app.notifications.templates import build_message, status_link
from app.services.company_service import get_company
from tests.conftest import future_slot

NEW = {"customer_name": "Erika Test", "customer_phone": "0461 123456", "service_type": "Inspektion"}
AUTH = {"phone": "0461 123456"}


@pytest.fixture(autouse=True)
def _reset_status_limiter():
    public_routes.status_limiter.reset()


def _create(client, headers, **extra) -> dict:
    res = client.post("/api/appointments", json={**NEW, **extra}, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


def test_customer_cancels_and_slot_is_released(client, staff_headers, db) -> None:
    """CT-SELF-01: Absage -> Status „storniert“, Zeitfenster frei, Grund für Mitarbeiter sichtbar, Bestätigungsmail."""
    a = _create(client, staff_headers, requested_start=future_slot().isoformat(), customer_email="erika@beispiel.test")
    assert db.scalar(select(CalendarEvent).where(CalendarEvent.appointment_request_id == a["id"])) is not None

    res = client.post(
        "/api/public/appointment-cancel",
        json={"reference_code": a["reference_code"], **AUTH, "reason": "Bin krank"},
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["appointment"]["status"] == "storniert" and body["appointment"]["can_change"] is False
    assert "E-Mail" in body["message"]

    db.expire_all()
    appt = db.get(AppointmentRequest, a["id"])
    assert db.scalar(select(CalendarEvent).where(CalendarEvent.appointment_request_id == a["id"])) is None
    assert "Bin krank" in (appt.notes or "")
    mail = db.scalars(select(Notification).where(Notification.appointment_request_id == a["id"])).one()
    assert mail.event == NotificationEvent.TERMIN_STORNIERT and mail.status == NotificationStatus.SIMULIERT

    # Freigegebenes Zeitfenster kann neu vergeben werden (keine Doppelbuchung durch Altlast)
    _create(client, staff_headers, customer_phone="0461 654321", requested_start=future_slot().isoformat())


def test_cancel_twice_or_after_completion_is_rejected(client, staff_headers) -> None:
    """CT-SELF-02: Abgesagte, abgelehnte oder erledigte Termine können online nicht mehr geändert werden."""
    a = _create(client, staff_headers)
    payload = {"reference_code": a["reference_code"], **AUTH}
    assert client.post("/api/public/appointment-cancel", json=payload).status_code == 200
    assert client.post("/api/public/appointment-cancel", json=payload).status_code == 409
    again = client.post("/api/public/appointment-change-request", json={**payload, "wish": "Freitag"})
    assert again.status_code == 409


def test_cancel_requires_matching_phone(client, staff_headers) -> None:
    """CT-SELF-03: Ohne passende Telefonnummer kein Absagen – gleiche Meldung wie bei unbekannter Nummer."""
    a = _create(client, staff_headers)
    wrong = client.post(
        "/api/public/appointment-cancel", json={"reference_code": a["reference_code"], "phone": "0461 999999"}
    )
    unknown = client.post("/api/public/appointment-cancel", json={"reference_code": "NW-00000", **AUTH})
    assert wrong.status_code == unknown.status_code == 404
    assert wrong.json() == unknown.json()
    status = client.post("/api/public/appointment-status", json={"reference_code": a["reference_code"], **AUTH})
    assert status.json()["status"] == "offen"


def test_change_request_is_recorded_on_appointment(client, staff_headers) -> None:
    """CT-SELF-04: Änderungswunsch wird an der Terminanfrage vorgemerkt; der bisherige Termin bleibt bestehen."""
    a = _create(client, staff_headers, requested_start=future_slot().isoformat())
    res = client.post(
        "/api/public/appointment-change-request",
        json={"reference_code": a["reference_code"], **AUTH, "wish": "Lieber nächste Woche vormittags"},
    )
    assert res.status_code == 201, res.text
    info = res.json()["appointment"]
    assert info["status"] == "vorgeschlagen" and info["change_request"] == "Lieber nächste Woche vormittags"

    stored = client.get(f"/api/appointments/{a['id']}", headers=staff_headers).json()
    assert stored["change_request"] == "Lieber nächste Woche vormittags" and stored["change_requested_at"]
    assert stored["requested_start"] == a["requested_start"]  # alter Termin unverändert
    assert client.get("/api/callbacks", headers=staff_headers).json() == []  # kein Umweg über Rückrufe
    assert client.get("/api/dashboard/stats", headers=staff_headers).json()["appointments_open"] == 1


def test_confirmed_appointment_with_wish_follows_normal_process(client, staff_headers) -> None:
    """CT-SELF-07: Bestätigter Termin + Änderungswunsch -> neues Zeitfenster -> wieder „vorgeschlagen“ -> bestätigen.

    Altes Zeitfenster wird frei, Wunsch ist erledigt. Ohne Wunsch bleibt ein bestätigter Termin fest.
    """
    a = _create(client, staff_headers, requested_start=future_slot(hour=9).isoformat())
    ok = client.post(f"/api/appointments/{a['id']}/status", json={"status": "bestaetigt"}, headers=staff_headers)
    assert ok.status_code == 200
    new_slot = future_slot(hour=14).isoformat()
    locked = client.post(f"/api/appointments/{a['id']}/propose", json={"start": new_slot}, headers=staff_headers)
    assert locked.status_code == 409  # ohne Kundenwunsch nicht verschiebbar

    client.post(
        "/api/public/appointment-change-request",
        json={"reference_code": a["reference_code"], **AUTH, "wish": "Nachmittags bitte"},
    )
    moved = client.post(f"/api/appointments/{a['id']}/propose", json={"start": new_slot}, headers=staff_headers)
    assert moved.status_code == 200, moved.text
    body = moved.json()
    assert body["status"] == "vorgeschlagen" and body["change_request"] is None
    assert body["requested_start"].startswith(new_slot[:16])

    # Altes Zeitfenster ist wieder frei
    _create(client, staff_headers, customer_phone="0461 654321", requested_start=future_slot(hour=9).isoformat())
    confirmed = client.post(f"/api/appointments/{a['id']}/status", json={"status": "bestaetigt"}, headers=staff_headers)
    assert confirmed.json()["status"] == "bestaetigt"


def test_staff_can_dismiss_change_request(client, staff_headers) -> None:
    """CT-SELF-08: „Wunsch erledigt“ (z. B. nach Telefonat) entfernt die Vormerkung, Termin bleibt."""
    a = _create(client, staff_headers)
    client.post(
        "/api/public/appointment-change-request",
        json={"reference_code": a["reference_code"], **AUTH, "wish": "Doch lieber Freitag"},
    )
    res = client.patch(f"/api/appointments/{a['id']}", json={"change_request": None}, headers=staff_headers)
    assert res.status_code == 200
    assert res.json()["change_request"] is None and res.json()["change_requested_at"] is None
    bad = client.patch(f"/api/appointments/{a['id']}", json={"change_request": "x"}, headers=staff_headers)
    assert bad.status_code == 422  # setzen dürfen nur Kunden über die Statusseite


def test_staff_can_record_phone_cancellation(client, staff_headers) -> None:
    """CT-SELF-05: Sagt ein Kunde telefonisch ab, setzt der Mitarbeiter denselben Status im Dashboard."""
    a = _create(client, staff_headers)
    res = client.post(f"/api/appointments/{a['id']}/status", json={"status": "storniert"}, headers=staff_headers)
    assert res.status_code == 200 and res.json()["status"] == "storniert"


def test_mail_contains_direct_status_link(db, monkeypatch) -> None:
    """CT-SELF-06: Bestätigungs- und Vorschlagsmail enthalten den Direktlink mit Vorgangsnummer – ohne Telefonnummer."""
    monkeypatch.setattr(get_settings(), "public_site_url", "https://werkstatt.test/")
    appt = AppointmentRequest(customer_name="Erika", customer_phone="+49461123456", service_type="Inspektion")
    appt.reference_code = "NW-48213"
    link = "https://werkstatt.test/termin?vorgang=NW-48213"
    assert status_link(appt) == link
    company = get_company(db)
    for event in (NotificationEvent.TERMIN_BESTAETIGT, NotificationEvent.TERMIN_GEAENDERT):
        body = build_message(event, appt, company).body
        assert link in body and "461123456" not in body
    assert link not in build_message(NotificationEvent.TERMIN_ABGELEHNT, appt, company).body
