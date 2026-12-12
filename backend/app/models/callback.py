"""Datenbankmodell für Rückrufwünsche."""

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_type
from app.models.enums import CallbackStatus, Marker

if TYPE_CHECKING:
    from app.models.conversation import Conversation
    from app.models.customer import Customer


class CallbackRequest(TimestampMixin, Base):
    """Rückrufwunsch eines Anrufers."""

    __tablename__ = "callback_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    conversation_id: Mapped[int | None] = mapped_column(ForeignKey("conversations.id", ondelete="SET NULL"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(40))
    reason: Mapped[str] = mapped_column(Text)
    preferred_time: Mapped[str | None] = mapped_column(String(200))
    staff_note: Mapped[str | None] = mapped_column(Text)
    status: Mapped[CallbackStatus] = mapped_column(enum_type(CallbackStatus), default=CallbackStatus.OFFEN, index=True)
    # Markierung durch Mitarbeiter, z. B. „dringend“ (US-37); höchstens eine je Vorgang
    marker: Mapped[Marker | None] = mapped_column(enum_type(Marker), index=True)

    conversation: Mapped["Conversation | None"] = relationship(back_populates="callback_requests")
    # Kunde zur Telefonnummer (nur lesend; gepflegt von customer_sync, ADR-15)
    customer: Mapped["Customer | None"] = relationship(
        primaryjoin="foreign(CallbackRequest.phone) == Customer.phone", viewonly=True, lazy="selectin"
    )
