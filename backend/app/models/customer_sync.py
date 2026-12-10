"""Hält die Kundentabelle automatisch aktuell (ADR-15).

Jede Terminanfrage, jeder Rückrufwunsch und jedes Gespräch mit Telefonnummer gehört zu genau
einem Kunden. Statt das in jedem Service zu wiederholen, prüft ein Session-Ereignis vor jedem
Schreiben, ob es den Kunden schon gibt:

* neue Telefonnummer → neuer Kunde (und damit eine neue Kundennummer),
* bekannter Kunde → Name/E-Mail werden auf die zuletzt genannten aktualisiert,
* letzter Kontakt eines Kunden gelöscht → Kunde wird mitgelöscht (Datensparsamkeit).

So gilt die Regel für Dashboard, Sprach-KI, Testdaten und Löschfrist gleichermaßen.
"""

from sqlalchemy import and_, delete, event, exists, inspect, not_, select
from sqlalchemy.orm import Session

from app.models.appointment import AppointmentRequest
from app.models.callback import CallbackRequest
from app.models.conversation import Conversation
from app.models.customer import Customer

_PENDING_KEY = "customer_sync_deleted_phones"


def _contact_fields(obj: object) -> tuple[str | None, str | None, str | None, tuple[str, ...]] | None:
    """(Telefon, Name, E-Mail, Namen der beobachteten Spalten) eines Kontakts, sonst ``None``."""
    if isinstance(obj, AppointmentRequest):
        cols = ("customer_phone", "customer_name", "customer_email")
        return obj.customer_phone, obj.customer_name, obj.customer_email, cols
    if isinstance(obj, CallbackRequest):
        return obj.phone, obj.name, None, ("phone", "name")
    if isinstance(obj, Conversation):
        return obj.caller_phone, obj.caller_name, None, ("caller_phone", "caller_name")
    return None


def _changed(obj: object, cols: tuple[str, ...]) -> bool:
    state = inspect(obj)
    return any(state.attrs[c].history.has_changes() for c in cols)


def _old_phone(obj: object, col: str) -> str | None:
    """Telefonnummer vor einer Änderung (für das Aufräumen verwaister Kunden)."""
    deleted = inspect(obj).attrs[col].history.deleted
    return deleted[0] if deleted else None


def _collect_contacts(session: Session) -> tuple[dict[str, tuple[str | None, str | None]], set[str]]:
    """Sammelt Kontaktdaten neuer/geänderter Vorgänge und Telefonnummern, die womöglich verwaist sind.

    Ergebnis: (Telefonnummer → (Name, E-Mail), Menge alter bzw. gelöschter Telefonnummern).
    """
    found: dict[str, tuple[str | None, str | None]] = {}
    gone: set[str] = set(session.info.get(_PENDING_KEY, ()))
    for obj in list(session.new) + list(session.dirty):
        fields = _contact_fields(obj)
        if fields is None:
            continue
        phone, name, email, cols = fields
        if obj in session.dirty:
            if not _changed(obj, cols):
                continue  # z. B. nur Statuswechsel: Kundendaten bleiben, wie sie sind
            old = _old_phone(obj, cols[0])
            if old and old != phone:
                gone.add(old)
        if phone:
            prev_name, prev_email = found.get(phone, (None, None))
            found[phone] = (name or prev_name, email or prev_email)
    for obj in session.deleted:
        fields = _contact_fields(obj)
        if fields and fields[0]:
            gone.add(fields[0])
    return found, gone


def _upsert_customers(session: Session, found: dict[str, tuple[str | None, str | None]]) -> None:
    """Legt fehlende Kunden an und übernimmt neue Namen und E-Mail-Adressen in bestehende."""
    with session.no_autoflush:
        known = {c.phone: c for c in session.scalars(select(Customer).where(Customer.phone.in_(found)))}
        known.update({o.phone: o for o in session.new if isinstance(o, Customer)})
        for phone, (name, email) in found.items():
            customer = known.get(phone)
            if customer is None:
                session.add(Customer(phone=phone, name=name, email=email))
                continue
            if name and customer.name != name:
                customer.name = name
            if email and customer.email != email:
                customer.email = email


@event.listens_for(Session, "before_flush")
def _sync_customers(session: Session, _flush_context, _instances) -> None:
    """Hält die Kundentabelle vor jedem Speichern mit den Vorgängen synchron (ADR-15)."""
    found, gone = _collect_contacts(session)
    if gone:
        session.info[_PENDING_KEY] = gone
    if found:
        _upsert_customers(session, found)


@event.listens_for(Session, "after_flush")
def _drop_orphans(session: Session, _flush_context) -> None:
    """Löscht nach dem Speichern Kunden, auf die kein Vorgang mehr verweist."""
    phones = session.info.pop(_PENDING_KEY, None)
    if not phones:
        return
    session.connection().execute(
        delete(Customer).where(
            and_(
                Customer.phone.in_(phones),
                not_(exists().where(AppointmentRequest.customer_phone == Customer.phone)),
                not_(exists().where(CallbackRequest.phone == Customer.phone)),
                not_(exists().where(Conversation.caller_phone == Customer.phone)),
            )
        )
    )
