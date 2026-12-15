"""Terminverwaltung.

Zustandsautomat einer Terminanfrage::

    offen ──► vorgeschlagen ──► bestaetigt ──► erledigt
      │            │   ▲             │
      │            ▼   │             ▼
      └──────► abgelehnt ◄───────────┘
                (vorgeschlagen ──► offen: Zeitfenster freigeben)

* Grundsätzlich setzt ein Mitarbeiter ``bestaetigt`` – der Bot erzeugt ``vorgeschlagen`` (Kunde hat
  ein freies Zeitfenster gewählt). Ausnahme: Routineleistungen, die die Werkstatt in den Einstellungen
  freigegeben hat, bestätigt der Bot direkt (``auto_confirm_routine``, Regeln in ``routine_services``).
* Ein vorgeschlagenes oder bestätigtes Zeitfenster ist im Kalender belegt.
"""

import secrets
from datetime import date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import ConflictError, DomainError, InvalidStatusTransitionError, NotFoundError
from app.core.time import day_bounds, now_local
from app.models import AppointmentRequest, CalendarEvent
from app.models.enums import AppointmentStatus, CalendarEventStatus, CalendarEventType, Marker
from app.schemas.appointment import AppointmentCreate, AppointmentUpdate
from app.services import calendar_service, routine_services, service_durations
from app.services.company_service import get_company

S = AppointmentStatus

ALLOWED_TRANSITIONS: dict[AppointmentStatus, frozenset[AppointmentStatus]] = {
    S.OFFEN: frozenset({S.VORGESCHLAGEN, S.ABGELEHNT, S.STORNIERT}),
    S.VORGESCHLAGEN: frozenset({S.BESTAETIGT, S.ABGELEHNT, S.OFFEN, S.STORNIERT}),
    S.BESTAETIGT: frozenset({S.ERLEDIGT, S.ABGELEHNT, S.STORNIERT}),
    S.ABGELEHNT: frozenset(),
    S.ERLEDIGT: frozenset(),
    S.STORNIERT: frozenset(),
}

STATUS_LABELS = {
    S.OFFEN: "Offen",
    S.VORGESCHLAGEN: "Vorgeschlagen",
    S.BESTAETIGT: "Bestätigt",
    S.ABGELEHNT: "Abgelehnt",
    S.ERLEDIGT: "Erledigt",
    S.STORNIERT: "Vom Kunden abgesagt",
}


def can_transition(current: AppointmentStatus, target: AppointmentStatus) -> bool:
    """Ob der Statuswechsel laut Statusmodell erlaubt ist."""
    return target in ALLOWED_TRANSITIONS[current]


def get_appointment(db: Session, appointment_id: int) -> AppointmentRequest:
    """Lädt eine Terminanfrage. Wirft ``NotFoundError`` (HTTP 404)."""
    appt = db.get(AppointmentRequest, appointment_id)
    if appt is None:
        raise NotFoundError("Terminanfrage nicht gefunden.")
    return appt


def list_appointments(
    db: Session, status: AppointmentStatus | None = None, day: date | None = None, marker: Marker | None = None
) -> list[AppointmentRequest]:
    """Alle Terminanfragen (neueste zuerst), optional nach Status, Termintag und Markierung gefiltert."""
    stmt = select(AppointmentRequest).options(selectinload(AppointmentRequest.calendar_event))
    if marker is not None:
        stmt = stmt.where(AppointmentRequest.marker == marker)
    if status is not None:
        stmt = stmt.where(AppointmentRequest.status == status)
    if day is not None:
        start, end = day_bounds(day)
        stmt = stmt.where(AppointmentRequest.requested_start >= start, AppointmentRequest.requested_start < end)
    return list(db.scalars(stmt.order_by(AppointmentRequest.created_at.desc(), AppointmentRequest.id.desc())))


def create_appointment(db: Session, data: AppointmentCreate) -> AppointmentRequest:
    """Legt eine Terminanfrage an. Mit ``requested_start`` wird direkt ein Zeitfenster reserviert."""
    appt = AppointmentRequest(
        conversation_id=data.conversation_id,
        customer_name=data.customer_name,
        customer_phone=data.customer_phone,
        customer_email=data.customer_email,
        reference_code=new_reference_code(db),
        service_type=data.service_type,
        preferred_period=data.preferred_period,
        notes=data.notes,
        status=S.OFFEN,
    )
    db.add(appt)
    db.flush()
    if data.requested_start is not None:
        _reserve_slot(db, appt, data.requested_start, None)
    db.commit()
    db.refresh(appt)
    return appt


