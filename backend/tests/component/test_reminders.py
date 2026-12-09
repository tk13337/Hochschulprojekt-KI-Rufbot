"""Erinnerungsmail am Vortag (REM-01 bis REM-04)."""

from datetime import datetime, timedelta

import pytest
from sqlalchemy import select

from app.core.config import get_settings
from app.models import AppointmentRequest, Notification
from app.models.enums import AppointmentStatus, NotificationEvent, NotificationStatus
from app.notifications.providers import DemoEmailProvider
from app.services.notification_service import send_reminders

NOW = datetime(2026, 12, 9, 16, 0)


def _appt(
    db, start, status=AppointmentStatus.BESTAETIGT, email="kunde@example.test", code="NW-1"
) -> AppointmentRequest:
    appt = AppointmentRequest(
        customer_name="Erika",
        customer_phone="0461 1",
        customer_email=email,
        service_type="Inspektion",
        status=status,
        requested_start=start,
        requested_end=start + timedelta(hours=1),
        reference_code=code,
    )
    db.add(appt)
    db.commit()
    return appt


def test_rem_01_only_confirmed_appointments_tomorrow_with_email(db) -> None:
    due = _appt(db, datetime(2026, 12, 10, 9, 30), code="NW-1")
    _appt(db, datetime(2026, 12, 11, 9, 30), code="NW-2")  # übermorgen
    _appt(db, datetime(2026, 12, 10, 11, 0), status=AppointmentStatus.VORGESCHLAGEN, code="NW-3")
    _appt(db, datetime(2026, 12, 10, 13, 0), email=None, code="NW-4")

    assert send_reminders(db, now=NOW, provider=DemoEmailProvider()) == 1

    [n] = db.scalars(select(Notification)).all()
    assert n.appointment_request_id == due.id
    assert n.event == NotificationEvent.TERMIN_ERINNERUNG
    assert n.status == NotificationStatus.SIMULIERT
    assert "morgen" in n.subject and "10.12.2026" in n.body and "termin?vorgang=NW-1" in n.body


def test_rem_02_each_appointment_is_reminded_only_once(db) -> None:
    _appt(db, datetime(2026, 12, 10, 9, 30))
    assert send_reminders(db, now=NOW, provider=DemoEmailProvider()) == 1
    assert send_reminders(db, now=NOW, provider=DemoEmailProvider()) == 0
    assert len(db.scalars(select(Notification)).all()) == 1


@pytest.fixture
def cron_secret(monkeypatch):
    monkeypatch.setattr(get_settings(), "cron_secret", "geheim-123")
    return "geheim-123"


def test_rem_03_cron_endpoint_requires_secret(client, cron_secret) -> None:
    assert client.get("/api/cron/reminders").status_code == 401
    assert client.get("/api/cron/reminders", headers={"Authorization": "Bearer falsch"}).status_code == 401
    res = client.get("/api/cron/reminders", headers={"Authorization": f"Bearer {cron_secret}"})
    assert res.status_code == 200 and res.json() == {"reminders": 0}


def test_rem_04_cron_endpoint_disabled_without_secret(client, monkeypatch) -> None:
    monkeypatch.setattr(get_settings(), "cron_secret", "")
    assert client.get("/api/cron/reminders", headers={"Authorization": "Bearer "}).status_code == 503
