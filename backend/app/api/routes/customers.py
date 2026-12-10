"""Kundenübersicht mit Kundennummern (nur für angemeldete Mitarbeitende)."""

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DbSession
from app.schemas.customer import CustomerOverview
from app.services import customer_service
from app.services.customer_service import CustomerFilter, CustomerSort

router = APIRouter(tags=["Suche & Kunden"])


@router.get("/customers/overview", response_model=CustomerOverview)
def overview(
    db: DbSession,
    _: CurrentUser,
    q: str | None = Query(default=None, max_length=100),
    filter: CustomerFilter = "alle",  # noqa: A002 - Name des Query-Parameters
    sort: CustomerSort = "letzter_kontakt",
):
    """Alle Kunden mit Kundennummer, Kontakten, offenen Vorgängen und nächstem Termin.

    Filter: ``offen`` (offene Vorgänge), ``stamm`` (mind. 2 Kontakte), ``neu`` (erster Kontakt
    in den letzten 30 Tagen). Sortierung: ``letzter_kontakt``, ``name``, ``nummer``, ``kontakte``.
    """
    return customer_service.overview(db, q=q, filter_=filter, sort=sort)
