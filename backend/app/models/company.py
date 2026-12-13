"""Datenbankmodell für die Firmendaten (genau ein Datensatz)."""

from sqlalchemy import JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin

# Standard für neue Werkstätten; Schlüssel und Erkennung der Leistungen: app.services.routine_services
DEFAULT_AUTO_CONFIRM: tuple[str, ...] = ("reifenwechsel", "oelwechsel")


class CompanySettings(TimestampMixin, Base):
    """Stammdaten des Unternehmens (genau ein Datensatz, id = 1).

    ``opening_hours`` hat das Format ``{"mon": [["08:00", "17:00"]], ..., "sun": []}``.
    """

    __tablename__ = "company_settings"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    industry: Mapped[str] = mapped_column(String(120), default="")
    address: Mapped[str] = mapped_column(String(300), default="")
    phone: Mapped[str] = mapped_column(String(40), default="")
    email: Mapped[str] = mapped_column(String(255), default="")
    website: Mapped[str] = mapped_column(String(255), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    opening_hours: Mapped[dict] = mapped_column(JSON, default=dict)
    appointment_slot_minutes: Mapped[int] = mapped_column(default=60)
    bot_greeting: Mapped[str] = mapped_column(Text, default="")
    is_demo_data: Mapped[bool] = mapped_column(default=True)
    # Datensparsamkeit: Gesprächsverläufe werden standardmäßig NICHT gespeichert
    store_transcripts: Mapped[bool] = mapped_column(default=False)
    # Routineleistungen, die die KI bei freiem Zeitfenster direkt verbindlich buchen darf (Schlüssel aus
    # app.services.routine_services). Leere Liste = jede Buchung bestätigt ein Mitarbeiter.
    auto_confirm_services: Mapped[list] = mapped_column(JSON, default=lambda: list(DEFAULT_AUTO_CONFIRM))
    # Von der Werkstatt ergänzte Leistungen für die Direktbuchung (US-39):
    # [{"key": "eigen_…", "label": "Scheibenwischer wechseln", "keywords": ["Wischblätter"]}, …]
    custom_routine_services: Mapped[list] = mapped_column(JSON, default=list)
