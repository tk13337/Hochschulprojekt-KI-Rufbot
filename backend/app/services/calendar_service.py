"""Kalenderlogik: Belegung prüfen, freie Zeitfenster berechnen, Doppelbuchungen verhindern.

Die Anwendung arbeitet mit einem lokalen Kalender (Tabelle ``calendar_events``).
Eine externe Quelle (z. B. Google Calendar) kann später über
``BusyTimeProvider`` angebunden werden, ohne die Terminlogik zu ändern.
"""

from collections.abc import Iterable
from datetime import date, datetime, time, timedelta
from typing import Protocol

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, DomainError, NotFoundError
from app.core.time import now_local
from app.models import CalendarEvent, CompanySettings
from app.models.enums import CalendarEventStatus, CalendarEventType
from app.schemas.calendar import BlockerCreate
from app.schemas.company import WEEKDAY_KEYS

GERMAN_WEEKDAYS = ("Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag")

Interval = tuple[datetime, datetime]


class BusyTimeProvider(Protocol):
    """Schnittstelle für Quellen belegter Zeiten (lokal, Google, …)."""

    def busy_intervals(self, db: Session, start: datetime, end: datetime) -> list[Interval]:
        """Liefert alle belegten Zeiträume, die sich mit [start, end) überschneiden."""
        ...


class LocalCalendarProvider:
    """Belegte Zeiten aus der lokalen Datenbank."""

    def busy_intervals(self, db: Session, start: datetime, end: datetime) -> list[Interval]:
        """Belegte Zeiten aus Terminen und Sperrzeiten der eigenen Datenbank."""
        return [(e.start, e.end) for e in find_overlapping_events(db, start, end)]


def overlaps(a_start: datetime, a_end: datetime, b_start: datetime, b_end: datetime) -> bool:
    """Halboffene Intervalle [start, end) überschneiden sich."""
    return a_start < b_end and b_start < a_end


def find_overlapping_events(
    db: Session, start: datetime, end: datetime, exclude_event_id: int | None = None
) -> list[CalendarEvent]:
    """Kalendereinträge, die sich mit ``start``–``end`` überschneiden."""
    stmt = select(CalendarEvent).where(CalendarEvent.start < end, CalendarEvent.end > start)
    if exclude_event_id is not None:
        stmt = stmt.where(CalendarEvent.id != exclude_event_id)
    return list(db.scalars(stmt.order_by(CalendarEvent.start)))


def ensure_slot_free(db: Session, start: datetime, end: datetime, exclude_event_id: int | None = None) -> None:
    """Wirft ``ConflictError``, wenn das Zeitfenster bereits belegt ist (Doppelbuchungsschutz)."""
    if end <= start:
        raise DomainError("Das Ende muss nach dem Beginn liegen.")
    conflicts = find_overlapping_events(db, start, end, exclude_event_id)
    if conflicts:
        raise ConflictError(f"Das Zeitfenster {format_slot(start, end)} ist bereits belegt.")


def format_slot(start: datetime, end: datetime) -> str:
    """z. B. ``Dienstag, 08.12.2026, 09:00–10:00 Uhr``."""
    return f"{GERMAN_WEEKDAYS[start.weekday()]}, {start:%d.%m.%Y}, {start:%H:%M}–{end:%H:%M} Uhr"


def _parse_hhmm(value: str) -> time:
    hours, minutes = value.split(":")
    return time(int(hours), int(minutes))


def opening_ranges_for(company: CompanySettings, day: date) -> list[Interval]:
    """Öffnungszeiten eines Tages als Datums-Intervalle."""
    ranges = (company.opening_hours or {}).get(WEEKDAY_KEYS[day.weekday()], [])
    return [(datetime.combine(day, _parse_hhmm(s)), datetime.combine(day, _parse_hhmm(e))) for s, e in ranges]


def free_slots(
    db: Session,
    company: CompanySettings,
    date_from: date,
    days: int = 7,
    duration_minutes: int | None = None,
    limit: int | None = None,
    now: datetime | None = None,
    provider: BusyTimeProvider | None = None,
) -> list[Interval]:
    """Berechnet freie Zeitfenster innerhalb der Öffnungszeiten.

    Ein Fenster ist frei, wenn es (1) vollständig in den Öffnungszeiten liegt,
    (2) in der Zukunft beginnt und (3) sich mit keinem Kalendereintrag überschneidet.
    Mögliche Anfangszeiten liegen im Stundenraster, bei Dauern wie 30 oder 45 Minuten im
    Halbstundenraster (US-44).
    """
    if days < 1:
        return []
    duration = timedelta(minutes=duration_minutes or company.appointment_slot_minutes)
    step = timedelta(minutes=60 if duration % timedelta(hours=1) == timedelta(0) else 30)
    now = now or now_local()
    provider = provider or LocalCalendarProvider()

    window_start = datetime.combine(date_from, time.min)
    window_end = window_start + timedelta(days=days)
    busy = provider.busy_intervals(db, window_start, window_end)

    result: list[Interval] = []
    for offset in range(days):
        day = date_from + timedelta(days=offset)
        for open_at, close_at in opening_ranges_for(company, day):
            slot_start = open_at
            while slot_start + duration <= close_at:
                slot_end = slot_start + duration
                if slot_start > now and not _overlaps_any(slot_start, slot_end, busy):
                    result.append((slot_start, slot_end))
                    if limit is not None and len(result) >= limit:
                        return result
                slot_start += step
    return result


def _overlaps_any(start: datetime, end: datetime, intervals: Iterable[Interval]) -> bool:
    return any(overlaps(start, end, b_start, b_end) for b_start, b_end in intervals)


def is_within_opening_hours(company: CompanySettings, start: datetime, end: datetime) -> bool:
    """Ob das Zeitfenster vollständig in den Öffnungszeiten liegt."""
    return any(o <= start and end <= c for o, c in opening_ranges_for(company, start.date()))


def list_events(db: Session, start: datetime, end: datetime) -> list[CalendarEvent]:
    """Alle Kalendereinträge im Zeitraum."""
    return find_overlapping_events(db, start, end)


def create_blocker(db: Session, data: BlockerCreate) -> CalendarEvent:
    """Legt eine Sperrzeit an. Wirft ``ConflictError`` bei Überschneidung."""
    ensure_slot_free(db, data.start, data.end)
    event = CalendarEvent(
        title=data.title,
        start=data.start,
        end=data.end,
        notes=data.notes,
        event_type=CalendarEventType.BLOCKER,
        status=CalendarEventStatus.BESTAETIGT,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def delete_blocker(db: Session, event_id: int) -> None:
    """Löscht eine Sperrzeit; Termine werden über ihre Terminanfrage verwaltet."""
    event = db.get(CalendarEvent, event_id)
    if event is None:
        raise NotFoundError("Kalendereintrag nicht gefunden.")
    if event.event_type != CalendarEventType.BLOCKER:
        raise DomainError("Termine werden über die Terminverwaltung geändert, nicht direkt im Kalender.")
    db.delete(event)
    db.commit()
