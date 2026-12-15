"""Werkzeuge (Function Calls), die der Sprachagent während eines Gesprächs aufruft.

Die Tools sind **anbieterunabhängig**: Ihre Definition (Name, Beschreibung,
JSON-Schema) steht in ``TOOL_DEFINITIONS`` und wird von jedem Adapter
(OpenAI Realtime, ElevenLabs, …) in dessen Format übernommen. Die Ausführung
erfolgt immer hier im Backend.

Alle Tools geben ein Dictionary zurück. Fachliche Fehler (z. B. unvollständige
Telefonnummer, Zeitfenster belegt) werden **nicht** als HTTP-Fehler gemeldet,
sondern als ``{"success": False, "error": ..., "message": ...}``, damit der
Agent sie dem Anrufer erklären und nachfragen kann.
"""

from collections.abc import Callable
from contextlib import suppress
from datetime import date, datetime, timedelta
from typing import Any

from email_validator import EmailNotValidError, validate_email
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, ConversationToolCall
from app.models.enums import AppointmentStatus, ConversationCategory, ConversationStatus, Marker, NotificationEvent
from app.schemas.appointment import AppointmentCreate
from app.schemas.callback import CallbackCreate
from app.services import (
    activity_service,
    appointment_service,
    calendar_service,
    callback_service,
    conversation_service,
    knowledge_service,
    notification_service,
    service_durations,
)
from app.services import urgency as urgency_rules
from app.services.company_service import get_company
from app.services.phone import InvalidPhoneNumberError, normalize_phone

ToolResult = dict[str, Any]

MAX_AVAILABILITY_DAYS = 14

# --------------------------------------------------------------------------- #
# Definitionen (JSON-Schema)                                                  #
# --------------------------------------------------------------------------- #

