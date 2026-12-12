"""Datenbankmodell für Terminanfragen."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_type
from app.models.enums import AppointmentStatus, Marker

if TYPE_CHECKING:
    from app.models.calendar_event import CalendarEvent
    from app.models.conversation import Conversation
    from app.models.customer import Customer
    from app.models.notification import Notification


class AppointmentRequest(TimestampMixin, Base):
    """Terminwunsch eines Kunden.

    Eine Terminanfrage ist **keine** Buchung. ``requested_start``/``requested_end``
    werden gesetzt, sobald ein konkretes Zeitfenster vorgeschlagen wurde; dann
    existiert ein reservierter Kalendereintrag, der Doppelbuchungen verhindert.
    """

    __tablename__ = "appointment_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    conversation_id: Mapped[int | None] = mapped_column(ForeignKey("conversations.id", ondelete="SET NULL"), index=True)
    customer_name: Mapped[str] = mapped_column(String(120))
    customer_phone: Mapped[str] = mapped_column(String(40))
    # Optional: für Benachrichtigungen per E-Mail (Datensparsamkeit: nur wenn der Kunde es wünscht)
    customer_email: Mapped[str | None] = mapped_column(String(255))
    # Vorgangsnummer für Kunden (z. B. "NW-48213"), u. a. für die Termin-Statusseite
    reference_code: Mapped[str | None] = mapped_column(String(16), unique=True, index=True)
    service_type: Mapped[str] = mapped_column(String(200))
    preferred_period: Mapped[str | None] = mapped_column(String(300))
    requested_start: Mapped[datetime | None] = mapped_column()
    requested_end: Mapped[datetime | None] = mapped_column()
    notes: Mapped[str | None] = mapped_column(Text)
    staff_note: Mapped[str | None] = mapped_column(Text)
    # Änderungswunsch des Kunden (Statusseite) – bleibt vorgemerkt, bis ein Mitarbeiter ein neues Zeitfenster
    # vorschlägt, den Wunsch als erledigt markiert oder der Termin abgeschlossen ist
    change_request: Mapped[str | None] = mapped_column(Text)
    change_requested_at: Mapped[datetime | None] = mapped_column()
    status: Mapped[AppointmentStatus] = mapped_column(
        enum_type(AppointmentStatus), default=AppointmentStatus.OFFEN, index=True
    )
    # Markierung durch Mitarbeiter, z. B. „dringend“ (US-37); höchstens eine je Vorgang
    marker: Mapped[Marker | None] = mapped_column(enum_type(Marker), index=True)

    conversation: Mapped["Conversation | None"] = relationship(back_populates="appointment_requests")
    # Kunde zur Telefonnummer (nur lesend; gepflegt von customer_sync, ADR-15)
    customer: Mapped["Customer | None"] = relationship(
        primaryjoin="foreign(AppointmentRequest.customer_phone) == Customer.phone", viewonly=True, lazy="selectin"
    )
    calendar_event: Mapped["CalendarEvent | None"] = relationship(
        back_populates="appointment_request", cascade="all, delete-orphan", uselist=False
    )
    notifications: Mapped[list["Notification"]] = relationship(
        back_populates="appointment_request",
        cascade="all, delete-orphan",
        order_by="Notification.created_at",
    )
