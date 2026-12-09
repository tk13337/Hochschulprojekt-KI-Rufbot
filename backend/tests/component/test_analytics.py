"""Statistik-Auswertung des Dashboards (AN-01 bis AN-06)."""

from datetime import timedelta

from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, Conversation
from app.models.enums import AppointmentStatus, ConversationCategory, ConversationChannel
from app.services.analytics_service import get_analytics


def _conv(
    db, days_ago=0, hour=10, minutes=3, category=ConversationCategory.ALLGEMEINE_FRAGE
) -> Conversation:
    start = (now_local() - timedelta(days=days_ago)).replace(hour=hour, minute=0, second=0)
    conv = Conversation(
        channel=ConversationChannel.WEB,
        category=category,
        started_at=start,
        ended_at=start + timedelta(minutes=minutes),
    )
    db.add(conv)
    db.flush()
    return conv


def _appt(db, status, service="Inspektion") -> None:
    db.add(
        AppointmentRequest(
            customer_name="Test", customer_phone="0461 1", service_type=service, status=status
        )
    )


def test_an_01_counts_per_day_hour_and_category(db) -> None:
    _conv(db, days_ago=0, hour=9)
    _conv(db, days_ago=0, hour=9, category=ConversationCategory.TERMINWUNSCH)
    _conv(db, days_ago=2, hour=15)
    _conv(db, days_ago=40, hour=15)  # außerhalb des Zeitraums
    db.commit()

    a = get_analytics(db, days=30)

    assert a.conversations == 3
    assert len(a.calls_per_day) == 30
    assert a.calls_per_day[-1].count == 2 and a.calls_per_day[-3].count == 1
    assert a.calls_per_hour[9] == 2 and a.calls_per_hour[15] == 1
    cats = {c.key: c.count for c in a.categories}
    assert cats == {"allgemeine_frage": 2, "terminwunsch": 1, "rueckrufwunsch": 0, "sonstiges": 0}
    assert a.avg_duration_seconds == 180


def test_an_05_manual_conversations_do_not_count_for_duration(db) -> None:
    conv = _conv(db, minutes=10)
    conv.channel = ConversationChannel.MANUELL
    db.commit()
    a = get_analytics(db)
    assert a.conversations == 1 and a.avg_duration_seconds is None


def test_an_02_appointment_funnel_and_top_services(db) -> None:
    for status in (
        AppointmentStatus.OFFEN,
        AppointmentStatus.BESTAETIGT,
        AppointmentStatus.ERLEDIGT,
        AppointmentStatus.ABGELEHNT,
        AppointmentStatus.STORNIERT,
    ):
        _appt(db, status)
    _appt(db, AppointmentStatus.OFFEN, service="Reifenwechsel")
    db.commit()

    a = get_analytics(db)

    f = a.appointments
    assert (f.requested, f.confirmed, f.declined, f.cancelled, f.open) == (6, 2, 1, 1, 2)
    assert [(s.key, s.count) for s in a.top_services] == [("Inspektion", 5), ("Reifenwechsel", 1)]


def test_an_03_rate_without_callback(db) -> None:
    c1 = _conv(db)
    _conv(db)
    db.add(CallbackRequest(name="T", phone="0461 2", reason="Frage", conversation_id=c1.id))
    db.commit()

    a = get_analytics(db)
    assert a.without_callback_rate == 0.5
    assert a.callbacks == 1


def test_an_04_endpoint_requires_login_and_validates_range(client, staff_headers) -> None:
    assert client.get("/api/dashboard/analytics").status_code == 401
    assert client.get("/api/dashboard/analytics?days=3", headers=staff_headers).status_code == 422
    res = client.get("/api/dashboard/analytics?days=7", headers=staff_headers)
    assert res.status_code == 200
    body = res.json()
    assert (
        body["conversations"] == 0
        and body["avg_duration_seconds"] is None
        and body["without_callback_rate"] is None
    )


def test_an_06_previous_period_for_comparison(db) -> None:
    _conv(db, days_ago=1)
    _conv(db, days_ago=8)  # Vorzeitraum bei 7 Tagen
    _conv(db, days_ago=10)  # Vorzeitraum bei 7 Tagen
    _conv(db, days_ago=20)  # weder noch
    db.commit()
    result = get_analytics(db, days=7)
    assert result.conversations == 1
    assert result.previous_conversations == 2
