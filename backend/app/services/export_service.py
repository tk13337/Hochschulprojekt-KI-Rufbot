"""CSV-Export für Terminanfragen, Rückrufwünsche und Gespräche.

Format für deutsches Excel: Semikolon als Trennzeichen, UTF-8 mit BOM (Umlaute),
Datum als ``TT.MM.JJJJ HH:MM``. Zellen, die mit ``= + - @`` beginnen, werden mit
einem Apostroph entschärft, damit Excel sie nicht als Formel ausführt (CSV-Injection).
Gesprächsverläufe (Transkripte) werden bewusst nicht exportiert (Datensparsamkeit).
"""

import csv
import io
from collections.abc import Iterable, Sequence
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AppointmentRequest, CallbackRequest, Conversation
from app.models.enums import ConversationChannel
from app.services.labels import APPOINTMENT_STATUS, CALLBACK_STATUS, CATEGORY, CHANNEL, CONVERSATION_STATUS

_FORMULA_START = ("=", "+", "-", "@", "\t", "\r")


def _cell(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, datetime):
        return value.strftime("%d.%m.%Y %H:%M")
    text = str(value)
    return f"'{text}" if text.startswith(_FORMULA_START) else text


def to_csv(header: Sequence[str], rows: Iterable[Sequence[object]]) -> str:
    """CSV für Excel: Semikolon, Windows-Zeilenenden, BOM; Zellen werden gegen Formel-Einschleusung entschärft."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, delimiter=";", lineterminator="\r\n")
    writer.writerow(header)
    for row in rows:
        writer.writerow([_cell(v) for v in row])
    return "﻿" + buffer.getvalue()


def appointments_csv(db: Session) -> str:
    """Alle Terminanfragen als CSV."""
    items = db.scalars(select(AppointmentRequest).order_by(AppointmentRequest.created_at.desc())).all()
    return to_csv(
        [
            "Vorgangsnummer",
            "Eingang",
            "Status",
            "Kunde",
            "Telefon",
            "E-Mail",
            "Leistung",
            "Wunschzeitraum",
            "Termin Beginn",
            "Termin Ende",
            "Hinweise des Kunden",
            "Notiz Mitarbeiter",
        ],
        (
            [
                a.reference_code,
                a.created_at,
                APPOINTMENT_STATUS.get(a.status, a.status),
                a.customer_name,
                a.customer_phone,
                a.customer_email,
                a.service_type,
                a.preferred_period,
                a.requested_start,
                a.requested_end,
                a.notes,
                a.staff_note,
            ]
            for a in items
        ),
    )


def callbacks_csv(db: Session) -> str:
    """Alle Rückrufwünsche als CSV."""
    items = db.scalars(select(CallbackRequest).order_by(CallbackRequest.created_at.desc())).all()
    return to_csv(
        ["Eingang", "Status", "Name", "Telefon", "Anliegen", "Wunschzeit", "Notiz Mitarbeiter"],
        (
            [
                c.created_at,
                CALLBACK_STATUS.get(c.status, c.status),
                c.name,
                c.phone,
                c.reason,
                c.preferred_time,
                c.staff_note,
            ]
            for c in items
        ),
    )


def conversations_csv(db: Session) -> str:
    """Alle Gespräche als CSV (ohne Gesprächsverlauf, aus Datenschutzgründen)."""
    items = db.scalars(select(Conversation).order_by(Conversation.started_at.desc())).all()

    def minutes(c: Conversation) -> str:
        if c.channel == ConversationChannel.MANUELL or not c.ended_at or c.ended_at < c.started_at:
            return ""
        return f"{(c.ended_at - c.started_at).total_seconds() / 60:.1f}".replace(".", ",")

    return to_csv(
        [
            "Beginn",
            "Ende",
            "Dauer (Minuten)",
            "Kanal",
            "Anliegen",
            "Status",
            "Anrufer",
            "Telefon",
            "Zusammenfassung",
            "Nächste Schritte",
        ],
        (
            [
                c.started_at,
                c.ended_at,
                minutes(c),
                CHANNEL.get(c.channel, c.channel),
                CATEGORY.get(c.category, c.category),
                CONVERSATION_STATUS.get(c.status, c.status),
                c.caller_name,
                c.caller_phone,
                c.summary,
                c.next_steps,
            ]
            for c in items
        ),
    )
