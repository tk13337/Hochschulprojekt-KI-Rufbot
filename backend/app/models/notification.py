"""Datenbankmodell für das Protokoll der Kundenbenachrichtigungen."""

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_type
from app.models.enums import NotificationChannel, NotificationEvent, NotificationStatus

if TYPE_CHECKING:
    from app.models.appointment import AppointmentRequest


class Notification(TimestampMixin, Base):
    """Protokoll einer Kundenbenachrichtigung (z. B. Terminbestätigung per E-Mail).

    Jeder Versuch wird gespeichert – auch simulierte (Demo-Modus) und fehlgeschlagene –,
    damit Mitarbeiter nachvollziehen können, ob und wie der Kunde informiert wurde.
    """

    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(primary_key=True)
    appointment_request_id: Mapped[int] = mapped_column(
        ForeignKey("appointment_requests.id", ondelete="CASCADE"), index=True
    )
    event: Mapped[NotificationEvent] = mapped_column(enum_type(NotificationEvent))
    channel: Mapped[NotificationChannel] = mapped_column(enum_type(NotificationChannel))
    recipient: Mapped[str] = mapped_column(String(255))
    subject: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text)
    status: Mapped[NotificationStatus] = mapped_column(enum_type(NotificationStatus))
    provider: Mapped[str] = mapped_column(String(40))
    provider_message_id: Mapped[str | None] = mapped_column(String(200))
    error: Mapped[str | None] = mapped_column(Text)

    appointment_request: Mapped["AppointmentRequest"] = relationship(back_populates="notifications")
