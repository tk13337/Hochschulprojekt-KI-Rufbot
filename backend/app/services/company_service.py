"""Zugriff auf die Unternehmensstammdaten (Singleton-Datensatz)."""

from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import CompanySettings
from app.schemas.company import CompanySettingsUpdate

COMPANY_ID = 1


def get_company(db: Session) -> CompanySettings:
    """Die Firmendaten. Wirft ``NotFoundError``, solange keine angelegt sind."""
    company = db.get(CompanySettings, COMPANY_ID)
    if company is None:
        raise NotFoundError("Es sind noch keine Unternehmensdaten hinterlegt.")
    return company


def update_company(db: Session, data: CompanySettingsUpdate) -> CompanySettings:
    """Speichert die Firmendaten (legt sie beim ersten Mal an)."""
    company = db.get(CompanySettings, COMPANY_ID)
    if company is None:
        company = CompanySettings(id=COMPANY_ID, name=data.name)
        db.add(company)
    for field, value in data.model_dump().items():
        setattr(company, field, value)
    db.commit()
    db.refresh(company)
    return company
