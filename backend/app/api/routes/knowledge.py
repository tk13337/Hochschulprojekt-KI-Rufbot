"""Wissensbasis pflegen: Einträge, aus denen die Sprach-KI ihre Antworten bezieht."""

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession
from app.models.enums import KnowledgeCategory
from app.schemas.knowledge import (
    KnowledgeEntryCreate,
    KnowledgeEntryRead,
    KnowledgeEntryUpdate,
    KnowledgeSearchHit,
)
from app.services import knowledge_service

router = APIRouter(prefix="/knowledge", tags=["Wissensbasis"])


@router.get("", response_model=list[KnowledgeEntryRead])
def list_entries(db: DbSession, _: CurrentUser, q: str | None = None, category: KnowledgeCategory | None = None):
    """Einträge, optional nach Suchbegriff und Kategorie gefiltert."""
    return knowledge_service.list_entries(db, q=q, category=category)


@router.get("/search", response_model=list[KnowledgeSearchHit])
def search(
    db: DbSession, _: CurrentUser, q: str = Query(min_length=1, max_length=300), limit: int = Query(3, ge=1, le=10)
):
    """Dieselbe Relevanzsuche, die der Sprachagent nutzt – zum Testen im Dashboard."""
    return [KnowledgeSearchHit(entry=e, score=s) for e, s in knowledge_service.search(db, q, limit=limit)]


@router.post("", response_model=KnowledgeEntryRead, status_code=status.HTTP_201_CREATED)
def create_entry(data: KnowledgeEntryCreate, db: DbSession, _: CurrentUser):
    """Legt einen Wissenseintrag an."""
    return knowledge_service.create_entry(db, data)


@router.get("/{entry_id}", response_model=KnowledgeEntryRead)
def get_entry(entry_id: int, db: DbSession, _: CurrentUser):
    """Ein Wissenseintrag. 404, wenn es ihn nicht gibt."""
    return knowledge_service.get_entry(db, entry_id)


@router.patch("/{entry_id}", response_model=KnowledgeEntryRead)
def update_entry(entry_id: int, data: KnowledgeEntryUpdate, db: DbSession, _: CurrentUser):
    """Ändert einen Wissenseintrag."""
    return knowledge_service.update_entry(db, entry_id, data)


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(entry_id: int, db: DbSession, _: CurrentUser) -> None:
    """Löscht einen Wissenseintrag."""
    knowledge_service.delete_entry(db, entry_id)
