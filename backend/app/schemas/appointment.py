from datetime import datetime

from pydantic import BaseModel, Field, model_validator

from app.models.enums import AppointmentStatus, CalendarEventStatus
from app.schemas.common import Name, ORMModel, PhoneNumber


class AppointmentCreate(BaseModel):
    customer_name: Name
    customer_phone: PhoneNumber
    service_type: str = Field(min_length=2, max_length=200)
    preferred_period: str | None = Field(default=None, max_length=300)
    requested_start: datetime | None = None
    notes: str | None = Field(default=None, max_length=2000)
    conversation_id: int | None = None


class AppointmentUpdate(BaseModel):
    customer_name: Name | None = None
    customer_phone: PhoneNumber | None = None
    service_type: str | None = Field(default=None, min_length=2, max_length=200)
    preferred_period: str | None = Field(default=None, max_length=300)
    notes: str | None = Field(default=None, max_length=2000)
    staff_note: str | None = Field(default=None, max_length=2000)


class AppointmentProposeSlot(BaseModel):
    start: datetime
    end: datetime | None = None

    @model_validator(mode="after")
    def _end_after_start(self) -> "AppointmentProposeSlot":
        if self.end is not None and self.end <= self.start:
            raise ValueError("Das Ende muss nach dem Beginn liegen.")
        return self


class AppointmentStatusChange(BaseModel):
    status: AppointmentStatus
    staff_note: str | None = Field(default=None, max_length=2000)


class CalendarEventBrief(ORMModel):
    id: int
    start: datetime
    end: datetime
    status: CalendarEventStatus


class AppointmentRead(ORMModel):
    id: int
    conversation_id: int | None
    customer_name: str
    customer_phone: str
    service_type: str
    preferred_period: str | None
    requested_start: datetime | None
    requested_end: datetime | None
    notes: str | None
    staff_note: str | None
    status: AppointmentStatus
    calendar_event: CalendarEventBrief | None
    created_at: datetime
    updated_at: datetime
