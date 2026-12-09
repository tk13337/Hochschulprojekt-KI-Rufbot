"""Suche im Dashboard und Kundenhistorie (nur für angemeldete Mitarbeitende)."""

from fastapi import APIRouter, HTTPException, Query, status

from app.api.deps import CurrentUser, DbSession
from app.schemas.search import CustomerHistory, SearchResult
from app.services import search_service
from app.services.phone import InvalidPhoneNumberError

router = APIRouter(tags=["Suche & Kunden"])


@router.get("/search", response_model=SearchResult)
def search(db: DbSession, _: CurrentUser, q: str = Query(min_length=2, max_length=100)):
    """Sucht in Namen, Telefonnummern, E-Mail, Vorgangsnummern, Leistungen und Zusammenfassungen."""
    return search_service.search(db, q)


@router.get("/customers", response_model=CustomerHistory)
def customer(db: DbSession, _: CurrentUser, phone: str = Query(min_length=3, max_length=40)):
    """Alle Gespräche, Terminanfragen und Rückrufe zu einer Telefonnummer."""
    try:
        history = search_service.customer_history(db, phone)
    except InvalidPhoneNumberError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from None
    if history is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Zu dieser Telefonnummer gibt es keine Kontakte.")
    return history
