"""Ein- und Ausgabeformate für den Kalender."""

from datetime import datetime

from pydantic import AliasPath, BaseModel, Field, model_validator

from app.models.enums import AppointmentStatus, CalendarEventStatus, CalendarEventType
from app.schemas.common import ORMModel


class CalendarEventRead(ORMModel):
    """Kalendereintrag (Termin oder Sperrzeit)."""

    id: int
    title: str
    start: datetime
    end: datetime
    event_type: CalendarEventType
    status: CalendarEventStatus
    notes: str | None
    appointment_request_id: int | None
    appointment_status: AppointmentStatus | None = Field(
        default=None, validation_alias=AliasPath("appointment_request", "status")
    )
    """Status der zugehörigen Terminanfrage (z. B. „erledigt“); bei Sperrzeiten leer."""


class BlockerCreate(BaseModel):
    """Manuelle Sperrzeit im Kalender (z. B. Betriebsurlaub)."""

    title: str = Field(min_length=2, max_length=200)
    start: datetime
    end: datetime
    notes: str | None = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def _end_after_start(self) -> "BlockerCreate":
        if self.end <= self.start:
            raise ValueError("Das Ende muss nach dem Beginn liegen.")
        return self


class TimeSlot(BaseModel):
    """Freies Zeitfenster mit lesbarer Beschriftung."""

    start: datetime
    end: datetime
    label: str
