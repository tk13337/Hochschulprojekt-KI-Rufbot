"""Rückrufwünsche im Dashboard: anlegen, bearbeiten, Status ändern, löschen (mit Verlauf)."""

from datetime import date

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models.enums import CallbackStatus, Marker, UserRole
from app.schemas.callback import CallbackCreate, CallbackRead, CallbackUpdate
from app.schemas.common import BulkDelete, BulkDeleteResult
from app.services import activity_service, callback_service
from app.services.labels import CALLBACK_STATUS

router = APIRouter(prefix="/callbacks", tags=["Rückrufwünsche"])

FIELD_LABELS = {
    "name": "Name",
    "phone": "Telefon",
    "reason": "Anliegen",
    "preferred_time": "Wunschzeit",
    "staff_note": "interne Notiz",
}


@router.get("", response_model=list[CallbackRead])
def list_callbacks(
    db: DbSession,
    _: CurrentUser,
    status: CallbackStatus | None = None,
    day: date | None = None,
    marker: Marker | None = None,
):
    """Alle Rückrufwünsche, neueste zuerst; optional nach Status, Eingangstag und Markierung gefiltert."""
    return callback_service.list_callbacks(db, status, day, marker)


@router.post("/delete-finished", response_model=BulkDeleteResult)
def delete_finished_callbacks(data: BulkDelete, db: DbSession, _: CurrentUser):
    """Löscht mehrere erledigte Rückrufwünsche samt Verlauf."""
    return BulkDeleteResult(deleted=callback_service.delete_finished(db, data.ids))


@router.post("", response_model=CallbackRead, status_code=status.HTTP_201_CREATED)
def create_callback(data: CallbackCreate, db: DbSession, user: CurrentUser):
    """Erfasst einen Rückrufwunsch manuell (z. B. nach einem normalen Telefonat)."""
    cb = callback_service.create_callback(db, data)
    activity_service.log(db, "callback", cb.id, "Rückrufwunsch im Dashboard erfasst", activity_service.actor_of(user))
    return cb


@router.get("/{callback_id}", response_model=CallbackRead)
def get_callback(callback_id: int, db: DbSession, _: CurrentUser):
    """Ein Rückrufwunsch. 404, wenn es ihn nicht gibt."""
    return callback_service.get_callback(db, callback_id)


@router.patch("/{callback_id}", response_model=CallbackRead)
def update_callback(callback_id: int, data: CallbackUpdate, db: DbSession, user: CurrentUser):
    """Ändert Angaben oder Status; Statuswechsel und geänderte Felder landen im Verlauf."""
    before = callback_service.get_callback(db, callback_id).status
    cb = callback_service.update_callback(db, callback_id, data, may_reopen=user.role == UserRole.ADMIN)
    changed = data.model_dump(exclude_unset=True)
    actor = activity_service.actor_of(user)
    if "status" in changed and cb.status != before:
        label = CALLBACK_STATUS.get(cb.status, cb.status)
        text = f"Wieder geöffnet: {label}" if before == CallbackStatus.ERLEDIGT else f"Status geändert: {label}"
        activity_service.log(db, "callback", cb.id, text, actor)
    if "marker" in changed:
        activity_service.log(db, "callback", cb.id, activity_service.marker_message(changed["marker"]), actor)
    fields = [f for f in changed if f not in ("status", "marker")]
    if fields:
        activity_service.log(
            db,
            "callback",
            cb.id,
            f"Angaben bearbeitet: {activity_service.field_list(fields, FIELD_LABELS)}",
            actor,
        )
    return cb


@router.delete("/{callback_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_callback(callback_id: int, db: DbSession, _: CurrentUser) -> None:
    """Löscht den Rückrufwunsch samt Verlauf."""
    callback_service.delete_callback(db, callback_id)