TOOL_DEFINITIONS: list[dict[str, Any]] = [
    {
        "name": "search_knowledge",
        "description": (
            "Durchsucht die Wissensbasis des Unternehmens (Öffnungszeiten, Leistungen, Preise, FAQ, Kontakt). "
            "Vor JEDER Antwort auf eine Sachfrage aufrufen. Nur Informationen aus dem Ergebnis verwenden."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Die Frage des Anrufers in eigenen Worten, z. B. 'Preis Ölwechsel'.",
                }
            },
            "required": ["query"],
        },
    },
    {
        "name": "check_availability",
        "description": (
            "Liefert freie Werkstatt-Termine. Aufrufen, bevor dem Anrufer konkrete Zeiten genannt werden. "
            "Die Länge der Zeitfenster richtet sich nach der Leistung (duration_minutes im Ergebnis)."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "service_type": {
                    "type": "string",
                    "description": (
                        "Gewünschte Leistung(en) wie bei create_appointment_request, z. B. 'Inspektion' oder "
                        "'Ölwechsel und Reifenwechsel'. Immer angeben, sobald bekannt."
                    ),
                },
                "date_from": {"type": "string", "description": "Erster Tag im Format YYYY-MM-DD. Leer = heute."},
                # Wertebereiche stehen in der Beschreibung und werden im Backend erzwungen
                # (ElevenLabs übernimmt "minimum"/"maximum" nicht).
                "days": {"type": "integer", "description": "Anzahl Tage ab date_from (1–14)."},
                "max_results": {"type": "integer", "description": "Maximale Anzahl Vorschläge (1–10, Standard 5)."},
            },
            "required": [],
        },
    },
    {
        "name": "create_appointment_request",
        "description": (
            "Speichert einen Terminwunsch. Erst aufrufen, wenn Name, Telefonnummer und gewünschte Leistung bekannt "
            "sind. Wenn der Anrufer ein konkretes freies Zeitfenster gewählt hat, requested_start angeben. "
            "Routineleistungen (z. B. Reifenwechsel, Ölwechsel) bucht das System bei freiem Zeitfenster direkt "
            "verbindlich, wenn die Werkstatt das freigegeben hat; dann ist confirmed true. Sonst ist es eine "
            "ANFRAGE, die ein Mitarbeiter bestätigt. Sag dem Anrufer genau das, was im Feld message steht."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "customer_name": {"type": "string", "description": "Vor- und Nachname des Anrufers."},
                "customer_phone": {"type": "string", "description": "Telefonnummer mit Vorwahl."},
                "customer_email": {
                    "type": "string",
                    "description": (
                        "Optional: E-Mail-Adresse für die Terminbestätigung, nur wenn der Anrufer das möchte. "
                        "Vorher buchstabiert zurücklesen und bestätigen lassen."
                    ),
                },
                "service_type": {
                    "type": "string",
                    "description": "Nur die Leistung, z. B. 'Inspektion', 'Reifenwechsel'. Mehrere Leistungen alle "
                    "nennen.",
                },
                "preferred_period": {
                    "type": "string",
                    "description": "Wunschzeitraum in Worten, z. B. 'nächste Woche vormittags'.",
                },
                "requested_start": {
                    "type": "string",
                    "description": "Gewählter Beginn im Format YYYY-MM-DDTHH:MM (aus check_availability).",
                },
                "notes": {
                    "type": "string",
                    "description": "Weitere Angaben, z. B. Fahrzeugmodell, Reifengröße oder ein geschildertes Problem.",
                },
                "urgency": {
                    "type": "string",
                    "enum": ["dringend", "unfall_versicherung"],
                    "description": (
                        "Nur angeben, wenn es eilt: 'unfall_versicherung' bei Unfall oder Versicherungsschaden, "
                        "'dringend' bei Panne, Auto springt nicht an, Bremsen oder rote Warnleuchte."
                    ),
                },
            },
            "required": ["customer_name", "customer_phone", "service_type"],
        },
    },
    {
        "name": "reschedule_appointment_request",
        "description": (
            "Ändert das Zeitfenster eines in DIESEM Gespräch angelegten Termins (Anfrage oder direkt gebuchter "
            "Routinetermin)."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "appointment_id": {
                    "type": "integer",
                    "description": "ID aus dem Ergebnis von create_appointment_request in diesem Gespräch.",
                },
                "new_start": {"type": "string", "description": "Neuer Beginn im Format YYYY-MM-DDTHH:MM."},
            },
            "required": ["appointment_id", "new_start"],
        },
    },
    {
        "name": "create_callback_request",
        "description": "Speichert einen Rückrufwunsch. Erst aufrufen, wenn Name, Telefonnummer und Grund bekannt sind.",
        "parameters": {
            "type": "object",
            "properties": {
                "name": {"type": "string", "description": "Vor- und Nachname des Anrufers."},
                "phone": {"type": "string", "description": "Telefonnummer mit Vorwahl."},
                "reason": {"type": "string", "description": "Worum geht es?"},
                "preferred_time": {"type": "string", "description": "Wann der Rückruf passt, falls genannt."},
                "urgency": {
                    "type": "string",
                    "enum": ["dringend", "unfall_versicherung"],
                    "description": (
                        "Nur angeben, wenn es eilt: 'unfall_versicherung' bei Unfall oder Versicherungsschaden, "
                        "'dringend' bei Panne, Auto springt nicht an, Bremsen oder rote Warnleuchte."
                    ),
                },
            },
            "required": ["name", "phone", "reason"],
        },
    },
    {
        "name": "save_conversation_summary",
        "description": "Am Ende JEDES Gesprächs genau einmal aufrufen, bevor du dich verabschiedest.",
        "parameters": {
            "type": "object",
            "properties": {
                "category": {
                    "type": "string",
                    "enum": [c.value for c in ConversationCategory],
                    "description": "Hauptanliegen des Gesprächs.",
                },
                "concern": {"type": "string", "description": "Anliegen in einem Satz."},
                "summary": {"type": "string", "description": "Sachliche Zusammenfassung in 2–4 Sätzen."},
                "next_steps": {"type": "string", "description": "Was müssen Mitarbeiter tun? Leer, wenn nichts."},
                "caller_name": {"type": "string", "description": "Name des Anrufers, falls bekannt."},
                "caller_phone": {"type": "string", "description": "Telefonnummer des Anrufers, falls bekannt."},
                "resolved": {
                    "type": "boolean",
                    "description": "true, wenn das Anliegen vollständig erledigt ist (z. B. Frage beantwortet).",
                },
                "urgency": {
                    "type": "string",
                    "enum": ["dringend", "unfall_versicherung"],
                    "description": (
                        "Nur angeben, wenn es eilt: 'unfall_versicherung' bei Unfall oder Versicherungsschaden, "
                        "'dringend' bei Panne, Auto springt nicht an, Bremsen oder rote Warnleuchte."
                    ),
                },
            },
            "required": ["category", "concern", "summary"],
        },
    },
]


