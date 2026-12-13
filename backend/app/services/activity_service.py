"""Verlauf („wer hat was wann“) für Terminanfragen und Rückrufwünsche."""

from collections.abc import Iterable
from datetime import datetime, timedelta
from typing import Literal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.time import now_local
from app.models import ActivityLog, AppointmentRequest, CallbackRequest, User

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


OVERVIEW_LIMIT = 300


def overview(db: Session, *, days: int, actor: str | None = None, entity_type: EntityType | None = None) -> dict:
    """Alle Aktionen der letzten ``days`` Tage, neueste zuerst (Admin-Seite „Aktivitäten“, US-41).

    Zeigt nur Vorgänge, keine Zählung je Person: Die Seite dient dem Nachvollziehen eines Vorgangs,
    nicht der Leistungskontrolle (ADR-18).
    """
    since = now_local() - timedelta(days=days)
    base = select(ActivityLog).where(ActivityLog.created_at >= since)
    actors = sorted(set(db.scalars(select(ActivityLog.actor).where(ActivityLog.created_at >= since))))
    stmt = base
    if actor:
        stmt = stmt.where(ActivityLog.actor == actor)
    if entity_type:
        stmt = stmt.where(ActivityLog.entity_type == entity_type)
    rows = list(
        db.scalars(stmt.order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc()).limit(OVERVIEW_LIMIT + 1))
    )
    truncated = len(rows) > OVERVIEW_LIMIT
    rows = rows[:OVERVIEW_LIMIT]
    labels = _entity_labels(db, rows)
    items = [
        {
            "id": r.id,
            "message": r.message,
            "actor": r.actor,
            "created_at": r.created_at,
            "entity_type": r.entity_type,
            "entity_id": r.entity_id,
            "entity_label": labels.get((r.entity_type, r.entity_id)),
        }
        for r in rows
    ]
    return {"items": items, "actors": actors, "truncated": truncated}


def _entity_labels(db: Session, rows: list[ActivityLog]) -> dict[tuple[str, int], str]:
    """Kurzbezeichnung je Vorgang: Name und Anliegen (zwei Abfragen statt einer je Zeile)."""
    appt_ids = {r.entity_id for r in rows if r.entity_type == "appointment"}
    cb_ids = {r.entity_id for r in rows if r.entity_type == "callback"}
    labels: dict[tuple[str, int], str] = {}
    if appt_ids:
        for a in db.scalars(select(AppointmentRequest).where(AppointmentRequest.id.in_(appt_ids))):
            labels[("appointment", a.id)] = f"{a.customer_name} – {a.service_type}"
    if cb_ids:
        for c in db.scalars(select(CallbackRequest).where(CallbackRequest.id.in_(cb_ids))):
            labels[("callback", c.id)] = f"{c.name} – {c.reason}"
    return labels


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
