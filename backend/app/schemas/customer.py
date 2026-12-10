"""Schemas für die Kundenübersicht (US-32)."""

from datetime import datetime

from pydantic import BaseModel


class CustomerSummary(BaseModel):
    """Ein Kunde mit Kundennummer und Kennzahlen zu seinen Kontakten."""

    number: str  # z. B. K-10001
    phone: str
    name: str
    email: str | None
    first_contact: datetime
    last_contact: datetime
    appointments: int
    callbacks: int
    conversations: int
    open_items: int  # offene/vorgeschlagene Terminanfragen + nicht erledigte Rückrufwünsche
    next_appointment: datetime | None  # nächster bestätigter Termin


class CustomerOverview(BaseModel):
    """Kennzahlen über alle Kunden und die (gefilterte) Kundenliste."""

    total: int
    with_open: int
    regulars: int  # mindestens zwei Kontakte
    new_customers: int  # erster Kontakt in den letzten 30 Tagen
    customers: list[CustomerSummary]
