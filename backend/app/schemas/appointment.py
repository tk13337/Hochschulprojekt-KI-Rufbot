"""Ein- und Ausgabeformate für Terminanfragen."""

from datetime import datetime

from pydantic import AliasPath, BaseModel, Field, model_validator

from app.models.enums import (
    AppointmentStatus,
    CalendarEventStatus,
    Marker,
    NotificationChannel,
    NotificationEvent,
    NotificationStatus,
)
from app.schemas.common import Name, OptionalEmail, ORMModel, PhoneNumber


class AppointmentCreate(BaseModel):
    """Neue Terminanfrage; Telefonnummer wird geprüft und vereinheitlicht."""

    customer_name: Name
    customer_phone: PhoneNumber
    customer_email: OptionalEmail = None
    service_type: str = Field(min_length=2, max_length=200)
    preferred_period: str | None = Field(default=None, max_length=300)
    requested_start: datetime | None = None
    notes: str | None = Field(default=None, max_length=2000)
    conversation_id: int | None = None


class AppointmentUpdate(BaseModel):
    """Änderbare Angaben einer Terminanfrage (nur gesetzte Felder werden übernommen)."""

    customer_name: Name | None = None
    customer_phone: PhoneNumber | None = None
    customer_email: OptionalEmail = None
    service_type: str | None = Field(default=None, min_length=2, max_length=200)
    preferred_period: str | None = Field(default=None, max_length=300)
    notes: str | None = Field(default=None, max_length=2000)
    staff_note: str | None = Field(default=None, max_length=2000)
    marker: Marker | None = None  # null entfernt die Markierung (US-37)
    change_request: None = None  # nur zum Zurücksetzen („Wunsch erledigt“), Kunden setzen ihn über die Statusseite


class AppointmentProposeSlot(BaseModel):
    """Zeitfenster vorschlagen oder ändern; ohne ``end`` gilt die Standarddauer."""

    start: datetime
    end: datetime | None = None
    notify: bool = False  # Kunden über den (neuen) Terminvorschlag benachrichtigen

    @model_validator(mode="after")
    def _end_after_start(self) -> "AppointmentProposeSlot":
        if self.end is not None and self.end <= self.start:
            raise ValueError("Das Ende muss nach dem Beginn liegen.")
        return self


class AppointmentStatusChange(BaseModel):
    """Statuswechsel, optional mit Notiz und Kundenbenachrichtigung."""

    status: AppointmentStatus
    staff_note: str | None = Field(default=None, max_length=2000)
    notify: bool = False  # Kunden über Bestätigung/Ablehnung benachrichtigen


class NotificationRead(ORMModel):
    """Eine protokollierte Kundenbenachrichtigung."""

    id: int
    event: NotificationEvent
    channel: NotificationChannel
    recipient: str
    subject: str
    body: str
    status: NotificationStatus
    provider: str
    error: str | None
    created_at: datetime


class NotificationPreviewRead(BaseModel):
    """Vorschau der E-Mail, bevor sie verschickt wird."""

    available: bool
    channel: NotificationChannel | None
    recipient: str | None
    subject: str
    body: str
    mode: str
    reason: str | None


class CalendarEventBrief(ORMModel):
    """Kurzform des reservierten Kalendereintrags."""

    id: int
    start: datetime
    end: datetime
    status: CalendarEventStatus


class AppointmentRead(ORMModel):
    """Terminanfrage mit Zeitfenster, Kalendereintrag und Benachrichtigungen."""

    id: int
    conversation_id: int | None
    customer_name: str
    customer_phone: str
    customer_number: str | None = Field(default=None, validation_alias=AliasPath("customer", "number"))  # K-10001
    customer_email: str | None
    reference_code: str | None
    service_type: str
    preferred_period: str | None
    requested_start: datetime | None
    requested_end: datetime | None
    notes: str | None
    staff_note: str | None
    change_request: str | None
    change_requested_at: datetime | None
    status: AppointmentStatus
    marker: Marker | None = None
    calendar_event: CalendarEventBrief | None
    notifications: list[NotificationRead] = []
    created_at: datetime
    updated_at: datetime
