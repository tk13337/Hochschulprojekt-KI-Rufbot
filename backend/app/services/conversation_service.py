"""Gesprächsdokumentation."""

from datetime import date, datetime, timedelta

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import ConflictError, NotFoundError
from app.core.time import day_bounds, now_local
from app.models import AppointmentRequest, Conversation
from app.models.enums import ConversationCategory, ConversationChannel, ConversationStatus, Marker
from app.schemas.conversation import ConversationCreate, ConversationUpdate


def get_conversation(db: Session, conversation_id: int) -> Conversation:
    """Lädt ein Gespräch mit Terminanfragen und Rückrufen. Wirft ``NotFoundError`` (HTTP 404)."""
    stmt = (
        select(Conversation)
        .where(Conversation.id == conversation_id)
        .options(
            selectinload(Conversation.appointment_requests).selectinload(AppointmentRequest.calendar_event),
            selectinload(Conversation.callback_requests),
        )
    )
    conv = db.scalars(stmt).first()
    if conv is None:
        raise NotFoundError("Gespräch nicht gefunden.")
    return conv


def list_conversations(
    db: Session,
    category: ConversationCategory | None = None,
    status: ConversationStatus | None = None,
    q: str | None = None,
    day: date | None = None,
    marker: Marker | None = None,
    limit: int = 200,
) -> list[Conversation]:
    """Gespräche (neueste zuerst) mit Filtern; schließt vorher verwaiste laufende Gespräche."""
    close_stale_conversations(db)
    stmt = select(Conversation)
    if marker is not None:
        stmt = stmt.where(Conversation.marker == marker)
    if category is not None:
        stmt = stmt.where(Conversation.category == category)
    if status is not None:
        stmt = stmt.where(Conversation.status == status)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Conversation.caller_name.ilike(like),
                Conversation.caller_phone.ilike(like),
                Conversation.concern.ilike(like),
                Conversation.summary.ilike(like),
            )
        )
    if day is not None:
        start, end = day_bounds(day)
        stmt = stmt.where(Conversation.started_at >= start, Conversation.started_at < end)
    stmt = stmt.order_by(Conversation.started_at.desc(), Conversation.id.desc()).limit(limit)
    return list(db.scalars(stmt))


def start_conversation(db: Session, channel: ConversationChannel) -> Conversation:
    """Wird beim Start eines Sprachgesprächs aufgerufen."""
    conv = Conversation(channel=channel, status=ConversationStatus.LAUFEND)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


def create_conversation(db: Session, data: ConversationCreate) -> Conversation:
    """Erfasst ein Gespräch manuell mit Status „offen“."""
    now = now_local()
    conv = Conversation(**data.model_dump(), status=ConversationStatus.OFFEN, started_at=now, ended_at=now)
    db.add(conv)
    db.commit()
    return get_conversation(db, conv.id)


def update_conversation(db: Session, conversation_id: int, data: ConversationUpdate) -> Conversation:
    """Übernimmt geänderte Angaben."""
    conv = get_conversation(db, conversation_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(conv, field, value)
    db.commit()
    return get_conversation(db, conversation_id)


def end_conversation(db: Session, conversation_id: int) -> Conversation:
    """Markiert ein laufendes Gespräch als beendet (Status -> ``offen`` zur Sichtung)."""
    conv = get_conversation(db, conversation_id)
    if conv.ended_at is None:
        conv.ended_at = now_local()
    if conv.status == ConversationStatus.LAUFEND:
        conv.status = ConversationStatus.OFFEN
    db.commit()
    return conv


STALE_AFTER = timedelta(minutes=15)  # länger als die maximale Gesprächsdauer des Agenten (10 Min.)
STALE_SUMMARY = "Kein Gesprächsabschluss übermittelt (Verbindung abgebrochen oder Fenster geschlossen)."


def close_stale_conversations(db: Session, now: datetime | None = None) -> int:
    """Schließt Gespräche, die seit mehr als 15 Minuten als „laufend“ markiert sind (DEF-010).

    Ursache solcher Einträge: Verbindungsabbruch oder geschlossenes Browserfenster,
    bevor das Ende gemeldet wurde. Sie werden zur Sichtung auf „offen“ gesetzt.
    """
    now = now or now_local()
    stale = db.scalars(
        select(Conversation).where(
            Conversation.status == ConversationStatus.LAUFEND, Conversation.started_at < now - STALE_AFTER
        )
    ).all()
    for conv in stale:
        conv.status = ConversationStatus.OFFEN
        conv.ended_at = conv.ended_at or conv.started_at + STALE_AFTER
        conv.summary = conv.summary or STALE_SUMMARY
    if stale:
        db.commit()
    return len(stale)


def delete_conversation(db: Session, conversation_id: int) -> None:
    """Löscht ein Gespräch (DSGVO-Löschung). Verknüpfte Anfragen bleiben ohne Verweis erhalten."""
    db.delete(get_conversation(db, conversation_id))
    db.commit()


def delete_finished(db: Session, ids: list[int]) -> int:
    """Löscht mehrere erledigte Gespräche auf einmal (alles oder nichts); Anfragen bleiben erhalten."""
    convs = list(db.scalars(select(Conversation).where(Conversation.id.in_(set(ids)))))
    if len(convs) != len(set(ids)):
        raise NotFoundError("Mindestens ein Gespräch wurde nicht gefunden.")
    open_ones = [c for c in convs if c.status != ConversationStatus.ERLEDIGT]
    if open_ones:
        raise ConflictError(f"{len(open_ones)} Gespräch(e) sind noch nicht erledigt und werden nicht gelöscht.")
    for conv in convs:
        db.delete(conv)
    db.commit()
    return len(convs)
