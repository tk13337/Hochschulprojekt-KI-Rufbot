"""Zieht den Status eines Gesprächs nach seinen Anfragen nach (ADR-17).

Aus einem Gespräch können Terminanfragen und Rückrufwünsche entstehen. Solange davon etwas offen ist,
bleibt das Gespräch „offen“ (siehe DEF-011). Sind alle abgeschlossen, gibt es für das Gespräch selbst
nichts mehr zu tun – dann setzt dieses Session-Ereignis es auf „erledigt“. Wird eine Anfrage wieder
geöffnet (z. B. neues Zeitfenster nach einem Änderungswunsch), geht das Gespräch zurück auf „offen“.

Als Ereignis statt in jedem Service, damit die Regel für Dashboard, Statusseite, Kalender, Tagesplan
und Sprach-KI gleichermaßen gilt. Nur Status, Änderungswunsch, neue und gelöschte Anfragen lösen sie
aus – Notizen oder Markierungen nicht. Laufende Gespräche bleiben unberührt: Den Status am Ende setzt
die Zusammenfassung des Bots.
"""

from sqlalchemy import event, inspect
from sqlalchemy.orm import Session

from app.models.appointment import AppointmentRequest
from app.models.callback import CallbackRequest
from app.models.conversation import Conversation
from app.models.enums import AppointmentStatus, CallbackStatus, ConversationStatus

# Terminanfragen, bei denen niemand mehr tätig werden muss (bestätigt nur ohne offenen Änderungswunsch)
APPOINTMENT_CLOSED = {AppointmentStatus.ERLEDIGT, AppointmentStatus.ABGELEHNT, AppointmentStatus.STORNIERT}
_WATCHED = ("status", "change_request", "conversation_id")

Request = AppointmentRequest | CallbackRequest


def is_closed(request: Request) -> bool:
    """True, wenn für diese Anfrage kein Mitarbeiter mehr etwas tun muss."""
    if isinstance(request, CallbackRequest):
        return request.status == CallbackStatus.ERLEDIGT
    if request.status == AppointmentStatus.BESTAETIGT:
        return request.change_request is None
    return request.status in APPOINTMENT_CLOSED


def _relevant_change(session: Session, obj: object) -> bool:
    if obj in session.new or obj in session.deleted:
        return True
    state = inspect(obj)
    return any(c in state.attrs and state.attrs[c].history.has_changes() for c in _WATCHED)


def _requests_of(session: Session, conv: Conversation) -> list[Request]:
    """Anfragen des Gesprächs mit dem Stand, der gleich gespeichert wird."""
    loaded: list[Request] = [*conv.appointment_requests, *conv.callback_requests]
    pending = [
        o
        for o in session.new
        if isinstance(o, AppointmentRequest | CallbackRequest) and o.conversation_id == conv.id and o not in loaded
    ]
    return [r for r in [*loaded, *pending] if r not in session.deleted and r.conversation_id == conv.id]


@event.listens_for(Session, "before_flush")
def _sync_conversation_status(session: Session, _flush_context, _instances) -> None:
    """Setzt betroffene Gespräche auf „erledigt“ bzw. zurück auf „offen“ (ADR-17)."""
    ids: set[int] = set()
    for obj in [*session.new, *session.dirty, *session.deleted]:
        if isinstance(obj, AppointmentRequest | CallbackRequest) and _relevant_change(session, obj):
            ids.update(i for i in (obj.conversation_id, _old_conversation_id(obj)) if i is not None)
    if not ids:
        return
    with session.no_autoflush:
        for conv_id in ids:
            conv = session.get(Conversation, conv_id)
            if conv is None or conv in session.deleted or conv.status == ConversationStatus.LAUFEND:
                continue
            requests = _requests_of(session, conv)
            if not requests:
                continue  # keine Anfragen mehr -> Status so lassen, wie ein Mitarbeiter ihn gesetzt hat
            done = all(is_closed(r) for r in requests)
            if done and conv.status == ConversationStatus.OFFEN:
                conv.status = ConversationStatus.ERLEDIGT
            elif not done and conv.status == ConversationStatus.ERLEDIGT:
                conv.status = ConversationStatus.OFFEN


def _old_conversation_id(obj: object) -> int | None:
    """Gesprächs-ID vor einer Änderung (falls eine Anfrage einem anderen Gespräch zugeordnet wurde)."""
    deleted = inspect(obj).attrs["conversation_id"].history.deleted
    return deleted[0] if deleted else None
