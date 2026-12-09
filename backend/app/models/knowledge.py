"""Datenbankmodell für Einträge der Wissensbasis."""

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, enum_type
from app.models.enums import KnowledgeCategory


class KnowledgeBaseEntry(TimestampMixin, Base):
    """Ein Wissenseintrag, auf den der Sprachagent zugreifen darf.

    ``keywords`` enthält kommagetrennte Suchbegriffe/Synonyme, die die einfache
    Schlüsselwortsuche verbessern (z. B. "geöffnet, offen, wann").
    """

    __tablename__ = "knowledge_base_entries"

    id: Mapped[int] = mapped_column(primary_key=True)
    category: Mapped[KnowledgeCategory] = mapped_column(enum_type(KnowledgeCategory), index=True)
    title: Mapped[str] = mapped_column(String(200))
    content: Mapped[str] = mapped_column(Text)
    keywords: Mapped[str] = mapped_column(String(500), default="")
    is_active: Mapped[bool] = mapped_column(default=True)
