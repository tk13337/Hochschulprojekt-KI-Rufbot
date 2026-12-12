"""Kennzahlen für die Dashboard-Startseite – ausschließlich aus echten Daten berechnet."""

from datetime import datetime, time, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, Conversation
from app.models.enums import AppointmentStatus, CallbackStatus, ConversationStatus, Marker
from app.schemas.dashboard import ActivityItem, DashboardStats
from app.services.conversation_service import close_stale_conversations

CATEGORY_LABELS = {
    "allgemeine_frage": "Allgemeine Frage",
    "terminwunsch": "Terminwunsch",
    "rueckrufwunsch": "Rückrufwunsch",
    "sonstiges": "Sonstiges",
}


def _count(db: Session, stmt) -> int:
    return int(db.scalar(stmt) or 0)


def get_stats(db: Session, now: datetime | None = None, activity_limit: int = 10) -> DashboardStats:
    """Kennzahlen der Übersicht und die letzten ``activity_limit`` Aktivitäten."""
    now = now or now_local()
    close_stale_conversations(db, now)
    today_start = datetime.combine(now.date(), time.min)
    tomorrow_start = today_start + timedelta(days=1)

    conversations_total = _count(db, select(func.count(Conversation.id)))
    conversations_today = _count(
        db,
        select(func.count(Conversation.id)).where(
            Conversation.started_at >= today_start, Conversation.started_at < tomorrow_start
        ),
    )
    callbacks_open = _count(
        db, select(func.count(CallbackRequest.id)).where(CallbackRequest.status != CallbackStatus.ERLEDIGT)
    )
    appointments_open = _count(
        db,
        select(func.count(AppointmentRequest.id)).where(
            or_(
                AppointmentRequest.status.in_([AppointmentStatus.OFFEN, AppointmentStatus.VORGESCHLAGEN]),
                AppointmentRequest.change_request.is_not(None),  # bestätigt, aber Kunde will verschieben
            )
        ),
    )
    resolved_total = (
        _count(db, select(func.count(Conversation.id)).where(Conversation.status == ConversationStatus.ERLEDIGT))
        + _count(db, select(func.count(CallbackRequest.id)).where(CallbackRequest.status == CallbackStatus.ERLEDIGT))
        + _count(
            db,
            select(func.count(AppointmentRequest.id)).where(AppointmentRequest.status == AppointmentStatus.ERLEDIGT),
        )
    )

    return DashboardStats(
        conversations_total=conversations_total,
        conversations_today=conversations_today,
        callbacks_open=callbacks_open,
        appointments_open=appointments_open,
        resolved_total=resolved_total,
        marker_counts=marker_counts(db),
        recent_activity=_recent_activity(db, activity_limit),
    )


# Abgeschlossene Vorgänge zählen bei den Markierungen nicht mehr mit
APPOINTMENT_DONE = (AppointmentStatus.ERLEDIGT, AppointmentStatus.ABGELEHNT, AppointmentStatus.STORNIERT)


def marker_counts(db: Session) -> dict[str, int]:
    """Offene Vorgänge (Gespräche, Terminanfragen, Rückrufe) je Markierung für die Seitenleiste (US-37)."""
    counts = {m.value: 0 for m in Marker}
    queries = (
        select(Conversation.marker, func.count()).where(Conversation.status != ConversationStatus.ERLEDIGT),
        select(AppointmentRequest.marker, func.count()).where(AppointmentRequest.status.not_in(APPOINTMENT_DONE)),
        select(CallbackRequest.marker, func.count()).where(CallbackRequest.status != CallbackStatus.ERLEDIGT),
    )
    for stmt in queries:
        column = stmt.selected_columns[0]
        for marker, n in db.execute(stmt.where(column.is_not(None)).group_by(column)):
            counts[Marker(marker).value] += n
    return counts


def _recent_activity(db: Session, limit: int) -> list[ActivityItem]:
    items: list[ActivityItem] = []
    for c in db.scalars(select(Conversation).order_by(Conversation.created_at.desc()).limit(limit)):
        who = c.caller_name or "Unbekannter Anrufer"
        items.append(
            ActivityItem(
                kind="conversation",
                id=c.id,
                title=f"Gespräch: {CATEGORY_LABELS.get(c.category, c.category)} – {who}",
                status=c.status,
                timestamp=c.created_at,
            )
        )
    for a in db.scalars(select(AppointmentRequest).order_by(AppointmentRequest.created_at.desc()).limit(limit)):
        items.append(
            ActivityItem(
                kind="appointment",
                id=a.id,
                title=f"Terminanfrage: {a.service_type} – {a.customer_name}",
                status=a.status,
                timestamp=a.created_at,
            )
        )
    for cb in db.scalars(select(CallbackRequest).order_by(CallbackRequest.created_at.desc()).limit(limit)):
        items.append(
            ActivityItem(
                kind="callback", id=cb.id, title=f"Rückrufwunsch: {cb.name}", status=cb.status, timestamp=cb.created_at
            )
        )
    items.sort(key=lambda i: i.timestamp, reverse=True)
    return items[:limit]
