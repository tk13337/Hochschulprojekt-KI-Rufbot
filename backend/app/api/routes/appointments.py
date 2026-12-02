from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models.enums import AppointmentStatus
from app.schemas.appointment import (
    AppointmentCreate,
    AppointmentProposeSlot,
    AppointmentRead,
    AppointmentStatusChange,
    AppointmentUpdate,
)
from app.services import appointment_service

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
    """Zeitfenster setzen/ändern. 409 bei Überschneidung (Doppelbuchung)."""
    return appointment_service.propose_slot(db, appointment_id, data.start, data.end)


@router.post("/{appointment_id}/status", response_model=AppointmentRead)
def change_status(appointment_id: int, data: AppointmentStatusChange, db: DbSession, _: CurrentUser):
    return appointment_service.change_status(db, appointment_id, data.status, data.staff_note)


@router.delete("/{appointment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_appointment(appointment_id: int, db: DbSession, _: CurrentUser) -> None:
    appointment_service.delete_appointment(db, appointment_id)
