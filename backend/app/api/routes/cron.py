"""Geplante Aufgaben, ausgelöst von Vercel Cron (siehe backend/vercel.json).

Vercel sendet bei jedem Aufruf ``Authorization: Bearer <CRON_SECRET>``. Ohne gesetztes
Geheimnis ist der Endpunkt deaktiviert, damit niemand von außen E-Mails auslösen kann.
"""

import secrets

from fastapi import APIRouter, Header, HTTPException, status

from app.api.deps import DbSession
from app.core.config import get_settings
from app.services import notification_service

router = APIRouter(prefix="/cron", tags=["Geplante Aufgaben"])


def _check_secret(authorization: str | None) -> None:
    secret = get_settings().cron_secret
    if not secret:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Geplante Aufgaben sind nicht eingerichtet.")
    if not authorization or not secrets.compare_digest(authorization, f"Bearer {secret}"):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Nicht berechtigt.")


@router.get("/reminders")
def send_reminders(db: DbSession, authorization: str | None = Header(default=None)) -> dict[str, int]:
    """Erinnerungsmails für bestätigte Termine am Folgetag versenden."""
    _check_secret(authorization)
    return {"reminders": notification_service.send_reminders(db)}
