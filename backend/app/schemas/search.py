"""Schemas für die Suche im Dashboard und die Kundenhistorie."""

from datetime import datetime

from pydantic import BaseModel


class SearchHit(BaseModel):
    """Ein gefundener Vorgang (Terminanfrage, Rückruf oder Gespräch)."""

    kind: str  # appointment | callback | conversation
    id: int
    title: str  # z. B. Kundenname oder Anliegen
    subtitle: str  # z. B. Leistung, Vorgangsnummer, Grund
    status: str
    phone: str | None
    timestamp: datetime


class CustomerHit(BaseModel):
    """Ein Kunde, erkannt an seiner (normalisierten) Telefonnummer."""

    phone: str
    name: str
    number: str | None = None  # Kundennummer, z. B. K-10001
    contacts: int  # Anzahl Gespräche + Terminanfragen + Rückrufe


class SearchResult(BaseModel):
    """Ergebnis der Suche: passende Kunden und Vorgänge."""

    query: str
    customers: list[CustomerHit]
    hits: list[SearchHit]


class CustomerHistory(BaseModel):
    """Alle Kontakte zu einer Telefonnummer, mit gemeinsamer Zeitleiste."""

    phone: str
    name: str
    number: str | None = None  # Kundennummer, z. B. K-10001
    email: str | None
    first_contact: datetime | None
    appointments: int
    callbacks: int
    conversations: int
    timeline: list[SearchHit]  # neueste zuerst
