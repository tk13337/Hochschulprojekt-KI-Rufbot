"""Gesprächsauswertung und KI-Qualitätskontrolle (nur für angemeldete Mitarbeitende)."""

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DbSession
from app.schemas.quality import QualityOverview
from app.services import quality_service

router = APIRouter(prefix="/quality", tags=["Qualität"])


@router.get("", response_model=QualityOverview)
def quality_overview(db: DbSession, _: CurrentUser, days: int = Query(30, ge=7, le=90)):
    """Bewertung der KI-Gespräche im Zeitraum: Prüfpunkte, Wissenslücken, Gespräche zur Prüfung."""
    return quality_service.overview(db, days=days)
