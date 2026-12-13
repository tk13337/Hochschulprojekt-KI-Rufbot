"""Rückrufverwaltung."""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, ForbiddenError, NotFoundError
from app.core.time import day_bounds
from app.models import CallbackRequest
from app.models.enums import CallbackStatus, Marker
from app.schemas.callback import CallbackCreate, CallbackUpdate


def get_callback(db: Session, callback_id: int) -> CallbackRequest:
    """Lädt einen Rückrufwunsch. Wirft ``NotFoundError`` (HTTP 404)."""
    cb = db.get(CallbackRequest, callback_id)
    if cb is None:
        raise NotFoundError("Rückrufwunsch nicht gefunden.")
    return cb


def list_callbacks(
    db: Session, status: CallbackStatus | None = None, day: date | None = None, marker: Marker | None = None
) -> list[CallbackRequest]:
    """Alle Rückrufwünsche (neueste zuerst), optional nach Status, Eingangstag und Markierung gefiltert."""
    stmt = select(CallbackRequest)
    if marker is not None:
        stmt = stmt.where(CallbackRequest.marker == marker)
    if status is not None:
        stmt = stmt.where(CallbackRequest.status == status)
    if day is not None:
        start, end = day_bounds(day)
        stmt = stmt.where(CallbackRequest.created_at >= start, CallbackRequest.created_at < end)
    return list(db.scalars(stmt.order_by(CallbackRequest.created_at.desc(), CallbackRequest.id.desc())))


def create_callback(db: Session, data: CallbackCreate) -> CallbackRequest:
    """Legt einen Rückrufwunsch mit Status „offen“ an."""
    cb = CallbackRequest(**data.model_dump(), status=CallbackStatus.OFFEN)
    db.add(cb)
    db.commit()
    db.refresh(cb)
    return cb


REOPEN_ONLY_ADMIN = "Einen erledigten Rückrufwunsch kann nur ein Administrator wieder öffnen."


def update_callback(db: Session, callback_id: int, data: CallbackUpdate, *, may_reopen: bool = True) -> CallbackRequest:
    """Übernimmt geänderte Angaben und Status.

    „Erledigt“ ist für Mitarbeitende endgültig (US-41): zurück auf „offen“ oder „in Bearbeitung“
    nur mit ``may_reopen`` (Administrator), damit ein Versehen korrigierbar bleibt.
    """
    cb = get_callback(db, callback_id)
    new_status = data.model_dump(exclude_unset=True).get("status")
    if cb.status == CallbackStatus.ERLEDIGT and new_status not in (None, CallbackStatus.ERLEDIGT) and not may_reopen:
        raise ForbiddenError(REOPEN_ONLY_ADMIN)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(cb, field, value)
    db.commit()
    db.refresh(cb)
    return cb


def delete_callback(db: Session, callback_id: int) -> None:
    """Löscht den Rückrufwunsch samt Verlauf."""
    from app.services import activity_service

    cb = get_callback(db, callback_id)
    activity_service.remove_for(db, "callback", [cb.id])
    db.delete(cb)
    db.commit()


def delete_finished(db: Session, ids: list[int]) -> int:
    """Löscht mehrere erledigte Rückrufwünsche auf einmal (alles oder nichts)."""
    from app.services import activity_service

    cbs = list(db.scalars(select(CallbackRequest).where(CallbackRequest.id.in_(set(ids)))))
    if len(cbs) != len(set(ids)):
        raise NotFoundError("Mindestens ein Rückrufwunsch wurde nicht gefunden.")
    open_ones = [c for c in cbs if c.status != CallbackStatus.ERLEDIGT]
    if open_ones:
        raise ConflictError(
            f"{len(open_ones)} Rückrufwunsch/-wünsche sind noch nicht erledigt und werden nicht gelöscht."
        )
    activity_service.remove_for(db, "callback", [c.id for c in cbs])
    for cb in cbs:
        db.delete(cb)
    db.commit()
    return len(cbs)
