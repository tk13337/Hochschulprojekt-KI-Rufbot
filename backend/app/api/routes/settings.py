"""Firmendaten (Name, Adresse, Öffnungszeiten …), die Webseite, E-Mails und Sprach-KI verwenden."""

from fastapi import APIRouter

from app.api.deps import AdminUser, CurrentUser, DbSession
from app.core.config import get_settings
from app.notifications.providers import get_email_provider
from app.schemas.company import (
    CompanySettingsRead,
    CompanySettingsUpdate,
    IntegrationStatus,
)
from app.services import company_service

router = APIRouter(tags=["Einstellungen"])


@router.get("/settings/company", response_model=CompanySettingsRead)
def get_company(db: DbSession, _: CurrentUser):
    """Die gespeicherten Firmendaten."""
    return company_service.get_company(db)


@router.put("/settings/company", response_model=CompanySettingsRead)
def update_company(data: CompanySettingsUpdate, db: DbSession, _: AdminUser):
    """Ändert die Firmendaten (nur Admin)."""
    return company_service.update_company(db, data)


@router.get("/settings/integrations", response_model=IntegrationStatus)
def integrations(_: CurrentUser) -> IntegrationStatus:
    """Zeigt nur, OB Zugänge konfiguriert sind – nie die Schlüssel selbst."""
    s = get_settings()
    voice_configured = {
        "openai": bool(s.openai_api_key),
        "elevenlabs": bool(s.elevenlabs_api_key and s.elevenlabs_agent_id),
    }.get(s.voice_provider, False)
    return IntegrationStatus(
        voice_provider=s.voice_provider,
        voice_configured=voice_configured,
        calendar_provider=s.calendar_provider,
        telephony_configured=False,
        email_provider=get_email_provider(s).name,
        email_configured=bool(s.brevo_api_key and s.notify_sender_email),
    )
