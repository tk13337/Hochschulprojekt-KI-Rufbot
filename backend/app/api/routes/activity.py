"""Verlauf eines Vorgangs (alle Mitarbeitenden) und Übersicht aller Aktionen (nur Admins, US-41)."""

from typing import Literal

from fastapi import APIRouter, Query

from app.api.deps import AdminUser, CurrentUser, DbSession
from app.schemas.activity import ActivityOverview, ActivityRead
from app.services import activity_service

router = APIRouter(prefix="/activity", tags=["Verlauf"])


@router.get("", response_model=ActivityOverview)
def overview(
    db: DbSession,
    _: AdminUser,
    days: int = Query(default=30, ge=1, le=365),
    actor: str | None = Query(default=None, max_length=120),
    entity_type: Literal["appointment", "callback"] | None = None,
):
    """Wer hat was wann bestätigt, zugeordnet oder erledigt – über alle Vorgänge, neueste zuerst."""
    return activity_service.overview(db, days=days, actor=actor or None, entity_type=entity_type)


@router.get("/{entity_type}/{entity_id}", response_model=list[ActivityRead])
def activity(entity_type: Literal["appointment", "callback"], entity_id: int, db: DbSession, _: CurrentUser):
    """Wer hat wann was an der Terminanfrage bzw. dem Rückrufwunsch getan (älteste zuerst)."""
    return activity_service.history(db, entity_type, entity_id)
