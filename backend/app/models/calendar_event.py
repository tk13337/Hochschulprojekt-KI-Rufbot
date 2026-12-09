"""Datenbankmodell für Kalendereinträge (Termine und Sperrzeiten)."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_type
from app.models.enums import CalendarEventStatus, CalendarEventType

if TYPE_CHECKING:
    from app.models.appointment import AppointmentRequest


class CalendarEvent(TimestampMixin, Base):
    """Belegtes Zeitfenster im (lokalen) Werkstattkalender.

    Jeder Eintrag – reserviert oder bestätigt – blockiert sein Zeitfenster.
    """

    __tablename__ = "calendar_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    start: Mapped[datetime] = mapped_column(index=True)
    end: Mapped[datetime] = mapped_column(index=True)
    event_type: Mapped[CalendarEventType] = mapped_column(
        enum_type(CalendarEventType), default=CalendarEventType.TERMIN
    )
    status: Mapped[CalendarEventStatus] = mapped_column(
        enum_type(CalendarEventStatus), default=CalendarEventStatus.RESERVIERT
    )
    notes: Mapped[str | None] = mapped_column(Text)
    appointment_request_id: Mapped[int | None] = mapped_column(
        ForeignKey("appointment_requests.id", ondelete="CASCADE"), unique=True
    )

    appointment_request: Mapped["AppointmentRequest | None"] = relationship(back_populates="calendar_event")