# --------------------------------------------------------------------------- #
# Implementierungen                                                           #
# --------------------------------------------------------------------------- #


def _fail(error: str, message: str, **extra: Any) -> ToolResult:
    return {"success": False, "error": error, "message": message, **extra}


def _parse_datetime(value: str) -> datetime:
    return datetime.fromisoformat(value.strip()).replace(tzinfo=None, second=0, microsecond=0)


def _slot_dicts(slots: list[tuple[datetime, datetime]]) -> list[dict[str, str]]:
    return [{"start": s.strftime("%Y-%m-%dT%H:%M"), "label": calendar_service.format_slot(s, e)} for s, e in slots]


def search_knowledge(db: Session, conversation_id: int, query: str) -> ToolResult:
    """Tool: beantwortet Kundenfragen aus der Wissensbasis (bis zu 3 Treffer)."""
    hits = knowledge_service.search(db, query, limit=3)
    if not hits:
        return {
            "found": False,
            "results": [],
            "instruction": (
                "Dazu liegt keine Information vor. Sage das dem Anrufer ehrlich und biete einen Rückruf an. "
                "Erfinde keine Antwort."
            ),
        }
    return {
        "found": True,
        "results": [{"title": e.title, "content": e.content} for e, _ in hits],
        "instruction": "Beantworte die Frage ausschließlich mit diesen Informationen.",
    }


def check_availability(
    db: Session,
    conversation_id: int,
    date_from: str | None = None,
    days: int = 7,
    max_results: int = 5,
    service_type: str | None = None,
) -> ToolResult:
    """Tool: nennt freie Zeitfenster ab einem Datum, so lang wie die genannte Leistung dauert (US-44)."""
    try:
        start_day = date.fromisoformat(date_from) if date_from else now_local().date()
    except ValueError:
        return _fail("invalid_date", "Das Datum konnte nicht gelesen werden. Bitte im Format JJJJ-MM-TT.")
    days = max(1, min(int(days or 7), MAX_AVAILABILITY_DAYS))
    max_results = max(1, min(int(max_results or 5), 10))
    company = get_company(db)
    minutes = service_durations.minutes_for(service_type, company.appointment_slot_minutes)
    slots = calendar_service.free_slots(db, company, start_day, days=days, duration_minutes=minutes, limit=max_results)
    if not slots:
        return {
            "success": True,
            "slots": [],
            "duration_minutes": minutes,
            "message": "Im gewählten Zeitraum ist kein Termin frei.",
        }
    return {"success": True, "slots": _slot_dicts(slots), "duration_minutes": minutes}


