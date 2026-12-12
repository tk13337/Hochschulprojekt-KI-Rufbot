"""Ein- und Ausgabeformate für Gespräche."""

from datetime import datetime

from pydantic import AliasPath, BaseModel, Field

from app.models.enums import ConversationCategory, ConversationChannel, ConversationStatus, Marker
from app.schemas.appointment import AppointmentRead
from app.schemas.callback import CallbackRead
from app.schemas.common import ORMModel, PhoneNumber
from app.schemas.quality import ConversationQuality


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
    """Änderbare Angaben eines Gesprächs (nur gesetzte Felder werden übernommen)."""

    status: ConversationStatus | None = None
    category: ConversationCategory | None = None
    caller_name: str | None = Field(default=None, max_length=120)
    caller_phone: PhoneNumber | None = None
    concern: str | None = Field(default=None, max_length=2000)
    summary: str | None = Field(default=None, max_length=5000)
    next_steps: str | None = Field(default=None, max_length=2000)
    marker: Marker | None = None  # null entfernt die Markierung


class ConversationListItem(ORMModel):
    """Gespräch in der Liste (ohne Verlauf)."""

    id: int
    channel: ConversationChannel
    status: ConversationStatus
    category: ConversationCategory
    marker: Marker | None = None
    caller_name: str | None
    caller_phone: str | None
    customer_number: str | None = Field(default=None, validation_alias=AliasPath("customer", "number"))  # K-10001
    concern: str | None
    summary: str | None
    started_at: datetime
    ended_at: datetime | None


class ConversationRead(ConversationListItem):
    """Gespräch mit Verlauf und daraus entstandenen Terminanfragen und Rückrufwünschen."""

    next_steps: str | None
    transcript: str | None
    appointment_requests: list[AppointmentRead]
    callback_requests: list[CallbackRead]
    created_at: datetime
    updated_at: datetime
    quality: ConversationQuality | None = None  # Qualitätsprüfung (US-33), nur in der Einzelansicht
