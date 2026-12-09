"""Auswertungen für die Statistik-Seite des Dashboards.

Gerechnet wird in Python über die Datensätze des Zeitraums – die Datenmengen eines
Betriebs sind klein, und so bleibt die Logik unabhängig von SQLite/PostgreSQL.
"""

from collections import Counter
from datetime import datetime, time, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, Conversation
from app.models.enums import AppointmentStatus, ConversationCategory, ConversationChannel
from app.schemas.dashboard import AppointmentFunnel, CountItem, DashboardAnalytics, DayCount

TOP_SERVICES = 5


def get_analytics(db: Session, days: int = 30, now: datetime | None = None) -> DashboardAnalytics:
    """Statistik der letzten ``days`` Tage.

    Enthält Gespräche je Tag, Kategorien, Stoßzeiten, Terminquote und den Vergleich zum Zeitraum davor.
    """
    now = now or now_local()
    first_day = now.date() - timedelta(days=days - 1)
    start = datetime.combine(first_day, time.min)

    convs = db.scalars(select(Conversation).where(Conversation.started_at >= start)).all()
    previous = db.scalar(
        select(func.count(Conversation.id)).where(
            Conversation.started_at >= start - timedelta(days=days), Conversation.started_at < start
        )
    )
    appts = db.scalars(select(AppointmentRequest).where(AppointmentRequest.created_at >= start)).all()
    callbacks = db.scalars(select(CallbackRequest).where(CallbackRequest.created_at >= start)).all()

    per_day = Counter(c.started_at.date() for c in convs)
    per_hour = Counter(c.started_at.hour for c in convs)
    categories = Counter(str(c.category) for c in convs)

    durations = [
        (c.ended_at - c.started_at).total_seconds()
        for c in convs
        # nachträglich dokumentierte Gespräche haben keine echte Dauer
        if c.channel != ConversationChannel.MANUELL and c.ended_at and c.ended_at >= c.started_at
    ]
    with_callback = {cb.conversation_id for cb in callbacks if cb.conversation_id is not None}

    status = Counter(a.status for a in appts)
    services = Counter(a.service_type.strip() for a in appts if a.service_type.strip())

    return DashboardAnalytics(
        days=days,
        conversations=len(convs),
        previous_conversations=previous or 0,
        calls_per_day=[
            DayCount(
                date=(first_day + timedelta(days=i)).isoformat(),
                count=per_day.get(first_day + timedelta(days=i), 0),
            )
            for i in range(days)
        ],
        calls_per_hour=[per_hour.get(h, 0) for h in range(24)],
        categories=[CountItem(key=str(cat), count=categories.get(str(cat), 0)) for cat in ConversationCategory],
        avg_duration_seconds=round(sum(durations) / len(durations)) if durations else None,
        without_callback_rate=(sum(1 for c in convs if c.id not in with_callback) / len(convs)) if convs else None,
        appointments=AppointmentFunnel(
            requested=len(appts),
            confirmed=status[AppointmentStatus.BESTAETIGT] + status[AppointmentStatus.ERLEDIGT],
            declined=status[AppointmentStatus.ABGELEHNT],
            cancelled=status[AppointmentStatus.STORNIERT],
            open=status[AppointmentStatus.OFFEN] + status[AppointmentStatus.VORGESCHLAGEN],
        ),
        top_services=[CountItem(key=k, count=v) for k, v in services.most_common(TOP_SERVICES)],
        callbacks=len(callbacks),
    )
