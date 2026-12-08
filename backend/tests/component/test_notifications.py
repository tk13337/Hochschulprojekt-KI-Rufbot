"""CT-NOTIF / CT-STATUS: Kundenbenachrichtigungen, Vorgangsnummer und Termin-Statusseite."""

import re

import httpx
import pytest

from app.api.routes import public as public_routes
from app.core.rate_limit import RateLimiter
from app.models import AppointmentRequest
from app.models.enums import NotificationEvent, NotificationStatus
from app.notifications.providers import BREVO_SEND_URL, BrevoEmailProvider, DemoEmailProvider
from app.notifications.templates import build_message
from app.services import notification_service
from app.services.company_service import get_company
from tests.conftest import future_slot

NEW = {"customer_name": "Erika Test", "customer_phone": "0461 123456", "service_type": "Inspektion"}


@pytest.fixture(autouse=True)
def _reset_status_limiter():
    public_routes.status_limiter.reset()


def _create(client, headers, **extra) -> dict:
    res = client.post("/api/appointments", json={**NEW, **extra}, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


def _mock_brevo(status_code: int, body: dict, seen: list) -> httpx.Client:
    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(status_code, json=body)

    return httpx.Client(transport=httpx.MockTransport(handler))


# --- Vorgangsnummer ------------------------------------------------------------


def test_reference_code_is_created_and_unique(client, staff_headers) -> None:
    """CT-NOTIF-01: jede Terminanfrage erhält eine eindeutige, vorlesbare Vorgangsnummer."""
    codes = {_create(client, staff_headers)["reference_code"] for _ in range(5)}
    assert len(codes) == 5
    assert all(re.fullmatch(r"NW-\d{5}", c) for c in codes)


def test_email_is_optional_validated_and_editable(client, staff_headers) -> None:
    """CT-NOTIF-02: E-Mail optional; ungültige Adresse -> 422; leerer Text entfernt die Adresse."""
    assert _create(client, staff_headers)["customer_email"] is None
    appt = _create(client, staff_headers, customer_email="Erika@Beispiel.test")
    assert appt["customer_email"] == "erika@beispiel.test"
    bad = client.post("/api/appointments", json={**NEW, "customer_email": "erika@"}, headers=staff_headers)
    assert bad.status_code == 422
    cleared = client.patch(f"/api/appointments/{appt['id']}", json={"customer_email": ""}, headers=staff_headers)
    assert cleared.json()["customer_email"] is None


# --- Benachrichtigung bei Statuswechsel ------------------------------------------


def test_confirm_with_notify_sends_in_demo_mode(client, staff_headers) -> None:
    """CT-NOTIF-03: Bestätigen mit Häkchen -> Benachrichtigung (ohne Brevo: 'simuliert') wird protokolliert."""
    appt = _create(
        client, staff_headers, customer_email="kunde@beispiel.test", requested_start=future_slot().isoformat()
    )
    res = client.post(
        f"/api/appointments/{appt['id']}/status", json={"status": "bestaetigt", "notify": True}, headers=staff_headers
    )
    body = res.json()
    assert body["status"] == "bestaetigt"
    [note] = body["notifications"]
    assert note["status"] == "simuliert" and note["provider"] == "demo"
    assert note["recipient"] == "kunde@beispiel.test" and note["event"] == "termin_bestaetigt"
    assert appt["reference_code"] in note["subject"] and "Uhr" in note["body"]


def test_no_notification_without_checkbox_or_email(client, staff_headers) -> None:
    """CT-NOTIF-04: ohne Häkchen oder ohne E-Mail wird nichts verschickt; Vorschau erklärt warum."""
    a = _create(client, staff_headers, customer_email="kunde@beispiel.test", requested_start=future_slot().isoformat())
    res = client.post(f"/api/appointments/{a['id']}/status", json={"status": "bestaetigt"}, headers=staff_headers)
    assert res.json()["notifications"] == []

    b = _create(client, staff_headers, requested_start=future_slot(14, 30).isoformat())
    preview = client.get(
        f"/api/appointments/{b['id']}/notification-preview", params={"status": "bestaetigt"}, headers=staff_headers
    ).json()
    assert preview["available"] is False and "telefonisch" in preview["reason"]
    res = client.post(
        f"/api/appointments/{b['id']}/status", json={"status": "bestaetigt", "notify": True}, headers=staff_headers
    )
    assert res.status_code == 200 and res.json()["notifications"] == []


def test_reject_and_reschedule_notifications(client, staff_headers) -> None:
    """CT-NOTIF-05: Ablehnen und neuer Terminvorschlag erzeugen passende Nachrichten."""
    a = _create(client, staff_headers, customer_email="kunde@beispiel.test")
    res = client.post(
        f"/api/appointments/{a['id']}/propose",
        json={"start": future_slot().isoformat(), "notify": True},
        headers=staff_headers,
    )
    assert res.json()["notifications"][-1]["event"] == "termin_geaendert"
    res = client.post(
        f"/api/appointments/{a['id']}/status", json={"status": "abgelehnt", "notify": True}, headers=staff_headers
    )
    last = res.json()["notifications"][-1]
    assert last["event"] == "termin_abgelehnt" and "nicht bestätigen" in last["body"]


def test_preview_rejects_status_without_notification(client, staff_headers) -> None:
    """CT-NOTIF-06"""
    a = _create(client, staff_headers)
    res = client.get(
        f"/api/appointments/{a['id']}/notification-preview", params={"status": "erledigt"}, headers=staff_headers
    )
    assert res.status_code == 400


# --- Brevo-Adapter (echte API wird gemockt) ---------------------------------------


def _appointment(db, email: str | None = "kunde@beispiel.test") -> AppointmentRequest:
    appt = AppointmentRequest(
        customer_name="Erika Test",
        customer_phone="+49461123456",
        customer_email=email,
        service_type="Ölwechsel",
        reference_code="NW-55555",
    )
    db.add(appt)
    db.commit()
    return appt


def test_brevo_request_format_and_success(db) -> None:
    """CT-NOTIF-07: korrekter Endpunkt, Header api-key, Absender/Empfänger; 201 -> 'gesendet' mit messageId."""
    seen: list[httpx.Request] = []
    provider = BrevoEmailProvider(
        "brevo-key",
        "absender@beispiel.test",
        "NordWerk Kfz-Service (Demo)",
        client=_mock_brevo(201, {"messageId": "<abc@relay>"}, seen),
    )
    record = notification_service.notify(db, _appointment(db), NotificationEvent.TERMIN_BESTAETIGT, provider)
    assert record.status == NotificationStatus.GESENDET and record.provider_message_id == "<abc@relay>"
    req = seen[0]
    assert str(req.url) == BREVO_SEND_URL and req.headers["api-key"] == "brevo-key"
    payload = httpx.Response(200, content=req.content).json()
    assert payload["sender"] == {"email": "absender@beispiel.test", "name": "NordWerk Kfz-Service (Demo)"}
    assert payload["to"] == [{"email": "kunde@beispiel.test", "name": "Erika Test"}]
    assert "NW-55555" in payload["subject"] and payload["textContent"]


def test_brevo_error_is_logged_not_raised(db) -> None:
    """CT-NOTIF-08: abgelehnter Versand wird als 'fehlgeschlagen' mit Grund protokolliert (kein Absturz)."""
    provider = BrevoEmailProvider(
        "k",
        "absender@beispiel.test",
        "X",
        client=_mock_brevo(400, {"code": "unauthorized", "message": "Key not found"}, []),
    )
    record = notification_service.notify(db, _appointment(db), NotificationEvent.TERMIN_ABGELEHNT, provider)
    assert record.status == NotificationStatus.FEHLGESCHLAGEN and "Key not found" in record.error


def test_templates_mark_fictional_company(db) -> None:
    """UT-NOTIF-01: Nachrichten nennen Firma ohne Zusatz und weisen auf das Hochschulprojekt hin."""
    msg = build_message(NotificationEvent.TERMIN_BESTAETIGT, _appointment(db), get_company(db))
    assert "NordWerk Kfz-Service" in msg.body and "(fiktives" not in msg.subject
    assert "Hochschulprojekt" in msg.body and "Guten Tag Erika Test" in msg.body
    assert DemoEmailProvider().send("a@b.test", "A", "s", "t").simulated


# --- Termin-Statusseite --------------------------------------------------------------


def test_status_page_with_reference_and_phone(client, staff_headers) -> None:
    """CT-STATUS-01: Vorgangsnummer + Telefonnummer -> Status, ohne persönliche Daten."""
    a = _create(client, staff_headers, requested_start=future_slot().isoformat())
    res = client.post(
        "/api/public/appointment-status",
        json={"reference_code": a["reference_code"].lower(), "phone": "0461 / 12 34 56"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "vorgeschlagen" and "Bestätigung" in body["status_text"] and body["slot"]
    assert "Erika" not in res.text and "+49" not in res.text


@pytest.mark.parametrize("phone", ["0461 999999", "12"])
def test_status_page_wrong_phone_gives_same_error(client, staff_headers, phone: str) -> None:
    """CT-STATUS-02: falsche Telefonnummer -> gleiche Meldung wie unbekannte Vorgangsnummer."""
    a = _create(client, staff_headers)
    wrong = client.post("/api/public/appointment-status", json={"reference_code": a["reference_code"], "phone": phone})
    unknown = client.post("/api/public/appointment-status", json={"reference_code": "NW-00000", "phone": "0461 123456"})
    assert wrong.status_code == unknown.status_code == 404
    assert wrong.json() == unknown.json()


def test_status_page_rate_limit(client, monkeypatch) -> None:
    """CT-STATUS-03: Durchprobieren von Vorgangsnummern wird begrenzt."""
    monkeypatch.setattr(public_routes, "status_limiter", RateLimiter(max_calls=2, window_seconds=600))
    for _ in range(2):
        client.post("/api/public/appointment-status", json={"reference_code": "NW-1", "phone": "0461 123456"})
    res = client.post("/api/public/appointment-status", json={"reference_code": "NW-1", "phone": "0461 123456"})
    assert res.status_code == 429


# --- Bot-Werkzeug ---------------------------------------------------------------------


def test_voice_tool_stores_email_and_returns_reference(client, voice_session, staff_headers) -> None:
    """CT-TOOL-08: Bot speichert optionale E-Mail und nennt die Vorgangsnummer; ungültige E-Mail -> Rückfrage."""
    _, h = voice_session
    bad = client.post(
        "/api/voice/tools/create_appointment_request", headers=h, json={**NEW, "customer_email": "tom punkt mueller"}
    ).json()
    assert bad["error"] == "invalid_email"

    ok = client.post(
        "/api/voice/tools/create_appointment_request",
        headers=h,
        json={**NEW, "customer_email": "Tom.Mueller@Beispiel.test"},
    ).json()
    assert ok["success"] and re.fullmatch(r"NW-\d{5}", ok["reference_code"])
    assert ok["email_notification"] is True and ok["reference_code"] in ok["message"]
    stored = client.get(f"/api/appointments/{ok['appointment_id']}", headers=staff_headers).json()
    assert stored["customer_email"] == "tom.mueller@beispiel.test"

    without = client.post("/api/voice/tools/create_appointment_request", headers=h, json=NEW).json()
    assert without["email_notification"] is False and "Terminstatus" in without["message"]
