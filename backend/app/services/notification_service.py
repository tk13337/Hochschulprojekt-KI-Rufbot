"""Kundenbenachrichtigungen bei Terminentscheidungen.

* Benachrichtigt wird nur, wenn ein Mitarbeiter das ausdrücklich auslöst (Häkchen beim Bestätigen).
* Jeder Versuch wird protokolliert (gesendet / simuliert / fehlgeschlagen).
* Ein fehlgeschlagener Versand macht die Statusänderung NICHT rückgängig – der Mitarbeiter sieht den
  Fehler im Protokoll und kann den Kunden anders informieren.
"""

from dataclasses import dataclass
from datetime import datetime, time, timedelta

from sqlalchemy import exists, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.time import now_local
from app.models import AppointmentRequest, Notification
from app.models.enums import AppointmentStatus, NotificationChannel, NotificationEvent, NotificationStatus
from app.notifications.providers import EmailProvider, NotificationSendError, get_email_provider
from app.notifications.templates import build_message
from app.services.company_service import get_company

EVENT_FOR_STATUS = {
    AppointmentStatus.BESTAETIGT: NotificationEvent.TERMIN_BESTAETIGT,
    AppointmentStatus.ABGELEHNT: NotificationEvent.TERMIN_ABGELEHNT,
    AppointmentStatus.VORGESCHLAGEN: NotificationEvent.TERMIN_GEAENDERT,
    AppointmentStatus.STORNIERT: NotificationEvent.TERMIN_STORNIERT,
}


@dataclass(frozen=True)
class NotificationPreview:
    """Vorschau einer Kunden-E-Mail."""

    available: bool
    channel: NotificationChannel | None
    recipient: str | None
    subject: str
    body: str
    mode: str  # brevo | demo
    reason: str | None


def preview(
    db: Session, appt: AppointmentRequest, event: NotificationEvent, provider: EmailProvider | None = None
) -> NotificationPreview:
    """Zeigt, welche E-Mail beim Ereignis verschickt würde, ohne sie zu senden."""
    provider = provider or get_email_provider(get_settings())
    message = build_message(event, appt, get_company(db))
    if not appt.customer_email:
        return NotificationPreview(
            available=False,
            channel=None,
            recipient=None,
            subject=message.subject,
            body=message.body,
            mode=provider.name,
            reason="Keine E-Mail-Adresse hinterlegt – bitte den Kunden telefonisch informieren.",
        )
    return NotificationPreview(
        available=True,
        channel=NotificationChannel.EMAIL,
        recipient=appt.customer_email,
        subject=message.subject,
        body=message.body,
        mode=provider.name,
        reason=None,
    )


def notify(
    db: Session, appt: AppointmentRequest, event: NotificationEvent, provider: EmailProvider | None = None
) -> Notification | None:
    """Sendet (oder simuliert) die Benachrichtigung und protokolliert sie. ``None``, wenn kein Kanal verfügbar ist."""
    provider = provider or get_email_provider(get_settings())
    info = preview(db, appt, event, provider)
    if not info.available or info.recipient is None:
        return None

    record = Notification(
        appointment_request=appt,
        event=event,
        channel=NotificationChannel.EMAIL,
        recipient=info.recipient,
        subject=info.subject,
        body=info.body,
        provider=provider.name,
        status=NotificationStatus.FEHLGESCHLAGEN,
    )
    try:
        result = provider.send(info.recipient, appt.customer_name, info.subject, info.body)
        record.status = NotificationStatus.SIMULIERT if result.simulated else NotificationStatus.GESENDET
        record.provider_message_id = result.message_id
    except NotificationSendError as exc:
        record.error = str(exc)
    db.add(record)
    db.commit()
    return record


def send_reminders(db: Session, now: datetime | None = None, provider: EmailProvider | None = None) -> int:
    """Erinnert Kunden per E-Mail an bestätigte Termine am Folgetag. Gibt die Anzahl der Versuche zurück.

    Läuft einmal täglich (Vercel Cron). Jeder Termin wird höchstens einmal erinnert – auch wenn die
    Aufgabe mehrfach ausgelöst wird; Termine ohne E-Mail-Adresse werden übersprungen.
    """
    provider = provider or get_email_provider(get_settings())
    tomorrow = datetime.combine((now or now_local()).date() + timedelta(days=1), time.min)
    already_reminded = exists().where(
        Notification.appointment_request_id == AppointmentRequest.id,
        Notification.event == NotificationEvent.TERMIN_ERINNERUNG,
    )
    due = db.scalars(
        select(AppointmentRequest).where(
            AppointmentRequest.status == AppointmentStatus.BESTAETIGT,
            AppointmentRequest.requested_start >= tomorrow,
            AppointmentRequest.requested_start < tomorrow + timedelta(days=1),
            AppointmentRequest.customer_email.is_not(None),
            ~already_reminded,
        )
    ).all()
    from app.services import activity_service  # spät importiert: vermeidet Import-Zyklus

    sent = 0
    for appt in due:
        mail = notify(db, appt, NotificationEvent.TERMIN_ERINNERUNG, provider)
        if mail is not None:
            sent += 1
            activity_service.log(
                db,
                "appointment",
                appt.id,
                f"Erinnerungsmail an {mail.recipient}: {mail.status}",
                activity_service.SYSTEM,
            )
    return sent