def create_appointment_request(
    db: Session,
    conversation_id: int,
    customer_name: str,
    customer_phone: str,
    service_type: str,
    preferred_period: str | None = None,
    requested_start: str | None = None,
    notes: str | None = None,
    customer_email: str | None = None,
    urgency: str | None = None,
) -> ToolResult:
    """Tool: nimmt eine Terminanfrage auf und reserviert das Zeitfenster; bei Belegung Alternativen."""
    try:
        phone = normalize_phone(customer_phone)
    except InvalidPhoneNumberError as exc:
        return _fail("invalid_phone", f"{exc} Bitte die Nummer noch einmal erfragen.")
    if len((customer_name or "").strip()) < 2:
        return _fail("missing_name", "Der Name fehlt. Bitte nach dem Namen fragen.")
    email: str | None = None
    if customer_email:
        try:
            email = validate_email(
                customer_email.strip(), check_deliverability=False, test_environment=True
            ).normalized.lower()
        except EmailNotValidError:
            return _fail(
                "invalid_email",
                "Die E-Mail-Adresse ist ungültig. Bitte noch einmal erfragen und buchstabieren lassen – "
                "oder ohne E-Mail fortfahren.",
            )

    start: datetime | None = None
    if requested_start:
        try:
            start = _parse_datetime(requested_start)
        except ValueError:
            return _fail("invalid_date", "Der Terminbeginn konnte nicht gelesen werden.")
        company = get_company(db)
        end = start + timedelta(minutes=service_durations.minutes_for(service_type, company.appointment_slot_minutes))
        if not calendar_service.is_within_opening_hours(company, start, end):
            return _fail("outside_opening_hours", "Dieser Zeitpunkt liegt außerhalb der Öffnungszeiten.")

    data = AppointmentCreate(
        customer_name=customer_name,
        customer_phone=phone,
        customer_email=email,
        service_type=service_type,
        preferred_period=preferred_period,
        notes=notes,
        requested_start=start,
        conversation_id=conversation_id,
    )
    try:
        appt = appointment_service.create_appointment(db, data)
        activity_service.log(db, "appointment", appt.id, "Terminanfrage im Gespräch aufgenommen", activity_service.BOT)
        _apply_marker(db, conversation_id, "appointment", appt, urgency_rules.decide(urgency, [service_type, notes]))
    except DomainError as exc:
        db.rollback()
        alternatives = _alternatives_near(db, start, service_type)
        return _fail("slot_unavailable", exc.message, alternatives=alternatives)

    confirmed = appointment_service.auto_confirm_routine(db, appt)
    if confirmed:
        activity_service.log(
            db,
            "appointment",
            appt.id,
            "Routineleistung bei freiem Zeitfenster direkt verbindlich gebucht",
            activity_service.BOT,
        )
        _send_confirmation(db, appt)

    _mark_category(db, conversation_id, ConversationCategory.TERMINWUNSCH, customer_name, phone)
    if confirmed:
        return {
            "success": True,
            "appointment_id": appt.id,
            "reference_code": appt.reference_code,
            "status": appt.status.value,
            "confirmed": True,
            "slot": calendar_service.format_slot(appt.requested_start, appt.requested_end),
            "email_notification": bool(email),
            "message": (
                "Der Termin ist VERBINDLICH gebucht – ein Mitarbeiter muss nichts mehr bestätigen. "
                f"Nenne dem Anrufer Tag und Uhrzeit und die Vorgangsnummer {appt.reference_code} langsam Ziffer "
                "für Ziffer. "
                + (
                    "Er erhält zusätzlich eine Bestätigung per E-Mail."
                    if email
                    else "Absagen oder ändern kann er den Termin auf unserer Webseite unter 'Terminstatus'."
                )
            ),
        }
    return {
        "success": True,
        "appointment_id": appt.id,
        "reference_code": appt.reference_code,
        "status": appt.status.value,
        "confirmed": False,
        "slot": calendar_service.format_slot(appt.requested_start, appt.requested_end)
        if appt.requested_start
        else None,
        "email_notification": bool(email),
        "message": (
            "Die Terminanfrage ist gespeichert. Sie ist noch NICHT verbindlich – ein Mitarbeiter bestätigt sie. "
            f"Nenne dem Anrufer die Vorgangsnummer {appt.reference_code} langsam Ziffer für Ziffer. "
            + (
                "Er erhält eine E-Mail, sobald der Termin bestätigt ist."
                if email
                else "Den Stand kann er auf unserer Webseite unter 'Terminstatus' mit Vorgangsnummer und "
                "Telefonnummer prüfen; ein Mitarbeiter meldet sich telefonisch."
            )
        ),
    }


def reschedule_appointment_request(
    db: Session, conversation_id: int, appointment_id: int, new_start: str
) -> ToolResult:
    """Tool: verlegt eine im selben Gespräch angelegte Terminanfrage."""
    appt = db.get(AppointmentRequest, int(appointment_id))
    if appt is None or appt.conversation_id != conversation_id:
        return _fail("not_found", "Diese Terminanfrage gehört nicht zu diesem Gespräch.")
    try:
        start = _parse_datetime(new_start)
    except ValueError:
        return _fail("invalid_date", "Der neue Terminbeginn konnte nicht gelesen werden.")
    company = get_company(db)
    end = start + timedelta(minutes=service_durations.minutes_for(appt.service_type, company.appointment_slot_minutes))
    if not calendar_service.is_within_opening_hours(company, start, end):
        return _fail("outside_opening_hours", "Dieser Zeitpunkt liegt außerhalb der Öffnungszeiten.")
    was_booked = appt.status == AppointmentStatus.BESTAETIGT
    try:
        if was_booked:
            appt = appointment_service.rebook_routine(db, appt, start, end)
        else:
            appt = appointment_service.propose_slot(db, appt.id, start, end)
    except DomainError as exc:
        db.rollback()
        return _fail("slot_unavailable", exc.message, alternatives=_alternatives_near(db, start, appt.service_type))
    slot = calendar_service.format_slot(appt.requested_start, appt.requested_end)
    confirmed = appt.status == AppointmentStatus.BESTAETIGT
    if was_booked:
        activity_service.log(db, "appointment", appt.id, f"Im Gespräch verlegt auf {slot}", activity_service.BOT)
        if confirmed:
            _send_confirmation(db, appt)
    return {
        "success": True,
        "appointment_id": appt.id,
        "slot": slot,
        "confirmed": confirmed,
        "message": (
            "Der Termin wurde verlegt und ist weiterhin verbindlich gebucht."
            if confirmed
            else "Das Zeitfenster wurde geändert. Die Anfrage bleibt unverbindlich, ein Mitarbeiter bestätigt sie."
        ),
    }


