from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentUser, DbSession
from app.models.enums import AppointmentStatus
from app.schemas.appointment import (
    AppointmentCreate,
    AppointmentProposeSlot,
    AppointmentRead,
    AppointmentStatusChange,
    AppointmentUpdate,
    NotificationPreviewRead,
)
from app.services import appointment_service, notification_service
from app.services.notification_service import EVENT_FOR_STATUS

router = APIRouter(prefix="/appointments", tags=["Terminanfragen"])


@router.get("", response_model=list[AppointmentRead])
def list_appointments(db: DbSession, _: CurrentUser, status: AppointmentStatus | None = None):
    return appointment_service.list_appointments(db, status)


@router.post("", response_model=AppointmentRead, status_code=status.HTTP_201_CREATED)
def create_appointment(data: AppointmentCreate, db: DbSession, _: CurrentUser):
    return appointment_service.create_appointment(db, data)


@router.get("/{appointment_id}", response_model=AppointmentRead)
def get_appointment(appointment_id: int, db: DbSession, _: CurrentUser):
    return appointment_service.get_appointment(db, appointment_id)


@router.patch("/{appointment_id}", response_model=AppointmentRead)
def update_appointment(appointment_id: int, data: AppointmentUpdate, db: DbSession, _: CurrentUser):
    return appointment_service.update_appointment(db, appointment_id, data)


@router.post("/{appointment_id}/propose", response_model=AppointmentRead)
def propose_slot(appointment_id: int, data: AppointmentProposeSlot, db: DbSession, _: CurrentUser):
    """Zeitfenster setzen/ändern. 409 bei Überschneidung (Doppelbuchung). Optional Kunden benachrichtigen."""
    appt = appointment_service.propose_slot(db, appointment_id, data.start, data.end)
    if data.notify:
        notification_service.notify(db, appt, EVENT_FOR_STATUS[AppointmentStatus.VORGESCHLAGEN])
        db.refresh(appt)
    return appt


@router.post("/{appointment_id}/status", response_model=AppointmentRead)
def change_status(appointment_id: int, data: AppointmentStatusChange, db: DbSession, _: CurrentUser):
    """Statuswechsel. Mit ``notify`` wird der Kunde bei Bestätigung/Ablehnung benachrichtigt (E-Mail)."""
    appt = appointment_service.change_status(db, appointment_id, data.status, data.staff_note)
    if data.notify and data.status in EVENT_FOR_STATUS:
        notification_service.notify(db, appt, EVENT_FOR_STATUS[data.status])
        db.refresh(appt)
    return appt


@router.get("/{appointment_id}/notification-preview", response_model=NotificationPreviewRead)
def notification_preview(appointment_id: int, status: AppointmentStatus, db: DbSession, _: CurrentUser):
    """Vorschau der Kundennachricht, bevor ein Mitarbeiter bestätigt/ablehnt/einen neuen Termin vorschlägt."""
    if status not in EVENT_FOR_STATUS:
        raise HTTPException(400, "Für diesen Status gibt es keine Kundenbenachrichtigung.")
    appt = appointment_service.get_appointment(db, appointment_id)
    return notification_service.preview(db, appt, EVENT_FOR_STATUS[status]).__dict__


@router.delete("/{appointment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_appointment(appointment_id: int, db: DbSession, _: CurrentUser) -> None:
    appointment_service.delete_appointment(db, appointment_id)
