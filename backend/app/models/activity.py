"""Datenbankmodell für den Verlauf („wer hat was wann“)."""

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin


class ActivityLog(TimestampMixin, Base):
    """Verlauf „wer hat was wann“ zu einer Terminanfrage oder einem Rückrufwunsch.

    Bewusst ohne Fremdschlüssel (ein Eintrag kann zu verschiedenen Tabellen gehören).
    Einträge werden mit dem Vorgang gelöscht und unterliegen derselben Löschfrist.
    ``actor`` ist ein Name zum Zeitpunkt der Aktion (z. B. „Tom Koch“, „KI-Assistent“,
    „Kunde“, „System“), damit der Verlauf auch nach Löschen eines Benutzers lesbar bleibt.
    """

    __tablename__ = "activity_log"

    id: Mapped[int] = mapped_column(primary_key=True)
    entity_type: Mapped[str] = mapped_column(String(20), index=True)  # appointment | callback
    entity_id: Mapped[int] = mapped_column(index=True)
    message: Mapped[str] = mapped_column(String(500))
    actor: Mapped[str] = mapped_column(String(120))
