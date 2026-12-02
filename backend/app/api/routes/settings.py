from fastapi import APIRouter

from app.api.deps import AdminUser, CurrentUser, DbSession
from app.core.config import get_settings
from app.schemas.company import (
    CompanySettingsRead,
    CompanySettingsUpdate,
    IntegrationStatus,
    PublicCompanyInfo,
)
from app.services import company_service

router = APIRouter(tags=["Einstellungen"])


@router.get("/settings/company", response_model=CompanySettingsRead)
def get_company(db: DbSession, _: CurrentUser):
    return company_service.get_company(db)


@router.put("/settings/company", response_model=CompanySettingsRead)
def update_company(data: CompanySettingsUpdate, db: DbSession, _: AdminUser):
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
    )


@router.get("/public/company", response_model=PublicCompanyInfo)
def public_company(db: DbSession):
    """Öffentliche Basisinfos für die Demo-Seite (ohne Anmeldung)."""
    return company_service.get_company(db)
