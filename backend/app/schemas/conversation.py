from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import ConversationCategory, ConversationChannel, ConversationStatus
from app.schemas.appointment import AppointmentRead
from app.schemas.callback import CallbackRead
from app.schemas.common import ORMModel, PhoneNumber


class ConversationCreate(BaseModel):
    """Manuelles Anlegen (z. B. Mitarbeiter dokumentiert einen Anruf nachträglich)."""

    channel: ConversationChannel = ConversationChannel.MANUELL
    category: ConversationCategory = ConversationCategory.SONSTIGES
    caller_name: str | None = Field(default=None, max_length=120)
    caller_phone: PhoneNumber | None = None
    concern: str | None = Field(default=None, max_length=2000)
    summary: str | None = Field(default=None, max_length=5000)
    next_steps: str | None = Field(default=None, max_length=2000)


class ConversationUpdate(BaseModel):
    status: ConversationStatus | None = None
    category: ConversationCategory | None = None
    caller_name: str | None = Field(default=None, max_length=120)
    caller_phone: PhoneNumber | None = None
    concern: str | None = Field(default=None, max_length=2000)
    summary: str | None = Field(default=None, max_length=5000)
    next_steps: str | None = Field(default=None, max_length=2000)


class ConversationListItem(ORMModel):
    id: int
    channel: ConversationChannel
    status: ConversationStatus
    category: ConversationCategory
    caller_name: str | None
    caller_phone: str | None
    concern: str | None
    summary: str | None
    started_at: datetime
    ended_at: datetime | None


class ConversationRead(ConversationListItem):
    next_steps: str | None
    transcript: str | None
    appointment_requests: list[AppointmentRead]
    callback_requests: list[CallbackRead]
    created_at: datetime
    updated_at: datetime
