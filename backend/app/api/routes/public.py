"""Öffentliche Endpunkte ohne Anmeldung – für die Firmen-Webseite und das Anruf-Widget.

Ausgeliefert werden nur Informationen, die ohnehin für Kunden bestimmt sind:
Stammdaten des Unternehmens und die aktiven Einträge der Wissensbasis (also genau das,
was auch der Sprachagent jedem Anrufer sagen darf). Interne Felder wie Suchbegriffe,
Notizen oder Kundendaten werden nicht ausgegeben.
"""

from fastapi import APIRouter
from sqlalchemy import select

from app.api.deps import DbSession
from app.models import KnowledgeBaseEntry
from app.schemas.company import PublicCompanyInfo
from app.schemas.knowledge import PublicKnowledgeEntry
from app.services import company_service

router = APIRouter(prefix="/public", tags=["Öffentlich"])


@router.get("/company", response_model=PublicCompanyInfo)
def public_company(db: DbSession):
    """Stammdaten und Öffnungszeiten des Unternehmens."""
    return company_service.get_company(db)


@router.get("/knowledge", response_model=list[PublicKnowledgeEntry])
def public_knowledge(db: DbSession):
    """Aktive Wissenseinträge (Leistungen, Preise, FAQ …) für die Firmen-Webseite."""
    stmt = (
        select(KnowledgeBaseEntry)
        .where(KnowledgeBaseEntry.is_active.is_(True))
        .order_by(KnowledgeBaseEntry.category, KnowledgeBaseEntry.title)
    )
    return list(db.scalars(stmt))