def create_callback_request(
    db: Session,
    conversation_id: int,
    name: str,
    phone: str,
    reason: str,
    preferred_time: str | None = None,
    urgency: str | None = None,
) -> ToolResult:
    """Tool: nimmt einen Rückrufwunsch auf (Name, Telefonnummer und Grund sind Pflicht)."""
    try:
        normalized = normalize_phone(phone)
    except InvalidPhoneNumberError as exc:
        return _fail("invalid_phone", f"{exc} Bitte die Nummer noch einmal erfragen.")
    if len((name or "").strip()) < 2:
        return _fail("missing_name", "Der Name fehlt. Bitte nach dem Namen fragen.")
    if len((reason or "").strip()) < 2:
        return _fail("missing_reason", "Der Grund für den Rückruf fehlt. Bitte nachfragen.")

    cb = callback_service.create_callback(
        db,
        CallbackCreate(
            name=name, phone=normalized, reason=reason, preferred_time=preferred_time, conversation_id=conversation_id
        ),
    )
    activity_service.log(db, "callback", cb.id, "Rückrufwunsch im Gespräch aufgenommen", activity_service.BOT)
    _apply_marker(db, conversation_id, "callback", cb, urgency_rules.decide(urgency, [reason]))
    _mark_category(db, conversation_id, ConversationCategory.RUECKRUFWUNSCH, name, normalized)
    return {"success": True, "callback_id": cb.id, "message": "Der Rückrufwunsch ist gespeichert."}


def save_conversation_summary(
    db: Session,
    conversation_id: int,
    category: str,
    concern: str,
    summary: str,
    next_steps: str | None = None,
    caller_name: str | None = None,
    caller_phone: str | None = None,
    resolved: bool = False,
    urgency: str | None = None,
) -> ToolResult:
    """Tool: speichert Zusammenfassung, Kategorie und nächste Schritte am Ende des Gesprächs."""
    conv = conversation_service.get_conversation(db, conversation_id)
    try:
        conv.category = ConversationCategory(category)
    except ValueError:
        conv.category = ConversationCategory.SONSTIGES
    conv.concern = concern[:2000]
    conv.summary = summary[:5000]
    conv.next_steps = (next_steps or None) and next_steps[:2000]
    if caller_name:
        conv.caller_name = caller_name[:120]
    if caller_phone:
        with suppress(InvalidPhoneNumberError):  # unvollständige Nummer wird nicht übernommen
            conv.caller_phone = normalize_phone(caller_phone)
    marker = urgency_rules.decide(urgency, [concern, summary])
    if marker is not None and conv.marker is None:  # eine Markierung von Mitarbeitenden bleibt
        conv.marker = marker
    # Fachregel: Solange aus dem Gespräch Terminanfragen oder Rückrufwünsche entstanden sind, muss ein
    # Mitarbeiter tätig werden -> "erledigt" darf der Bot dann nicht setzen (siehe DEF-011). Direkt
    # verbindlich gebuchte Routinetermine brauchen keinen Mitarbeiter mehr.
    open_appointments = [a for a in conv.appointment_requests if a.status != AppointmentStatus.BESTAETIGT]
    has_follow_up = bool(open_appointments or conv.callback_requests)
    conv.status = ConversationStatus.ERLEDIGT if resolved and not has_follow_up else ConversationStatus.OFFEN
    # Die Zusammenfassung ist der letzte Schritt im Gespräch -> Endzeit als Rückfallebene setzen (DEF-010)
    if conv.ended_at is None:
        conv.ended_at = now_local()
    db.commit()
    return {"success": True, "message": "Gespräch dokumentiert. Verabschiede dich jetzt freundlich."}