def update_appointment(db: Session, appointment_id: int, data: AppointmentUpdate) -> AppointmentRequest:
    """Übernimmt geänderte Angaben; „Änderungswunsch erledigt“ setzt den Wunsch zurück."""
    appt = get_appointment(db, appointment_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(appt, field, value)
    if appt.change_request is None:
        appt.change_requested_at = None
    if appt.calendar_event is not None:
        appt.calendar_event.title = _event_title(appt)
    db.commit()
    db.refresh(appt)
    return appt


def propose_slot(db: Session, appointment_id: int, start: datetime, end: datetime | None = None) -> AppointmentRequest:
    """Setzt oder ändert das Zeitfenster einer Anfrage (Status -> ``vorgeschlagen``).

    Ein bereits bestätigter Termin kann nur verschoben werden, wenn der Kunde einen Änderungswunsch
    hinterlassen hat. Er wird dann wieder zum Vorschlag und muss erneut bestätigt werden.
    """
    appt = get_appointment(db, appointment_id)
    if not can_reschedule(appt):
        raise InvalidStatusTransitionError(
            f"Ein Zeitfenster kann im Status „{STATUS_LABELS[appt.status]}“ nicht mehr geändert werden."
        )
    _reserve_slot(db, appt, start, end)
    clear_change_request(appt)  # Wunsch ist mit dem neuen Vorschlag beantwortet
    db.commit()
    db.refresh(appt)
    return appt


def auto_confirm_routine(db: Session, appt: AppointmentRequest) -> bool:
    """Bestätigt eine vom Bot angelegte Anfrage direkt, wenn sie eine freigegebene Routineleistung ist.

    Voraussetzung: Das Zeitfenster ist bereits reserviert (Status ``vorgeschlagen``). Gibt zurück, ob
    bestätigt wurde. Ohne Zeitfenster, bei anderen Leistungen oder Hinweisen auf ein Problem bleibt es
    eine Anfrage für die Mitarbeiter.
    """
    if appt.status != S.VORGESCHLAGEN or appt.calendar_event is None:
        return False
    company = get_company(db)
    if not routine_services.is_auto_confirmable(
        appt.service_type, appt.notes, company.auto_confirm_services, company.custom_routine_services
    ):
        return False
    change_status(db, appt.id, S.BESTAETIGT)
    return True


def rebook_routine(db: Session, appt: AppointmentRequest, start: datetime, end: datetime) -> AppointmentRequest:
    """Verlegt einen direkt gebuchten Routinetermin im selben Gespräch und bestätigt ihn erneut.

    Das alte Zeitfenster wird frei. Ist die Leistung inzwischen nicht mehr freigegeben, bleibt der neue
    Termin ein Vorschlag, den ein Mitarbeiter bestätigt.
    """
    if appt.status != S.BESTAETIGT:
        raise InvalidStatusTransitionError("Nur direkt gebuchte Termine können so verlegt werden.")
    _reserve_slot(db, appt, start, end)
    db.commit()
    db.refresh(appt)
    auto_confirm_routine(db, appt)
    db.refresh(appt)
    return appt


def can_reschedule(appt: AppointmentRequest) -> bool:
    """Ob das Zeitfenster noch geändert werden darf (offen, vorgeschlagen oder bestätigt mit Änderungswunsch)."""
    return appt.status in (S.OFFEN, S.VORGESCHLAGEN) or (appt.status == S.BESTAETIGT and bool(appt.change_request))


def clear_change_request(appt: AppointmentRequest) -> None:
    """Setzt einen Änderungswunsch des Kunden zurück (ohne Commit)."""
    appt.change_request = None
    appt.change_requested_at = None


def record_change_request(db: Session, appt: AppointmentRequest, wish: str) -> AppointmentRequest:
    """Kunde wünscht einen anderen Termin: Wunsch vormerken, bisheriger Termin bleibt bis zur Klärung bestehen."""
    appt.change_request = wish
    appt.change_requested_at = now_local()
    db.commit()
    db.refresh(appt)
    return appt


def change_status(
    db: Session, appointment_id: int, target: AppointmentStatus, staff_note: str | None = None
) -> AppointmentRequest:
    """Wechselt den Status nach Statusmodell; gibt bei Absage/Ablehnung das Zeitfenster frei."""
    appt = get_appointment(db, appointment_id)
    if appt.status == target:
        return appt
    if not can_transition(appt.status, target):
        raise InvalidStatusTransitionError(
            f"Statuswechsel von „{STATUS_LABELS[appt.status]}“ nach „{STATUS_LABELS[target]}“ ist nicht erlaubt."
        )

    if target == S.VORGESCHLAGEN and appt.calendar_event is None:
        raise DomainError("Für „Vorgeschlagen“ muss zuerst ein Zeitfenster gewählt werden.")
    if target == S.BESTAETIGT:
        if appt.calendar_event is None:
            raise DomainError("Ohne Zeitfenster kann ein Termin nicht bestätigt werden.")
        appt.calendar_event.status = CalendarEventStatus.BESTAETIGT
    if target in (S.ABGELEHNT, S.OFFEN, S.STORNIERT):
        _release_slot(db, appt, clear_times=target == S.OFFEN)

    appt.status = target
    if target in (S.ABGELEHNT, S.STORNIERT, S.ERLEDIGT):
        clear_change_request(appt)  # Termin ist abgeschlossen, Wunsch damit gegenstandslos
    if staff_note is not None:
        appt.staff_note = staff_note
    db.commit()
    db.refresh(appt)
    return appt


def delete_appointment(db: Session, appointment_id: int) -> None:
    """Löscht die Terminanfrage mit Kalendereintrag, Benachrichtigungen und Verlauf."""
    from app.services import activity_service

    appt = get_appointment(db, appointment_id)
    activity_service.remove_for(db, "appointment", [appt.id])
    db.delete(appt)
    db.commit()


FINISHED_STATUSES = frozenset({S.ERLEDIGT, S.ABGELEHNT, S.STORNIERT})
"""Abgeschlossene Terminanfragen – nur diese lassen sich gesammelt löschen."""


def delete_finished(db: Session, ids: list[int]) -> int:
    """Löscht mehrere abgeschlossene Terminanfragen auf einmal (alles oder nichts).

    Wirft ``NotFoundError``, wenn eine ID fehlt, und ``ConflictError``, wenn eine Anfrage noch nicht
    abgeschlossen ist – dann wird nichts gelöscht.
    """
    from app.services import activity_service

    appts = list(db.scalars(select(AppointmentRequest).where(AppointmentRequest.id.in_(set(ids)))))
    if len(appts) != len(set(ids)):
        raise NotFoundError("Mindestens eine Terminanfrage wurde nicht gefunden.")
    open_ones = [a for a in appts if a.status not in FINISHED_STATUSES]
    if open_ones:
        raise ConflictError(
            f"{len(open_ones)} Terminanfrage(n) sind noch nicht abgeschlossen und werden nicht gelöscht. "
            "Gesammelt löschen lassen sich nur erledigte, abgelehnte oder abgesagte Anfragen."
        )
    activity_service.remove_for(db, "appointment", [a.id for a in appts])
    for appt in appts:
        db.delete(appt)
    db.commit()
    return len(appts)


def new_reference_code(db: Session) -> str:
    """Kurze, am Telefon gut vorlesbare Vorgangsnummer, z. B. ``NW-48213`` (eindeutig)."""
    while True:
        code = f"NW-{secrets.randbelow(80000) + 20000}"  # 20000–99999; 1xxxx ist für Altdaten reserviert
        if not db.scalars(select(AppointmentRequest.id).where(AppointmentRequest.reference_code == code)).first():
            return code


def find_by_reference(db: Session, reference_code: str) -> AppointmentRequest | None:
    """Sucht über die Vorgangsnummer; akzeptiert „NW-12345“, „nw 12345“ und „12345“."""
    code = reference_code.strip().upper().replace(" ", "")
    if not code.startswith("NW-"):
        code = "NW-" + code.removeprefix("NW")
    return db.scalars(select(AppointmentRequest).where(AppointmentRequest.reference_code == code)).first()


# --- intern ---------------------------------------------------------------


def _event_title(appt: AppointmentRequest) -> str:
    return f"{appt.service_type} – {appt.customer_name}"


def _reserve_slot(db: Session, appt: AppointmentRequest, start: datetime, end: datetime | None) -> None:
    company = get_company(db)
    end = end or start + timedelta(
        minutes=service_durations.minutes_for(appt.service_type, company.appointment_slot_minutes)
    )
    if start <= now_local():
        raise DomainError("Das Zeitfenster liegt in der Vergangenheit.")

    existing = appt.calendar_event
    calendar_service.ensure_slot_free(db, start, end, exclude_event_id=existing.id if existing else None)

    if existing is None:
        db.add(
            CalendarEvent(
                title=_event_title(appt),
                start=start,
                end=end,
                event_type=CalendarEventType.TERMIN,
                status=CalendarEventStatus.RESERVIERT,
                appointment_request=appt,
            )
        )
    else:
        existing.start, existing.end = start, end
        existing.status = CalendarEventStatus.RESERVIERT
    appt.requested_start, appt.requested_end = start, end
    appt.status = S.VORGESCHLAGEN


def _release_slot(db: Session, appt: AppointmentRequest, clear_times: bool) -> None:
    # delete-orphan-Cascade entfernt den Kalendereintrag beim Commit
    appt.calendar_event = None
    if clear_times:
        appt.requested_start = appt.requested_end = None
