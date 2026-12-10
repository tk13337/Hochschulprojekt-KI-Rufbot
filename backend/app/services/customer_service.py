"""Kundenübersicht: alle Kunden mit Kundennummer, Kennzahlen und Filtern (US-32).

Die Kundentabelle selbst pflegt ``app.models.customer_sync`` automatisch. Hier werden die
Kontakte je Telefonnummer gezählt – mit drei gruppierten Abfragen statt einer je Kunde.
"""

import re
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Literal

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, Conversation, Customer
from app.models.customer import NUMBER_OFFSET
from app.models.enums import AppointmentStatus, CallbackStatus
from app.schemas.customer import CustomerOverview, CustomerSummary

CustomerFilter = Literal["alle", "offen", "stamm", "neu"]
CustomerSort = Literal["letzter_kontakt", "name", "nummer", "kontakte"]

OPEN_APPOINTMENT = (AppointmentStatus.OFFEN, AppointmentStatus.VORGESCHLAGEN)
NEW_CUSTOMER_DAYS = 30
REGULAR_MIN_CONTACTS = 2


@dataclass
class _Stats:
    appointments: int = 0
    callbacks: int = 0
    conversations: int = 0
    open_items: int = 0
    times: list[datetime] = field(default_factory=list)
    next_appointment: datetime | None = None


def parse_number(text: str) -> int | None:
    """Kunden-ID zu einer Eingabe wie ``K-10001``, ``k10001`` oder ``10001``; sonst ``None``."""
    m = re.fullmatch(r"\s*[kK]?-?\s*(\d{5,})\s*", text)
    if not m:
        return None
    value = int(m.group(1)) - NUMBER_OFFSET
    return value if value > 0 else None


def find_by_phone(db: Session, phone: str) -> Customer | None:
    """Kunde zu einer normalisierten Telefonnummer, sonst ``None``."""
    return db.scalar(select(Customer).where(Customer.phone == phone))


def _collect(db: Session, now: datetime) -> dict[str, _Stats]:
    stats: dict[str, _Stats] = {}

    def get(phone: str) -> _Stats:
        return stats.setdefault(phone, _Stats())

    a = AppointmentRequest
    open_appts = func.sum(case((a.status.in_(OPEN_APPOINTMENT), 1), else_=0))
    for phone, n, first, last, n_open in db.execute(
        select(a.customer_phone, func.count(), func.min(a.created_at), func.max(a.created_at), open_appts).group_by(
            a.customer_phone
        )
    ):
        s = get(phone)
        s.appointments, s.open_items = n, s.open_items + int(n_open or 0)
        s.times += [first, last]
    for phone, start in db.execute(
        select(a.customer_phone, func.min(a.requested_start))
        .where(a.status == AppointmentStatus.BESTAETIGT, a.requested_start >= now)
        .group_by(a.customer_phone)
    ):
        get(phone).next_appointment = start

    c = CallbackRequest
    open_cbs = func.sum(case((c.status != CallbackStatus.ERLEDIGT, 1), else_=0))
    for phone, n, first, last, n_open in db.execute(
        select(c.phone, func.count(), func.min(c.created_at), func.max(c.created_at), open_cbs).group_by(c.phone)
    ):
        s = get(phone)
        s.callbacks, s.open_items = n, s.open_items + int(n_open or 0)
        s.times += [first, last]

    v = Conversation
    for phone, n, first, last in db.execute(
        select(v.caller_phone, func.count(), func.min(v.started_at), func.max(v.started_at))
        .where(v.caller_phone.is_not(None))
        .group_by(v.caller_phone)
    ):
        s = get(phone)
        s.conversations = n
        s.times += [first, last]
    return stats


def _summary(customer: Customer, s: _Stats) -> CustomerSummary:
    return CustomerSummary(
        number=customer.number,
        phone=customer.phone,
        name=customer.name or "Unbekannter Anrufer",
        email=customer.email,
        first_contact=min(s.times) if s.times else customer.created_at,
        last_contact=max(s.times) if s.times else customer.created_at,
        appointments=s.appointments,
        callbacks=s.callbacks,
        conversations=s.conversations,
        open_items=s.open_items,
        next_appointment=s.next_appointment,
    )


def overview(
    db: Session,
    q: str | None = None,
    filter_: CustomerFilter = "alle",
    sort: CustomerSort = "letzter_kontakt",
    now: datetime | None = None,
) -> CustomerOverview:
    """Alle Kunden mit Kennzahlen; ``q`` sucht in Nummer, Name, Telefon und E-Mail."""
    now = now or now_local()
    stats = _collect(db, now)
    rows = [_summary(c, stats.get(c.phone, _Stats())) for c in db.scalars(select(Customer))]

    new_since = now - timedelta(days=NEW_CUSTOMER_DAYS)

    def contacts(r: CustomerSummary) -> int:
        return r.appointments + r.callbacks + r.conversations

    totals = {
        "total": len(rows),
        "with_open": sum(1 for r in rows if r.open_items),
        "regulars": sum(1 for r in rows if contacts(r) >= REGULAR_MIN_CONTACTS),
        "new_customers": sum(1 for r in rows if r.first_contact >= new_since),
    }

    if q and q.strip():
        needle = q.strip().lower()
        digits = re.sub(r"\D", "", needle).lstrip("0")
        number_id = parse_number(needle)
        rows = [
            r
            for r in rows
            if needle in r.name.lower()
            or needle in (r.email or "")
            or needle in r.number.lower()
            or (number_id is not None and r.number == f"K-{NUMBER_OFFSET + number_id}")
            or (len(digits) >= 3 and digits in r.phone)
        ]
    if filter_ == "offen":
        rows = [r for r in rows if r.open_items]
    elif filter_ == "stamm":
        rows = [r for r in rows if contacts(r) >= REGULAR_MIN_CONTACTS]
    elif filter_ == "neu":
        rows = [r for r in rows if r.first_contact >= new_since]

    if sort == "name":
        rows.sort(key=lambda r: r.name.lower())
    elif sort == "nummer":
        rows.sort(key=lambda r: int(r.number[2:]))
    elif sort == "kontakte":
        rows.sort(key=lambda r: (contacts(r), r.last_contact), reverse=True)
    else:
        rows.sort(key=lambda r: r.last_contact, reverse=True)

    return CustomerOverview(**totals, customers=rows)
