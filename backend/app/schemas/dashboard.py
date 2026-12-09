from datetime import datetime

from pydantic import BaseModel


class ActivityItem(BaseModel):
    kind: str  # conversation | appointment | callback
    id: int
    title: str
    status: str
    timestamp: datetime


class DashboardStats(BaseModel):
    conversations_total: int
    conversations_today: int
    callbacks_open: int
    appointments_open: int
    resolved_total: int
    recent_activity: list[ActivityItem]


class CountItem(BaseModel):
    key: str
    count: int


class DayCount(BaseModel):
    date: str  # ISO-Datum (YYYY-MM-DD)
    count: int


class AppointmentFunnel(BaseModel):
    requested: int  # im Zeitraum eingegangene Terminanfragen
    confirmed: int  # davon bestätigt oder erledigt
    declined: int  # davon abgelehnt
    cancelled: int  # davon vom Kunden abgesagt
    open: int  # davon noch in Bearbeitung (offen/vorgeschlagen)


class DashboardAnalytics(BaseModel):
    """Auswertung eines Zeitraums – alle Werte aus echten Daten berechnet."""

    days: int
    conversations: int
    previous_conversations: int  # gleich langer Zeitraum direkt davor (Vergleichswert)
    calls_per_day: list[DayCount]
    calls_per_hour: list[int]  # 24 Werte, Index = Stunde (lokale Zeit)
    categories: list[CountItem]
    avg_duration_seconds: int | None  # nur beendete Anrufe (ohne manuell nachgetragene); None ohne Daten
    without_callback_rate: float | None  # Anteil Gespräche ohne Rückrufwunsch (0–1)
    appointments: AppointmentFunnel
    top_services: list[CountItem]
    callbacks: int
