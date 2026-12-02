"""Gesprächsdokumentation."""

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import NotFoundError
from app.core.time import now_local
from app.models import AppointmentRequest, Conversation
from app.models.enums import ConversationCategory, ConversationChannel, ConversationStatus
from app.schemas.conversation import ConversationCreate, ConversationUpdate


def get_conversation(db: Session, conversation_id: int) -> Conversation:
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
    limit: int = 200,
) -> list[Conversation]:
    stmt = select(Conversation)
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
    now = now_local()
    conv = Conversation(**data.model_dump(), status=ConversationStatus.OFFEN, started_at=now, ended_at=now)
    db.add(conv)
    db.commit()
    return get_conversation(db, conv.id)


def update_conversation(db: Session, conversation_id: int, data: ConversationUpdate) -> Conversation:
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


def delete_conversation(db: Session, conversation_id: int) -> None:
    """Löscht ein Gespräch (DSGVO-Löschung). Verknüpfte Anfragen bleiben ohne Verweis erhalten."""
    db.delete(get_conversation(db, conversation_id))
    db.commit()
