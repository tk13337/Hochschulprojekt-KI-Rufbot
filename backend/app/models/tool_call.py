"""Protokoll der Werkzeug-Aufrufe der KI je Gespräch (Grundlage der Qualitätsprüfung, US-33)."""

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.conversation import Conversation


class ConversationToolCall(TimestampMixin, Base):
    """Ein Aufruf eines Bot-Werkzeugs (z. B. ``search_knowledge``) mit Ergebnis.

    ``detail`` enthält bei der Wissenssuche die Frage, bei Fehlern den Fehlercode – keine
    Kundendaten wie Name oder Telefonnummer. Einträge werden mit dem Gespräch gelöscht.
    """

    __tablename__ = "conversation_tool_calls"

    id: Mapped[int] = mapped_column(primary_key=True)
    conversation_id: Mapped[int] = mapped_column(ForeignKey("conversations.id", ondelete="CASCADE"), index=True)
    tool: Mapped[str] = mapped_column(String(60))
    ok: Mapped[bool] = mapped_column()
    detail: Mapped[str | None] = mapped_column(String(300))

    conversation: Mapped["Conversation"] = relationship(back_populates="tool_calls")
