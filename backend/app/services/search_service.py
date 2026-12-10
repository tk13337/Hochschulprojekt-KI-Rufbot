"""Suche über Terminanfragen, Rückrufe und Gespräche sowie Kundenhistorie.

Kontakte werden über die normalisierte Telefonnummer (z. B. ``+49461123456``) einem Kunden
zugeordnet. Die Kundentabelle mit der Kundennummer pflegt ``app.models.customer_sync`` (ADR-15);
die Suche findet Kunden auch über ihre Nummer (``K-10001``).
"""

import re
from datetime import datetime

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models import AppointmentRequest, CallbackRequest, Conversation, Customer
from app.schemas.search import CustomerHistory, CustomerHit, SearchHit, SearchResult
from app.services.customer_service import find_by_phone, parse_number
from app.services.phone import InvalidPhoneNumberError, normalize_phone

PER_KIND = 6
MAX_CUSTOMERS = 5


def _like(text: str) -> str:
    """LIKE-Muster mit maskierten Platzhaltern (``%`` und ``_`` im Suchtext sind keine Joker)."""
    escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


def _phone_fragment(query: str) -> str | None:
    """Ziffernfolge für die Suche nach Telefonnummern (``0461 55`` → ``46155``)."""
    digits = re.sub(r"\D", "", query)
    if len(digits) < 3:
        return None
    try:
        return normalize_phone(query).lstrip("+")
    except InvalidPhoneNumberError:
        return digits.lstrip("0") or None


def _appointment_hit(a: AppointmentRequest) -> SearchHit:
    sub = a.service_type + (f" · {a.reference_code}" if a.reference_code else "")
    return SearchHit(
        kind="appointment",
        id=a.id,
        title=a.customer_name,
        subtitle=sub,
        status=str(a.status),
        phone=a.customer_phone,
        timestamp=a.created_at,
    )


def _callback_hit(c: CallbackRequest) -> SearchHit:
    return SearchHit(
        kind="callback",
        id=c.id,
        title=c.name,
        subtitle=c.reason[:120],
        status=str(c.status),
        phone=c.phone,
        timestamp=c.created_at,
    )


def _conversation_hit(c: Conversation) -> SearchHit:
    return SearchHit(
        kind="conversation",
        id=c.id,
        title=c.caller_name or "Unbekannter Anrufer",
        subtitle=(c.summary or c.concern or "")[:120],
        status=str(c.status),
        phone=c.caller_phone,
        timestamp=c.started_at,
    )


def search(db: Session, query: str) -> SearchResult:
    """Sucht in Terminanfragen, Rückrufen und Gesprächen; leitet daraus passende Kunden ab."""
    q = query.strip()
    pattern = _like(q)
    # Kundennummer (K-10001): Kontakte dieses Kunden über seine Telefonnummer finden
    number_id = parse_number(q)
    by_number = db.get(Customer, number_id) if number_id else None
    phone = by_number.phone.lstrip("+") if by_number else _phone_fragment(q)
    phone_like = _like(phone) if phone else None

    def with_phone(column, *others):
        conditions = [o.ilike(pattern, escape="\\") for o in others]
        if phone_like:
            conditions.append(column.like(phone_like, escape="\\"))
        return or_(*conditions)

    appts = db.scalars(
        select(AppointmentRequest)
        .where(
            with_phone(
                AppointmentRequest.customer_phone,
                AppointmentRequest.customer_name,
                AppointmentRequest.customer_email,
                AppointmentRequest.reference_code,
                AppointmentRequest.service_type,
            )
        )
        .order_by(AppointmentRequest.created_at.desc())
        .limit(PER_KIND)
    ).all()
    callbacks = db.scalars(
        select(CallbackRequest)
        .where(with_phone(CallbackRequest.phone, CallbackRequest.name, CallbackRequest.reason))
        .order_by(CallbackRequest.created_at.desc())
        .limit(PER_KIND)
    ).all()
    convs = db.scalars(
        select(Conversation)
        .where(
            with_phone(Conversation.caller_phone, Conversation.caller_name, Conversation.summary, Conversation.concern)
        )
        .order_by(Conversation.started_at.desc())
        .limit(PER_KIND)
    ).all()

    hits = [_appointment_hit(a) for a in appts] + [_callback_hit(c) for c in callbacks]
    hits += [_conversation_hit(c) for c in convs]
    hits.sort(key=lambda h: h.timestamp, reverse=True)

    # Kunden aus den Treffern ableiten (eine Zeile je Telefonnummer, neuester Name)
    names: dict[str, str] = {}
    if by_number:
        names[by_number.phone] = by_number.name or "Unbekannter Anrufer"
    for h in hits:
        if h.phone and h.phone not in names and h.title != "Unbekannter Anrufer":
            names[h.phone] = h.title
    customers = []
    for p, n in list(names.items())[:MAX_CUSTOMERS]:
        known = find_by_phone(db, p)
        customers.append(
            CustomerHit(phone=p, name=n, number=known.number if known else None, contacts=_count_contacts(db, p))
        )
    return SearchResult(query=q, customers=customers, hits=hits)


def _count_contacts(db: Session, phone: str) -> int:
    return (
        len(db.scalars(select(AppointmentRequest.id).where(AppointmentRequest.customer_phone == phone)).all())
        + len(db.scalars(select(CallbackRequest.id).where(CallbackRequest.phone == phone)).all())
        + len(db.scalars(select(Conversation.id).where(Conversation.caller_phone == phone)).all())
    )


def customer_history(db: Session, phone: str) -> CustomerHistory | None:
    """Alle Kontakte zu einer Telefonnummer, neueste zuerst; ``None``, wenn es keine gibt."""
    phone = normalize_phone(phone)
    appts = db.scalars(select(AppointmentRequest).where(AppointmentRequest.customer_phone == phone)).all()
    callbacks = db.scalars(select(CallbackRequest).where(CallbackRequest.phone == phone)).all()
    convs = db.scalars(select(Conversation).where(Conversation.caller_phone == phone)).all()
    timeline = [_appointment_hit(a) for a in appts] + [_callback_hit(c) for c in callbacks]
    timeline += [_conversation_hit(c) for c in convs]
    if not timeline:
        return None
    timeline.sort(key=lambda h: h.timestamp, reverse=True)

    named = [h.title for h in timeline if h.title != "Unbekannter Anrufer"]

    latest_email = max((a for a in appts if a.customer_email), key=lambda a: a.created_at, default=None)
    first: datetime | None = min((h.timestamp for h in timeline), default=None)
    known = find_by_phone(db, phone)
    return CustomerHistory(
        phone=phone,
        number=known.number if known else None,
        name=named[0] if named else "Unbekannter Anrufer",
        email=latest_email.customer_email if latest_email else None,
        first_contact=first,
        appointments=len(appts),
        callbacks=len(callbacks),
        conversations=len(convs),
        timeline=timeline,
    )
