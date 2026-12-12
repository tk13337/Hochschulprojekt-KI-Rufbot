"""Gespräche (Sprach-KI und manuell erfasste Telefonate) anzeigen, erfassen, bearbeiten, löschen."""

from datetime import date

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models.enums import ConversationCategory, ConversationStatus, Marker
from app.schemas.common import BulkDelete, BulkDeleteResult
from app.schemas.conversation import (
    ConversationCreate,
    ConversationListItem,
    ConversationRead,
    ConversationUpdate,
)
from app.services import conversation_service, quality_service

router = APIRouter(prefix="/conversations", tags=["Gespräche"])


@router.get("", response_model=list[ConversationListItem])
def list_conversations(
    db: DbSession,
    _: CurrentUser,
    category: ConversationCategory | None = None,
    status: ConversationStatus | None = None,
    q: str | None = None,
    day: date | None = None,
    marker: Marker | None = None,
):
    """Gesprächsliste mit Filter nach Kategorie, Status, Suchbegriff, Tag und Markierung."""
    return conversation_service.list_conversations(db, category=category, status=status, q=q, day=day, marker=marker)


@router.post("/delete-finished", response_model=BulkDeleteResult)
def delete_finished_conversations(data: BulkDelete, db: DbSession, _: CurrentUser):
    """Löscht mehrere erledigte Gespräche; daraus entstandene Anfragen bleiben erhalten."""
    return BulkDeleteResult(deleted=conversation_service.delete_finished(db, data.ids))


@router.post("", response_model=ConversationRead, status_code=status.HTTP_201_CREATED)
def create_conversation(data: ConversationCreate, db: DbSession, _: CurrentUser):
    """Erfasst ein Gespräch manuell (Kanal „manuell“)."""
    return conversation_service.create_conversation(db, data)


@router.get("/{conversation_id}", response_model=ConversationRead)
def get_conversation(conversation_id: int, db: DbSession, _: CurrentUser):
    """Ein Gespräch mit Zusammenfassung, Verlauf, daraus entstandenen Anfragen und Qualitätsprüfung."""
    conv = conversation_service.get_conversation(db, conversation_id)
    read = ConversationRead.model_validate(conv)
    read.quality = quality_service.evaluate(conv)
    return read


@router.patch("/{conversation_id}", response_model=ConversationRead)
def update_conversation(conversation_id: int, data: ConversationUpdate, db: DbSession, _: CurrentUser):
    """Ändert Status, Kategorie, Markierung, Anrufer oder Zusammenfassung."""
    return conversation_service.update_conversation(db, conversation_id, data)


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation_id: int, db: DbSession, _: CurrentUser) -> None:
    """Löscht ein Gespräch."""
    conversation_service.delete_conversation(db, conversation_id)
