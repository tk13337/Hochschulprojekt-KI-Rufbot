"""UT-CAL: Kalender- und Verfügbarkeitslogik (Unit-Ebene)."""

from datetime import datetime, time, timedelta

import pytest

from app.core.errors import ConflictError
from app.models import CalendarEvent
from app.models.enums import CalendarEventStatus, CalendarEventType
from app.services import calendar_service
from app.services.company_service import get_company
from tests.conftest import next_weekday


def test_overlap_is_half_open() -> None:
    """UT-CAL-01: direkt aneinandergrenzende Termine überschneiden sich nicht."""
    a = datetime(2030, 1, 7, 9)
    assert not calendar_service.overlaps(a, a + timedelta(hours=1), a + timedelta(hours=1), a + timedelta(hours=2))
    assert calendar_service.overlaps(a, a + timedelta(hours=1), a + timedelta(minutes=30), a + timedelta(hours=2))


def test_free_slots_respect_opening_hours(db) -> None:
    """UT-CAL-02: Mo–Fr 7:30–17:30 bei 60 Minuten -> 10 Zeitfenster pro Tag, erstes 7:30."""
    day = next_weekday(3)
    slots = calendar_service.free_slots(db, get_company(db), day, days=1)
    assert len(slots) == 10
    assert slots[0][0] == datetime.combine(day, time(7, 30))
    assert slots[-1][1] == datetime.combine(day, time(17, 30))


def test_no_slots_on_sunday(db) -> None:
    """UT-CAL-03"""
    day = next_weekday(1)
    while day.weekday() != 6:
        day += timedelta(days=1)
    assert calendar_service.free_slots(db, get_company(db), day, days=1) == []


def test_busy_slot_is_excluded(db) -> None:
    """UT-CAL-04: belegtes Fenster wird nicht angeboten."""
    day = next_weekday(3)
    start = datetime.combine(day, time(9, 30))
    db.add(
        CalendarEvent(
            title="belegt",
            start=start,
            end=start + timedelta(hours=1),
            event_type=CalendarEventType.BLOCKER,
            status=CalendarEventStatus.BESTAETIGT,
        )
    )
    db.commit()
    starts = [s for s, _ in calendar_service.free_slots(db, get_company(db), day, days=1)]
    assert start not in starts
    assert len(starts) == 9


def test_past_slots_are_excluded(db) -> None:
    """UT-CAL-05: Zeitfenster vor 'jetzt' werden nicht angeboten."""
    day = next_weekday(3)
    now = datetime.combine(day, time(12, 0))
    slots = calendar_service.free_slots(db, get_company(db), day, days=1, now=now)
    assert all(s > now for s, _ in slots)
    assert slots[0][0] == datetime.combine(day, time(12, 30))


def test_ensure_slot_free_raises_on_conflict(db) -> None:
    """UT-CAL-06: Doppelbuchungsschutz."""
    start = datetime.combine(next_weekday(3), time(10, 30))
    db.add(CalendarEvent(title="belegt", start=start, end=start + timedelta(hours=1)))
    db.commit()
    with pytest.raises(ConflictError):
        calendar_service.ensure_slot_free(db, start + timedelta(minutes=30), start + timedelta(minutes=90))


def test_format_slot_is_german() -> None:
    """UT-CAL-07"""
    start = datetime(2026, 12, 8, 9, 0)
    assert calendar_service.format_slot(start, start + timedelta(hours=1)) == "Dienstag, 08.12.2026, 09:00–10:00 Uhr"
