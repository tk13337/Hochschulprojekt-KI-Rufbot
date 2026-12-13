"""Ausgabeformat für den Verlauf."""

from datetime import datetime

from pydantic import BaseModel

from app.schemas.common import ORMModel


class ActivityRead(ORMModel):
    """Ein Eintrag im Verlauf: was, wer, wann."""

    id: int
    message: str
    actor: str
    created_at: datetime


class ActivityOverviewItem(ActivityRead):
    """Eintrag der Admin-Übersicht „Aktivitäten“ (US-41): zusätzlich, zu welchem Vorgang er gehört."""

    entity_type: str
    entity_id: int
    entity_label: str | None  # z. B. „Tina Termin – Inspektion“; None, wenn der Vorgang nicht mehr existiert


class ActivityOverview(BaseModel):
    """Gefilterte Einträge (neueste zuerst) und alle Namen, die im Zeitraum vorkommen (für den Filter)."""

    items: list[ActivityOverviewItem]
    actors: list[str]
    truncated: bool  # mehr Einträge vorhanden als angezeigt