def _send_confirmation(db: Session, appt: AppointmentRequest) -> None:
    """Schickt die Terminbestätigung per E-Mail (nur wenn der Anrufer eine Adresse angegeben hat)."""
    mail = notification_service.notify(db, appt, NotificationEvent.TERMIN_BESTAETIGT)
    if mail is not None:
        activity_service.log(
            db,
            "appointment",
            appt.id,
            f"Bestätigung per E-Mail an {mail.recipient} ({mail.status})",
            activity_service.BOT,
        )


def _apply_marker(
    db: Session,
    conversation_id: int,
    kind: activity_service.EntityType,
    request: AppointmentRequest | CallbackRequest,
    marker: Marker | None,
) -> None:
    """Markiert eine neu angelegte Anfrage und ihr Gespräch (US-43); vorhandene Markierungen bleiben."""
    if marker is None:
        return
    request.marker = marker
    conv = conversation_service.get_conversation(db, conversation_id)
    if conv.marker is None:
        conv.marker = marker
    db.commit()
    activity_service.log(db, kind, request.id, activity_service.marker_message(marker), activity_service.BOT)


def _mark_category(db: Session, conversation_id: int, category: ConversationCategory, name: str, phone: str) -> None:
    conv = conversation_service.get_conversation(db, conversation_id)
    if conv.category == ConversationCategory.SONSTIGES:
        conv.category = category
    conv.caller_name = conv.caller_name or name
    conv.caller_phone = conv.caller_phone or phone
    db.commit()


def _alternatives_near(db: Session, around: datetime | None, service_type: str | None) -> list[dict[str, str]]:
    start_day = around.date() if around else now_local().date()
    company = get_company(db)
    minutes = service_durations.minutes_for(service_type, company.appointment_slot_minutes)
    slots = calendar_service.free_slots(db, company, start_day, days=7, duration_minutes=minutes, limit=3)
    return _slot_dicts(slots)


TOOL_HANDLERS: dict[str, Callable[..., ToolResult]] = {
    "search_knowledge": search_knowledge,
    "check_availability": check_availability,
    "create_appointment_request": create_appointment_request,
    "reschedule_appointment_request": reschedule_appointment_request,
    "create_callback_request": create_callback_request,
    "save_conversation_summary": save_conversation_summary,
}


def execute_tool(db: Session, conversation_id: int, name: str, arguments: dict[str, Any]) -> ToolResult:
    """Führt ein Tool aus. Unbekannte Tools oder falsche Argumente ergeben ein Fehler-Ergebnis."""
    handler = TOOL_HANDLERS.get(name)
    if handler is None:
        return _fail("unknown_tool", f"Unbekanntes Werkzeug: {name}")
    allowed = set(_definition(name)["parameters"]["properties"])
    clean_args = {k: v for k, v in (arguments or {}).items() if k in allowed and v not in (None, "")}
    try:
        result = handler(db, conversation_id, **clean_args)
    except TypeError:
        result = _fail("invalid_arguments", "Es fehlen Pflichtangaben. Bitte beim Anrufer nachfragen.")
    _record_call(db, conversation_id, name, clean_args, result)
    return result


def _record_call(db: Session, conversation_id: int, name: str, args: dict[str, Any], result: ToolResult) -> None:
    """Schreibt den Aufruf für die Qualitätsprüfung mit (US-33): Werkzeug, Erfolg, Frage bzw. Fehlercode."""
    if name == "search_knowledge":
        ok, detail = bool(result.get("found")), str(args.get("query") or "")
    else:
        ok, detail = result.get("success", True) is not False, result.get("error")
        if result.get("confirmed"):
            detail = "direkt_gebucht"  # Routinetermin ohne Mitarbeiter verbindlich gebucht
    db.add(
        ConversationToolCall(
            conversation_id=conversation_id, tool=name, ok=ok, detail=(detail or None) and detail[:300]
        )
    )
    db.commit()


def _definition(name: str) -> dict[str, Any]:
    return next(d for d in TOOL_DEFINITIONS if d["name"] == name)
