from datetime import datetime

from pydantic import BaseModel, Field, model_validator

from app.models.enums import CalendarEventStatus, CalendarEventType
from app.schemas.common import ORMModel


class CalendarEventRead(ORMModel):
    id: int
    title: str
    start: datetime
    end: datetime
    event_type: CalendarEventType
    status: CalendarEventStatus
    notes: str | None
    appointment_request_id: int | None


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
    start: datetime
    end: datetime
    label: str
