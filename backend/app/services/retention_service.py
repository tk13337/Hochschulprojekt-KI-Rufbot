"""Automatische Löschung alter personenbezogener Daten (Datenschutz, Speicherbegrenzung).

Regeln (Frist: ``Settings.retention_days``, Standard 90 Tage):

- Termin­anfragen in einem Endzustand (erledigt, abgelehnt, storniert), die seit der
  Frist nicht mehr geändert wurden – samt Benachrichtigungen und Kalendereintrag.
- Rückrufwünsche mit Status „erledigt“, die seit der Frist nicht mehr geändert wurden.
- Gespräche, die älter als die Frist sind und an denen keine (noch offene)
  Anfrage mehr hängt.

Offene Anfragen bleiben bis zu ihrer Bearbeitung erhalten.
Die Bereinigung läuft beim Laden der Dashboard-Übersicht – eine Serverless-Umgebung
hat keinen dauerhaft laufenden Hintergrundprozess, und die Abfragen sind günstig.
"""

from datetime import datetime, timedelta

from sqlalchemy import exists, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.time import now_local
from app.models.appointment import AppointmentRequest
from app.models.callback import CallbackRequest
from app.models.conversation import Conversation
from app.models.enums import AppointmentStatus, CallbackStatus
from app.services import activity_service

FINAL_APPOINTMENT_STATES = (
    AppointmentStatus.ERLEDIGT,
    AppointmentStatus.ABGELEHNT,
    AppointmentStatus.STORNIERT,
)


def purge_expired(db: Session, now: datetime | None = None, days: int | None = None) -> dict[str, int]:
    """Löscht abgelaufene Daten und gibt die Anzahl je Art zurück."""
    days = get_settings().retention_days if days is None else days
    cutoff = (now or now_local()) - timedelta(days=days)

    appointments = db.scalars(
        select(AppointmentRequest).where(
            AppointmentRequest.status.in_(FINAL_APPOINTMENT_STATES),
            AppointmentRequest.updated_at < cutoff,
        )
    ).all()
    for appt in appointments:
        db.delete(appt)  # Benachrichtigungen + Kalendereintrag per ORM-Cascade

    callbacks = db.scalars(
        select(CallbackRequest).where(
            CallbackRequest.status == CallbackStatus.ERLEDIGT,
            CallbackRequest.updated_at < cutoff,
        )
    ).all()
    for cb in callbacks:
        db.delete(cb)
    db.flush()

    conversations = db.scalars(
        select(Conversation).where(
            Conversation.started_at < cutoff,
            ~exists().where(AppointmentRequest.conversation_id == Conversation.id),
            ~exists().where(CallbackRequest.conversation_id == Conversation.id),
        )
    ).all()
    for conv in conversations:
        db.delete(conv)

    activity_service.remove_older_than(db, cutoff)  # Verlauf unterliegt derselben Löschfrist
    db.commit()
    return {"appointments": len(appointments), "callbacks": len(callbacks), "conversations": len(conversations)}
