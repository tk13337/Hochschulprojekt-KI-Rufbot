"""Nachrichtenvorlagen für Kundenbenachrichtigungen (reiner Text, deutsch)."""

from dataclasses import dataclass
from urllib.parse import quote

from app.core.config import get_settings
from app.models import AppointmentRequest, CompanySettings
from app.models.enums import NotificationEvent
from app.services.calendar_service import format_slot


@dataclass(frozen=True)
class Message:
    """Betreff und Text einer E-Mail."""

    subject: str
    body: str


def _company_name(company: CompanySettings) -> str:
    return company.name.split(" (")[0]


def status_link(appt: AppointmentRequest) -> str | None:
    """Direktlink zur Termin-Statusseite mit vorausgefüllter Vorgangsnummer.

    Enthält nur die Vorgangsnummer – zum Ansehen oder Absagen ist zusätzlich die Telefonnummer nötig.
    """
    base = get_settings().site_url
    if not base or not appt.reference_code:
        return None
    return f"{base}/termin?vorgang={quote(appt.reference_code)}"


def build_message(event: NotificationEvent, appt: AppointmentRequest, company: CompanySettings) -> Message:
    """Baut die Kunden-E-Mail zum Ereignis (Bestätigung, Absage, Vorschlag, Erinnerung …) mit Statuslink."""
    name = _company_name(company)
    slot = (
        format_slot(appt.requested_start, appt.requested_end) if appt.requested_start and appt.requested_end else None
    )
    ref = appt.reference_code or f"#{appt.id}"
    greeting = f"Guten Tag {appt.customer_name},"
    link = status_link(appt)
    manage = (
        f"\n\nStatus ansehen, Termin absagen oder einen anderen Termin wünschen:\n{link}\n"
        "(Zur Sicherheit fragen wir dort Ihre Telefonnummer ab.)"
        if link
        else ""
    )
    footer = (
        f"\n\nBei Fragen erreichen Sie uns telefonisch unter {company.phone} "
        f"oder rund um die Uhr über unseren KI-Assistenten.\n\n"
        f"Mit freundlichen Grüßen\nIhr Team von {name}\n{company.address}\n\n"
        "Hinweis: Dies ist eine Nachricht aus einem Hochschulprojekt mit einem fiktiven Unternehmen."
    )

    if event == NotificationEvent.TERMIN_BESTAETIGT:
        return Message(
            subject=f"Terminbestätigung {ref}: {appt.service_type}",
            body=(
                f"{greeting}\n\nwir bestätigen Ihren Termin:\n\n"
                f"  Leistung:       {appt.service_type}\n"
                f"  Termin:         {slot or 'nach Absprache'}\n"
                f"  Vorgangsnummer: {ref}\n\n"
                "Bitte bringen Sie, falls vorhanden, Ihr Serviceheft mit. "
                "Sollten Sie den Termin nicht wahrnehmen können, sagen Sie bitte rechtzeitig ab." + manage + footer
            ),
        )
    if event == NotificationEvent.TERMIN_ABGELEHNT:
        return Message(
            subject=f"Ihre Terminanfrage {ref}",
            body=(
                f"{greeting}\n\nleider können wir Ihre Terminanfrage für „{appt.service_type}“"
                f"{f' am {slot}' if slot else ''} nicht bestätigen.\n\n"
                "Gern finden wir gemeinsam einen anderen Termin – rufen Sie uns einfach an." + footer
            ),
        )
    if event == NotificationEvent.TERMIN_ERINNERUNG:
        return Message(
            subject=f"Erinnerung an Ihren Termin morgen {ref}: {appt.service_type}",
            body=(
                f"{greeting}\n\nwir möchten Sie an Ihren Termin morgen erinnern:\n\n"
                f"  Leistung:       {appt.service_type}\n"
                f"  Termin:         {slot or 'nach Absprache'}\n"
                f"  Vorgangsnummer: {ref}\n\n"
                "Bitte bringen Sie, falls vorhanden, Ihr Serviceheft und den Fahrzeugschein mit. "
                "Wir freuen uns auf Ihren Besuch." + manage + footer
            ),
        )
    if event == NotificationEvent.TERMIN_STORNIERT:
        return Message(
            subject=f"Absage bestätigt {ref}: {appt.service_type}",
            body=(
                f"{greeting}\n\nwir haben Ihre Absage erhalten. Der Termin für „{appt.service_type}“"
                f"{f' am {slot}' if slot else ''} ist storniert, das Zeitfenster wurde freigegeben.\n\n"
                "Wenn Sie einen neuen Termin möchten, rufen Sie uns gern an." + footer
            ),
        )
    return Message(
        subject=f"Neuer Terminvorschlag {ref}: {appt.service_type}",
        body=(
            f"{greeting}\n\nfür Ihre Terminanfrage „{appt.service_type}“ schlagen wir Ihnen folgenden Termin vor:\n\n"
            f"  Termin:         {slot or 'nach Absprache'}\n"
            f"  Vorgangsnummer: {ref}\n\n"
            "Der Termin ist noch nicht verbindlich. Wir melden uns, sobald er bestätigt ist." + manage + footer
        ),
    )
