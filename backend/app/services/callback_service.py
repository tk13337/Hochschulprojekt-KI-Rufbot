"""Rückrufverwaltung."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import CallbackRequest
from app.models.enums import CallbackStatus
from app.schemas.callback import CallbackCreate, CallbackUpdate


def get_callback(db: Session, callback_id: int) -> CallbackRequest:
    cb = db.get(CallbackRequest, callback_id)
    if cb is None:
        raise NotFoundError("Rückrufwunsch nicht gefunden.")
    return cb


def list_callbacks(db: Session, status: CallbackStatus | None = None) -> list[CallbackRequest]:
    stmt = select(CallbackRequest)
    if status is not None:
        stmt = stmt.where(CallbackRequest.status == status)
    return list(db.scalars(stmt.order_by(CallbackRequest.created_at.desc(), CallbackRequest.id.desc())))


def create_callback(db: Session, data: CallbackCreate) -> CallbackRequest:
    cb = CallbackRequest(**data.model_dump(), status=CallbackStatus.OFFEN)
    db.add(cb)
    db.commit()
    db.refresh(cb)
    return cb


def update_callback(db: Session, callback_id: int, data: CallbackUpdate) -> CallbackRequest:
    cb = get_callback(db, callback_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(cb, field, value)
    db.commit()
    db.refresh(cb)
    return cb


def delete_callback(db: Session, callback_id: int) -> None:
    from app.services import activity_service

    cb = get_callback(db, callback_id)
    activity_service.remove_for(db, "callback", [cb.id])
    db.delete(cb)
    db.commit()
