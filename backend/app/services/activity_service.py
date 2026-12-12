"""Verlauf („wer hat was wann“) für Terminanfragen und Rückrufwünsche."""

from collections.abc import Iterable
from datetime import datetime
from typing import Literal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models import ActivityLog, User

EntityType = Literal["appointment", "callback"]

BOT = "KI-Assistent"
CUSTOMER = "Kunde"
SYSTEM = "System"


def actor_of(user: User) -> str:
    """Anzeigename einer angemeldeten Person für den Verlauf."""
    return user.full_name


def log(db: Session, entity_type: EntityType, entity_id: int, message: str, actor: str) -> None:
    """Hält eine Aktion fest und speichert sofort (eigener Commit, damit nichts verloren geht)."""
    db.add(ActivityLog(entity_type=entity_type, entity_id=entity_id, message=message[:500], actor=actor[:120]))
    db.commit()


def history(db: Session, entity_type: EntityType, entity_id: int) -> list[ActivityLog]:
    """Alle Einträge zu einem Vorgang, älteste zuerst."""
    return list(
        db.scalars(
            select(ActivityLog)
            .where(ActivityLog.entity_type == entity_type, ActivityLog.entity_id == entity_id)
            .order_by(ActivityLog.created_at, ActivityLog.id)
        ).all()
    )


def remove_for(db: Session, entity_type: EntityType, entity_ids: Iterable[int]) -> None:
    """Löscht den Verlauf gelöschter Vorgänge (ohne Commit – Teil der aufrufenden Transaktion)."""
    ids = list(entity_ids)
    if ids:
        db.execute(delete(ActivityLog).where(ActivityLog.entity_type == entity_type, ActivityLog.entity_id.in_(ids)))


def remove_older_than(db: Session, cutoff: datetime) -> None:
    """Löscht Verlaufseinträge vor ``cutoff`` (Löschfrist, ohne Commit)."""
    db.execute(delete(ActivityLog).where(ActivityLog.created_at < cutoff))


def field_list(fields: Iterable[str], labels: dict[str, str]) -> str:
    """Feldnamen als lesbare Liste, z. B. „Name, Telefon“."""
    names = [labels.get(f, f) for f in fields]
    return ", ".join(names)


def marker_message(marker: str | None) -> str:
    """Verlaufstext für eine geänderte Markierung (US-37)."""
    from app.services.labels import MARKER

    return f"Markierung gesetzt: {MARKER.get(marker, marker)}" if marker else "Markierung entfernt"
