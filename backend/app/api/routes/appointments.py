"""Terminanfragen im Dashboard: anlegen, bearbeiten, Zeitfenster vorschlagen, Status ändern, löschen.

Jede Änderung wird im Verlauf festgehalten (``activity_service``), Kundenmails über ``notification_service``.
"""

from datetime import date

from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentUser, DbSession
from app.models.enums import AppointmentStatus, Marker
from app.schemas.appointment import (
    AppointmentCreate,
    AppointmentProposeSlot,
    AppointmentRead,
    AppointmentStatusChange,
    AppointmentUpdate,
    NotificationPreviewRead,
)
from app.schemas.common import BulkDelete, BulkDeleteResult
from app.services import activity_service, appointment_service, notification_service
from app.services.labels import APPOINTMENT_STATUS
from app.services.notification_service import EVENT_FOR_STATUS

router = APIRouter(prefix="/appointments", tags=["Terminanfragen"])

FIELD_LABELS = {
    "customer_name": "Name",
    "customer_phone": "Telefon",
    "customer_email": "E-Mail",
    "service_type": "Leistung",
    "preferred_period": "Wunschzeitraum",
    "notes": "Hinweise",
    "staff_note": "interne Notiz",
    "change_request": "Änderungswunsch erledigt",
}


def _log(db, appt_id: int, message: str, user) -> None:
    activity_service.log(db, "appointment", appt_id, message, activity_service.actor_of(user))


def _log_mail(db, appt, mail, user) -> None:
    """Hält fest, ob der Kunde benachrichtigt wurde (gesendet, simuliert oder fehlgeschlagen)."""
    if mail is None:
        return
    outcome = {"gesendet": "verschickt", "simuliert": "simuliert (Demo-Modus)"}.get(str(mail.status), "fehlgeschlagen")
    _log(db, appt.id, f"E-Mail an {mail.recipient} {outcome}: „{mail.subject}“", user)


@router.get("", response_model=list[AppointmentRead])
def list_appointments(
    db: DbSession,
    _: CurrentUser,
    status: AppointmentStatus | None = None,
    day: date | None = None,
    marker: Marker | None = None,
):
    """Alle Terminanfragen, neueste zuerst; optional nach Status, Termintag und Markierung gefiltert."""
    return appointment_service.list_appointments(db, status, day, marker)


@router.post("/delete-finished", response_model=BulkDeleteResult)
def delete_finished_appointments(data: BulkDelete, db: DbSession, _: CurrentUser):
    """Löscht mehrere abgeschlossene Terminanfragen (erledigt, abgelehnt, abgesagt) samt Verlauf."""
    return BulkDeleteResult(deleted=appointment_service.delete_finished(db, data.ids))


@router.post("", response_model=AppointmentRead, status_code=status.HTTP_201_CREATED)
def create_appointment(data: AppointmentCreate, db: DbSession, user: CurrentUser):
    """Legt eine Terminanfrage an (mit ``requested_start`` wird das Zeitfenster direkt reserviert)."""
    appt = appointment_service.create_appointment(db, data)
    _log(db, appt.id, "Terminanfrage im Dashboard angelegt", user)
    return appt


@router.get("/{appointment_id}", response_model=AppointmentRead)
def get_appointment(appointment_id: int, db: DbSession, _: CurrentUser):
    """Eine Terminanfrage mit Kalendereintrag und Benachrichtigungen. 404, wenn es sie nicht gibt."""
    return appointment_service.get_appointment(db, appointment_id)


@router.patch("/{appointment_id}", response_model=AppointmentRead)
def update_appointment(appointment_id: int, data: AppointmentUpdate, db: DbSession, user: CurrentUser):
    """Ändert Kundendaten, Leistung oder Notizen und hält die geänderten Felder im Verlauf fest."""
    appt = appointment_service.update_appointment(db, appointment_id, data)
    changed = data.model_dump(exclude_unset=True)
    if "marker" in changed:
        _log(db, appt.id, activity_service.marker_message(changed.pop("marker")), user)
    if changed:
        _log(db, appt.id, f"Angaben bearbeitet: {activity_service.field_list(changed, FIELD_LABELS)}", user)
    return appt


@router.post("/{appointment_id}/propose", response_model=AppointmentRead)
def propose_slot(appointment_id: int, data: AppointmentProposeSlot, db: DbSession, user: CurrentUser):
    """Zeitfenster setzen/ändern. 409 bei Überschneidung (Doppelbuchung). Optional Kunden benachrichtigen."""
    appt = appointment_service.propose_slot(db, appointment_id, data.start, data.end)
    start, end = appt.requested_start, appt.requested_end
    slot = f"{start:%d.%m.%Y, %H:%M}" + (f"–{end:%H:%M}" if end else "") + " Uhr"
    _log(db, appt.id, f"Zeitfenster vorgeschlagen: {slot}", user)
    if data.notify:
        mail = notification_service.notify(db, appt, EVENT_FOR_STATUS[AppointmentStatus.VORGESCHLAGEN])
        _log_mail(db, appt, mail, user)
        db.refresh(appt)
    return appt


@router.post("/{appointment_id}/status", response_model=AppointmentRead)
def change_status(appointment_id: int, data: AppointmentStatusChange, db: DbSession, user: CurrentUser):
    """Statuswechsel. Mit ``notify`` wird der Kunde bei Bestätigung/Ablehnung benachrichtigt (E-Mail)."""
    appt = appointment_service.change_status(db, appointment_id, data.status, data.staff_note)
    message = f"Status geändert: {APPOINTMENT_STATUS.get(data.status, data.status)}"
    if data.staff_note and data.staff_note.strip():
        message += f" – Notiz: {data.staff_note.strip()}"
    _log(db, appt.id, message, user)
    if data.notify and data.status in EVENT_FOR_STATUS:
        mail = notification_service.notify(db, appt, EVENT_FOR_STATUS[data.status])
        _log_mail(db, appt, mail, user)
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
    """Löscht die Terminanfrage samt Kalendereintrag, Benachrichtigungen und Verlauf."""
    appointment_service.delete_appointment(db, appointment_id)
