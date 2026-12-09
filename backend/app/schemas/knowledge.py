"""Ein- und Ausgabeformate für die Wissensbasis."""

from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import KnowledgeCategory
from app.schemas.common import ORMModel


class KnowledgeEntryBase(BaseModel):
    """Gemeinsame Felder eines Wissenseintrags."""

    category: KnowledgeCategory
    title: str = Field(min_length=2, max_length=200)
    content: str = Field(min_length=2, max_length=5000)
    keywords: str = Field(default="", max_length=500)
    is_active: bool = True


class KnowledgeEntryCreate(KnowledgeEntryBase):
    """Neuer Wissenseintrag."""

    pass


class KnowledgeEntryUpdate(BaseModel):
    """Änderbare Felder (nur gesetzte Felder werden übernommen)."""

    category: KnowledgeCategory | None = None
    title: str | None = Field(default=None, min_length=2, max_length=200)
    content: str | None = Field(default=None, min_length=2, max_length=5000)
    keywords: str | None = Field(default=None, max_length=500)
    is_active: bool | None = None


class KnowledgeEntryRead(ORMModel, KnowledgeEntryBase):
    """Gespeicherter Wissenseintrag."""

    id: int
    created_at: datetime
    updated_at: datetime


class PublicKnowledgeEntry(ORMModel):
    """Öffentliche Sicht auf einen Wissenseintrag – ohne interne Suchbegriffe."""

    id: int
    category: KnowledgeCategory
    title: str
    content: str


class KnowledgeSearchHit(BaseModel):
    """Suchtreffer mit Relevanzwert."""

    entry: KnowledgeEntryRead
    score: float
