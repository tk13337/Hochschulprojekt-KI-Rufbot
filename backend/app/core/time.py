"""Zeit-Hilfsfunktionen.

Alle Zeitpunkte werden als *naive* lokale Zeit (Standard: Europe/Berlin)
gespeichert. Das hält die SQLite-Speicherung einfach und entspricht der
Arbeitsweise eines lokalen Betriebs mit einem Standort.
"""

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from app.core.config import get_settings


def now_local() -> datetime:
    """Aktuelle lokale Zeit ohne Zeitzoneninfo, sekundengenau."""
    tz = ZoneInfo(get_settings().timezone)
    return datetime.now(tz).replace(tzinfo=None, microsecond=0)


def day_bounds(day: date) -> tuple[datetime, datetime]:
    """Beginn und Ende (exklusiv) eines Kalendertags in lokaler Zeit – für Tagesfilter."""
    start = datetime.combine(day, time.min)
    return start, start + timedelta(days=1)
