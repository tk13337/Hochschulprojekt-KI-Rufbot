"""Ausgabeformat für den Verlauf."""

from datetime import datetime

from app.schemas.common import ORMModel


class ActivityRead(ORMModel):
    """Ein Eintrag im Verlauf: was, wer, wann."""

    id: int
    message: str
    actor: str
    created_at: datetime
