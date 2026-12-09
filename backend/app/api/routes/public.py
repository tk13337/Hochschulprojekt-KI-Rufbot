"""Öffentliche Endpunkte ohne Anmeldung – für die Firmen-Webseite und das Anruf-Widget.

Ausgeliefert werden nur Informationen, die ohnehin für Kunden bestimmt sind:
Stammdaten des Unternehmens und die aktiven Einträge der Wissensbasis (also genau das,
was auch der Sprachagent jedem Anrufer sagen darf). Interne Felder wie Suchbegriffe,
Notizen oder Kundendaten werden nicht ausgegeben.
"""

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import DbSession
from app.core.rate_limit import RateLimiter, client_ip
from app.models import AppointmentRequest, KnowledgeBaseEntry
from app.models.enums import AppointmentStatus, NotificationEvent, NotificationStatus
from app.schemas.company import PublicCompanyInfo
from app.schemas.knowledge import PublicKnowledgeEntry
from app.services import activity_service, appointment_service, company_service, notification_service
from app.services.calendar_service import format_slot
from app.services.phone import InvalidPhoneNumberError, normalize_phone

router = APIRouter(prefix="/public", tags=["Öffentlich"])


@router.get("/company", response_model=PublicCompanyInfo)
def public_company(db: DbSession):
    """Stammdaten und Öffnungszeiten des Unternehmens."""
    return company_service.get_company(db)


@router.get("/knowledge", response_model=list[PublicKnowledgeEntry])
def public_knowledge(db: DbSession):
    """Aktive Wissenseinträge (Leistungen, Preise, FAQ …) für die Firmen-Webseite."""
    stmt = (
        select(KnowledgeBaseEntry)
        .where(KnowledgeBaseEntry.is_active.is_(True))
        .order_by(KnowledgeBaseEntry.category, KnowledgeBaseEntry.title)
    )
    return list(db.scalars(stmt))


# --- Termin-Statusseite ------------------------------------------------------

# Schutz gegen Durchprobieren von Vorgangsnummern
status_limiter = RateLimiter(max_calls=20, window_seconds=600)

STATUS_TEXT = {
    AppointmentStatus.OFFEN: "Ihre Anfrage ist eingegangen. Ein Mitarbeiter meldet sich mit einem Terminvorschlag.",
    AppointmentStatus.VORGESCHLAGEN: (
        "Ein Zeitfenster ist für Sie reserviert. Die Bestätigung durch einen Mitarbeiter steht noch aus."
    ),
    AppointmentStatus.BESTAETIGT: "Ihr Termin ist verbindlich bestätigt.",
    AppointmentStatus.ABGELEHNT: (
        "Dieser Termin konnte leider nicht bestätigt werden. Bitte rufen Sie uns für einen neuen Termin an."
    ),
    AppointmentStatus.ERLEDIGT: "Dieser Termin ist abgeschlossen. Vielen Dank für Ihren Besuch!",
    AppointmentStatus.STORNIERT: "Sie haben diesen Termin abgesagt. Das Zeitfenster wurde freigegeben.",
}
NOT_FOUND = "Keine Terminanfrage gefunden. Bitte Vorgangsnummer und Telefonnummer prüfen."
# Nur solange der Termin noch bevorsteht, kann der Kunde absagen oder einen anderen Termin wünschen
CHANGEABLE = frozenset({AppointmentStatus.OFFEN, AppointmentStatus.VORGESCHLAGEN, AppointmentStatus.BESTAETIGT})


class AppointmentStatusQuery(BaseModel):
    """Abfrage der Statusseite: Vorgangsnummer und Telefonnummer müssen zusammenpassen."""

    reference_code: str = Field(min_length=3, max_length=16)
    phone: str = Field(min_length=1, max_length=40)  # Prüfung über normalize_phone -> einheitliche 404


class AppointmentCancel(AppointmentStatusQuery):
    """Absage durch den Kunden, optional mit Grund."""

    reason: str | None = Field(default=None, max_length=500)


class AppointmentChangeRequest(AppointmentStatusQuery):
    """Wunsch des Kunden nach einem anderen Termin (Freitext)."""

    wish: str = Field(min_length=2, max_length=500)


class AppointmentStatusInfo(BaseModel):
    """Was die Statusseite über einen Termin zeigt (ohne interne Notizen)."""

    reference_code: str
    service_type: str
    status: AppointmentStatus
    status_text: str
    slot: str | None
    can_change: bool  # Absagen / anderen Termin wünschen möglich
    change_request: str | None  # eigener, noch offener Änderungswunsch des Kunden


class PublicActionResult(BaseModel):
    """Antwort auf Absage oder Änderungswunsch: Meldung für den Kunden und neuer Stand."""

    message: str
    appointment: AppointmentStatusInfo


