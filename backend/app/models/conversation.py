"""Datenbankmodell für Gespräche."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.time import now_local
from app.database.base import Base, TimestampMixin, enum_type
from app.models.enums import ConversationCategory, ConversationChannel, ConversationStatus, Marker

if TYPE_CHECKING:
    from app.models.appointment import AppointmentRequest
    from app.models.callback import CallbackRequest
    from app.models.customer import Customer
    from app.models.tool_call import ConversationToolCall


class Conversation(TimestampMixin, Base):
    """Dokumentation eines Anrufs bzw. Web-Sprachgesprächs.

    Ein Gespräch entspricht einem eingehenden Anruf ("CallRequest"). Daraus
    können Terminanfragen und Rückrufwünsche entstehen.
    """

    __tablename__ = "conversations"

    id: Mapped[int] = mapped_column(primary_key=True)
    channel: Mapped[ConversationChannel] = mapped_column(enum_type(ConversationChannel))
    status: Mapped[ConversationStatus] = mapped_column(
        enum_type(ConversationStatus), default=ConversationStatus.OFFEN, index=True
    )
    category: Mapped[ConversationCategory] = mapped_column(
        enum_type(ConversationCategory), default=ConversationCategory.SONSTIGES, index=True
    )
    # Markierung durch Mitarbeiter, z. B. „dringend“ (US-37); höchstens eine je Vorgang
    marker: Mapped[Marker | None] = mapped_column(enum_type(Marker), index=True)
    caller_name: Mapped[str | None] = mapped_column(String(120))
    caller_phone: Mapped[str | None] = mapped_column(String(40))
    concern: Mapped[str | None] = mapped_column(Text)
    summary: Mapped[str | None] = mapped_column(Text)
    next_steps: Mapped[str | None] = mapped_column(Text)
    transcript: Mapped[str | None] = mapped_column(Text)
    started_at: Mapped[datetime] = mapped_column(default=now_local, index=True)
    ended_at: Mapped[datetime | None] = mapped_column()

    appointment_requests: Mapped[list["AppointmentRequest"]] = relationship(
        back_populates="conversation", passive_deletes=True
    )
    callback_requests: Mapped[list["CallbackRequest"]] = relationship(
        back_populates="conversation", passive_deletes=True
    )
    # Werkzeug-Aufrufe der KI in Reihenfolge (Qualitätsprüfung, US-33)
    tool_calls: Mapped[list["ConversationToolCall"]] = relationship(
        back_populates="conversation",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ConversationToolCall.id",
    )
    # Kunde zur Telefonnummer (nur lesend; gepflegt von customer_sync, ADR-15)
    customer: Mapped["Customer | None"] = relationship(
        primaryjoin="foreign(Conversation.caller_phone) == Customer.phone", viewonly=True, lazy="selectin"
    )
