"""Ein- und Ausgabeformate für Rückrufwünsche."""

from datetime import datetime

from pydantic import AliasPath, BaseModel, Field

from app.models.enums import CallbackStatus, Marker
from app.schemas.common import Name, ORMModel, PhoneNumber


class CallbackCreate(BaseModel):
    """Neuer Rückrufwunsch; Telefonnummer wird geprüft und vereinheitlicht."""

    name: Name
    phone: PhoneNumber
    reason: str = Field(min_length=2, max_length=2000)
    preferred_time: str | None = Field(default=None, max_length=200)
    conversation_id: int | None = None


class CallbackUpdate(BaseModel):
    """Änderbare Angaben und Status (nur gesetzte Felder werden übernommen)."""

    name: Name | None = None
    phone: PhoneNumber | None = None
    reason: str | None = Field(default=None, min_length=2, max_length=2000)
    preferred_time: str | None = Field(default=None, max_length=200)
    staff_note: str | None = Field(default=None, max_length=2000)
    status: CallbackStatus | None = None
    marker: Marker | None = None  # null entfernt die Markierung


class CallbackRead(ORMModel):
    """Rückrufwunsch mit Status und Zeitstempeln."""

    id: int
    conversation_id: int | None
    name: str
    phone: str
    customer_number: str | None = Field(default=None, validation_alias=AliasPath("customer", "number"))  # K-10001
    reason: str
    preferred_time: str | None
    staff_note: str | None
    status: CallbackStatus
    marker: Marker | None = None
    created_at: datetime
    updated_at: datetime