def _verified_appointment(data: AppointmentStatusQuery, request: Request, db: Session) -> AppointmentRequest:
    """Prüft Vorgangsnummer + Telefonnummer (mit Rate-Limit). Fehler immer mit derselben Meldung."""
    if not status_limiter.allow(client_ip(request)):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Zu viele Anfragen. Bitte später erneut versuchen.")
    try:
        phone = normalize_phone(data.phone)
    except InvalidPhoneNumberError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND) from None
    appt = appointment_service.find_by_reference(db, data.reference_code)
    if appt is None or appt.customer_phone != phone:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    return appt


def _slot_text(appt: AppointmentRequest) -> str | None:
    if appt.requested_start is None or appt.requested_end is None:
        return None
    return format_slot(appt.requested_start, appt.requested_end)


def _status_info(appt: AppointmentRequest) -> AppointmentStatusInfo:
    return AppointmentStatusInfo(
        reference_code=appt.reference_code or "",
        service_type=appt.service_type,
        status=appt.status,
        status_text=STATUS_TEXT[appt.status],
        slot=_slot_text(appt) if appt.status != AppointmentStatus.ABGELEHNT else None,
        can_change=appt.status in CHANGEABLE,
        change_request=appt.change_request,
    )


def _ensure_changeable(appt: AppointmentRequest) -> None:
    if appt.status not in CHANGEABLE:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Dieser Termin kann online nicht mehr geändert werden. Bitte rufen Sie uns an.",
        )


@router.post("/appointment-status", response_model=AppointmentStatusInfo)
def appointment_status(data: AppointmentStatusQuery, request: Request, db: DbSession) -> AppointmentStatusInfo:
    """Kunden prüfen den Stand ihrer Terminanfrage mit Vorgangsnummer + Telefonnummer.

    Beide Angaben müssen passen; bei Fehlern gibt es bewusst dieselbe Meldung (kein Rückschluss,
    ob die Vorgangsnummer existiert). Es werden keine persönlichen Daten zurückgegeben.
    """
    return _status_info(_verified_appointment(data, request, db))


@router.post("/appointment-cancel", response_model=PublicActionResult)
def appointment_cancel(data: AppointmentCancel, request: Request, db: DbSession) -> PublicActionResult:
    """Kunde sagt seinen Termin selbst ab: Status „Vom Kunden abgesagt“, Zeitfenster wird freigegeben.

    Hat der Kunde eine E-Mail-Adresse hinterlegt, bekommt er eine Bestätigung der Absage.
    """
    appt = _verified_appointment(data, request, db)
    _ensure_changeable(appt)
    note = "Vom Kunden über die Statusseite abgesagt."
    if data.reason and data.reason.strip():
        note += f" Grund: {data.reason.strip()}"
    appt.notes = f"{appt.notes}\n{note}" if appt.notes else note
    appt = appointment_service.change_status(db, appt.id, AppointmentStatus.STORNIERT)
    activity_service.log(db, "appointment", appt.id, note, activity_service.CUSTOMER)
    mail = notification_service.notify(db, appt, NotificationEvent.TERMIN_STORNIERT)
    message = "Ihr Termin wurde abgesagt."
    if mail is not None and mail.status != NotificationStatus.FEHLGESCHLAGEN:
        message += " Eine Bestätigung ist per E-Mail unterwegs."
    return PublicActionResult(message=message, appointment=_status_info(appt))


@router.post("/appointment-change-request", response_model=PublicActionResult, status_code=status.HTTP_201_CREATED)
def appointment_change_request(data: AppointmentChangeRequest, request: Request, db: DbSession) -> PublicActionResult:
    """Kunde wünscht einen anderen Termin. Der Wunsch wird an der Terminanfrage vorgemerkt; im Dashboard
    wählt ein Mitarbeiter ein neues Zeitfenster (-> neuer Vorschlag, wie im normalen Ablauf). Bis dahin
    bleibt der bisherige Termin bestehen."""
    appt = _verified_appointment(data, request, db)
    _ensure_changeable(appt)
    appt = appointment_service.record_change_request(db, appt, data.wish.strip())
    activity_service.log(
        db, "appointment", appt.id, f"Anderer Termin gewünscht: {data.wish.strip()}", activity_service.CUSTOMER
    )
    return PublicActionResult(
        message=(
            "Ihr Änderungswunsch ist eingegangen. Wir schlagen Ihnen einen neuen Termin vor"
            f"{' (per E-Mail)' if appt.customer_email else ' und melden uns telefonisch'}. "
            "Bis dahin bleibt Ihr bisheriger Termin bestehen."
        ),
        appointment=_status_info(appt),
    )
