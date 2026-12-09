"""Kennzahlen für die Übersicht und die Seitenleiste."""

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DbSession
from app.schemas.dashboard import DashboardAnalytics, DashboardStats
from app.services import analytics_service, dashboard_service, retention_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
def stats(db: DbSession, _: CurrentUser):
    """Kennzahlen und letzte Aktivitäten. Setzt nebenbei die Löschfrist durch (abgelaufene Daten werden entfernt)."""
    retention_service.purge_expired(db)  # Löschfrist durchsetzen (siehe retention_service)
    return dashboard_service.get_stats(db)


@router.get("/analytics", response_model=DashboardAnalytics)
def analytics(db: DbSession, _: CurrentUser, days: int = Query(30, ge=7, le=90)):
    """Auswertung der letzten ``days`` Tage (Gespräche, Termine, Rückrufe)."""
    return analytics_service.get_analytics(db, days)
