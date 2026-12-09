"""Löschfrist für personenbezogene Daten (Datenschutz, Speicherbegrenzung)."""

from datetime import timedelta

from sqlalchemy import select

from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, Conversation, Notification
from app.models.enums import (
    AppointmentStatus,
    CallbackStatus,
    ConversationChannel,
    NotificationChannel,
    NotificationEvent,
    NotificationStatus,
)
from app.services.retention_service import purge_expired

OLD = timedelta(days=120)


def _conv(db, age=OLD) -> Conversation:
    conv = Conversation(channel=ConversationChannel.WEB, transcript="Hallo", started_at=now_local() - age)
    db.add(conv)
    db.flush()
    return conv


def _appt(db, status, age=OLD, conv=None) -> AppointmentRequest:
    ts = now_local() - age
    appt = AppointmentRequest(
        customer_name="Test",
        customer_phone="0461 1",
        service_type="Inspektion",
        status=status,
        conversation_id=conv.id if conv else None,
        created_at=ts,
        updated_at=ts,
    )
    db.add(appt)
    db.flush()
    return appt


def _callback(db, status, age=OLD) -> CallbackRequest:
    ts = now_local() - age
    cb = CallbackRequest(name="Test", phone="0461 2", reason="Frage", status=status, created_at=ts, updated_at=ts)
    db.add(cb)
    db.flush()
    return cb


def test_ret_01_old_finished_records_are_deleted(db) -> None:
    done = _appt(db, AppointmentStatus.ERLEDIGT)
    db.add(
        Notification(
            appointment_request_id=done.id,
            channel=NotificationChannel.EMAIL,
            event=NotificationEvent.TERMIN_BESTAETIGT,
            recipient="a@b.test",
            subject="x",
            body="x",
            status=NotificationStatus.GESENDET,
            provider="brevo",
        )
    )
    _appt(db, AppointmentStatus.STORNIERT)
    _appt(db, AppointmentStatus.ABGELEHNT)
    _callback(db, CallbackStatus.ERLEDIGT)
    _conv(db)
    db.commit()

    result = purge_expired(db)

    assert result == {"appointments": 3, "callbacks": 1, "conversations": 1}
    assert db.scalars(select(AppointmentRequest)).all() == []
    assert db.scalars(select(Notification)).all() == []
    assert db.scalars(select(CallbackRequest)).all() == []
    assert db.scalars(select(Conversation)).all() == []


def test_ret_02_open_or_recent_records_are_kept(db) -> None:
    conv = _conv(db)  # alt, aber eine offene Anfrage hängt daran
    _appt(db, AppointmentStatus.OFFEN, conv=conv)
    _appt(db, AppointmentStatus.BESTAETIGT)
    _appt(db, AppointmentStatus.ERLEDIGT, age=timedelta(days=10))
    _callback(db, CallbackStatus.OFFEN)
    _callback(db, CallbackStatus.ERLEDIGT, age=timedelta(days=10))
    _conv(db, age=timedelta(days=10))
    db.commit()

    assert purge_expired(db) == {"appointments": 0, "callbacks": 0, "conversations": 0}
    assert len(db.scalars(select(AppointmentRequest)).all()) == 3
    assert len(db.scalars(select(CallbackRequest)).all()) == 2
    assert len(db.scalars(select(Conversation)).all()) == 2


def test_ret_03_dashboard_stats_enforce_retention(client, staff_headers, db) -> None:
    _appt(db, AppointmentStatus.ERLEDIGT)
    db.commit()
    assert client.get("/api/dashboard/stats", headers=staff_headers).status_code == 200
    assert db.scalars(select(AppointmentRequest)).all() == []
