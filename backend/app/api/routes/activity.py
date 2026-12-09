"""Verlauf eines Vorgangs abrufen (nur für angemeldete Mitarbeitende)."""

from typing import Literal

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.schemas.activity import ActivityRead
from app.services import activity_service

router = APIRouter(prefix="/activity", tags=["Verlauf"])


@router.get("/{entity_type}/{entity_id}", response_model=list[ActivityRead])
def activity(entity_type: Literal["appointment", "callback"], entity_id: int, db: DbSession, _: CurrentUser):
    """Wer hat wann was an der Terminanfrage bzw. dem Rückrufwunsch getan (älteste zuerst)."""
    return activity_service.history(db, entity_type, entity_id)
