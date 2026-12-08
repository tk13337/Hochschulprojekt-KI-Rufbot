"""Öffentliche Endpunkte ohne Anmeldung – für die Firmen-Webseite und das Anruf-Widget.

Ausgeliefert werden nur Informationen, die ohnehin für Kunden bestimmt sind:
Stammdaten des Unternehmens und die aktiven Einträge der Wissensbasis (also genau das,
was auch der Sprachagent jedem Anrufer sagen darf). Interne Felder wie Suchbegriffe,
Notizen oder Kundendaten werden nicht ausgegeben.
"""

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.api.deps import DbSession
from app.core.rate_limit import RateLimiter
from app.models import KnowledgeBaseEntry
from app.models.enums import AppointmentStatus
from app.schemas.company import PublicCompanyInfo
from app.schemas.knowledge import PublicKnowledgeEntry
from app.services import appointment_service, company_service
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
}
NOT_FOUND = "Keine Terminanfrage gefunden. Bitte Vorgangsnummer und Telefonnummer prüfen."


class AppointmentStatusQuery(BaseModel):
    reference_code: str = Field(min_length=3, max_length=16)
    phone: str = Field(min_length=1, max_length=40)  # Prüfung über normalize_phone -> einheitliche 404


class AppointmentStatusInfo(BaseModel):
    reference_code: str
    service_type: str
    status: AppointmentStatus
    status_text: str
    slot: str | None


@router.post("/appointment-status", response_model=AppointmentStatusInfo)
def appointment_status(data: AppointmentStatusQuery, request: Request, db: DbSession) -> AppointmentStatusInfo:
    """Kunden prüfen den Stand ihrer Terminanfrage mit Vorgangsnummer + Telefonnummer.

    Beide Angaben müssen passen; bei Fehlern gibt es bewusst dieselbe Meldung (kein Rückschluss,
    ob die Vorgangsnummer existiert). Es werden keine persönlichen Daten zurückgegeben.
    """
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "")).split(",")[0]
    if not status_limiter.allow(ip.strip()):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Zu viele Anfragen. Bitte später erneut versuchen.")
    try:
        phone = normalize_phone(data.phone)
    except InvalidPhoneNumberError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND) from None
    appt = appointment_service.find_by_reference(db, data.reference_code)
    if appt is None or appt.customer_phone != phone:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    has_slot = appt.requested_start is not None and appt.requested_end is not None
    slot = format_slot(appt.requested_start, appt.requested_end) if has_slot else None
    return AppointmentStatusInfo(
        reference_code=appt.reference_code or "",
        service_type=appt.service_type,
        status=appt.status,
        status_text=STATUS_TEXT[appt.status],
        slot=slot if appt.status != AppointmentStatus.ABGELEHNT else None,
    )
