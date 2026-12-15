"""Kalender: Termine und Sperrzeiten anzeigen, freie Zeitfenster berechnen, Sperrzeiten setzen."""

from datetime import date, datetime, timedelta

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession
from app.core.time import now_local
from app.schemas.calendar import BlockerCreate, CalendarEventRead, TimeSlot
from app.services import calendar_service, service_durations
from app.services.company_service import get_company

router = APIRouter(prefix="/calendar", tags=["Kalender"])


@router.get("/events", response_model=list[CalendarEventRead])
def list_events(db: DbSession, _: CurrentUser, start: datetime | None = None, end: datetime | None = None):
    """Kalendereinträge im Zeitraum (Standard: ab heute 14 Tage)."""
    start = start or datetime.combine(now_local().date(), datetime.min.time())
    end = end or start + timedelta(days=14)
    return calendar_service.list_events(db, start, end)


@router.get("/availability", response_model=list[TimeSlot])
def availability(
    db: DbSession,
    _: CurrentUser,
    date_from: date | None = None,
    days: int = Query(7, ge=1, le=31),
    limit: int = Query(50, ge=1, le=500),
    service_type: str | None = Query(None, max_length=200),
):
    """Freie Zeitfenster innerhalb der Öffnungszeiten, ohne Überschneidung mit bestehenden Einträgen.

    Mit ``service_type`` sind die Fenster so lang, wie die Leistung dauert (US-44).
    """
    company = get_company(db)
    minutes = service_durations.minutes_for(service_type, company.appointment_slot_minutes)
    slots = calendar_service.free_slots(
        db, company, date_from or now_local().date(), days=days, duration_minutes=minutes, limit=limit
    )
    return [TimeSlot(start=s, end=e, label=calendar_service.format_slot(s, e)) for s, e in slots]


@router.post("/blockers", response_model=CalendarEventRead, status_code=status.HTTP_201_CREATED)
def create_blocker(data: BlockerCreate, db: DbSession, _: CurrentUser):
    """Legt eine Sperrzeit an (z. B. Betriebsurlaub). 409 bei Überschneidung."""
    return calendar_service.create_blocker(db, data)


@router.delete("/blockers/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_blocker(event_id: int, db: DbSession, _: CurrentUser) -> None:
    """Entfernt eine Sperrzeit. Termine lassen sich hier nicht löschen."""
    calendar_service.delete_blocker(db, event_id)
