"""Ein- und Ausgabeformate für die Firmendaten."""

import re
from datetime import datetime

from pydantic import BaseModel, Field, computed_field, field_validator

from app.schemas.common import ORMModel
from app.services.routine_services import DEFAULT_AUTO_CONFIRM, ROUTINE_SERVICES, choices

WEEKDAY_KEYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
_TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")

OpeningHours = dict[str, list[tuple[str, str]]]


def validate_opening_hours(value: OpeningHours) -> OpeningHours:
    """Prüft Format ``{"mon": [["08:00","12:00"], ...], ...}``."""
    unknown = set(value) - set(WEEKDAY_KEYS)
    if unknown:
        raise ValueError(f"Unbekannte Wochentage: {', '.join(sorted(unknown))}")
    for day, ranges in value.items():
        for start, end in ranges:
            if not (_TIME.match(start) and _TIME.match(end)):
                raise ValueError(f"{day}: Uhrzeiten müssen im Format HH:MM angegeben werden.")
            if start >= end:
                raise ValueError(f"{day}: Beginn ({start}) muss vor Ende ({end}) liegen.")
    # Tupel passend zum Typ OpeningHours (sonst warnt Pydantic beim Serialisieren); JSON macht daraus Listen
    return {day: [(r[0], r[1]) for r in value.get(day, [])] for day in WEEKDAY_KEYS}


class CompanySettingsBase(BaseModel):
    """Gemeinsame Felder der Firmendaten, inklusive geprüfter Öffnungszeiten."""

    name: str = Field(min_length=2, max_length=200)
    industry: str = Field(default="", max_length=120)
    address: str = Field(default="", max_length=300)
    phone: str = Field(default="", max_length=40)
    email: str = Field(default="", max_length=255)
    website: str = Field(default="", max_length=255)
    description: str = Field(default="", max_length=5000)
    opening_hours: OpeningHours = Field(default_factory=dict)
    appointment_slot_minutes: int = Field(default=60, ge=15, le=480)
    bot_greeting: str = Field(default="", max_length=1000)
    is_demo_data: bool = True
    store_transcripts: bool = False
    auto_confirm_services: list[str] = Field(default_factory=lambda: list(DEFAULT_AUTO_CONFIRM))

    @field_validator("opening_hours")
    @classmethod
    def _check_hours(cls, v: OpeningHours) -> OpeningHours:
        return validate_opening_hours(v)

    @field_validator("auto_confirm_services")
    @classmethod
    def _check_services(cls, v: list[str]) -> list[str]:
        unknown = sorted(set(v) - set(ROUTINE_SERVICES))
        if unknown:
            raise ValueError(f"Unbekannte Leistungen: {', '.join(unknown)}")
        return [key for key in ROUTINE_SERVICES if key in v]  # feste Reihenfolge, keine Doppelten


class CompanySettingsUpdate(CompanySettingsBase):
    """Firmendaten speichern."""

    pass


class CompanySettingsRead(ORMModel, CompanySettingsBase):
    """Gespeicherte Firmendaten."""

    id: int
    updated_at: datetime

    @computed_field
    @property
    def routine_service_choices(self) -> list[dict[str, str]]:
        """Auswahl der Routineleistungen für die Einstellungen (Schlüssel und Anzeigename)."""
        return choices()


class PublicCompanyInfo(ORMModel):
    """Öffentlich sichtbare Unternehmensinfos (für die Firmen-Webseite)."""

    name: str
    industry: str
    address: str
    phone: str
    email: str
    website: str
    description: str
    opening_hours: dict
    is_demo_data: bool


class IntegrationStatus(BaseModel):
    """Nur Status-Flags – niemals Schlüssel selbst."""

    voice_provider: str
    voice_configured: bool
    calendar_provider: str
    telephony_configured: bool
    email_provider: str  # brevo | demo
    email_configured: bool
