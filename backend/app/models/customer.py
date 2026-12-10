"""Datenbankmodell für Kunden (eine Zeile je Telefonnummer, mit fester Kundennummer)."""

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin

# Kundennummern beginnen bei K-10001, damit sie immer fünfstellig sind
NUMBER_OFFSET = 10000


class Customer(TimestampMixin, Base):
    """Kunde, erkannt an seiner normalisierten Telefonnummer (z. B. ``+49461123456``).

    Die Zeile entsteht automatisch beim ersten Gespräch, Termin oder Rückruf mit dieser Nummer
    (``customer_service``). Name und E-Mail sind die zuletzt genannten. Die Kontakte selbst bleiben
    in ihren Tabellen und werden über die Telefonnummer zugeordnet (ADR-15).
    """

    __tablename__ = "customers"
    # AUTOINCREMENT: SQLite vergibt eine gelöschte Nummer sonst erneut
    __table_args__ = {"sqlite_autoincrement": True}

    id: Mapped[int] = mapped_column(primary_key=True)
    phone: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    name: Mapped[str | None] = mapped_column(String(120))
    email: Mapped[str | None] = mapped_column(String(255))

    @property
    def number(self) -> str:
        """Kundennummer zum Anzeigen, z. B. ``K-10001``."""
        return f"K-{NUMBER_OFFSET + self.id}"
