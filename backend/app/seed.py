"""Befüllt die Datenbank mit dem fiktiven Testunternehmen „NordWerk Kfz-Service“.

ALLE Unternehmensdaten sind frei erfunden (Testdaten für das Hochschulprojekt).
Es bestehen keine Verbindungen zu realen Unternehmen.

Aufruf (im Ordner ``backend``)::

    python -m app.seed              # legt fehlende Stammdaten an (idempotent)
    python -m app.seed --examples   # zusätzlich Beispiel-Gespräche/-Anfragen
"""

import argparse
import secrets
from datetime import datetime, time, timedelta
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import BACKEND_DIR, get_settings
from app.core.security import hash_password
from app.core.time import now_local
from app.database.session import SessionLocal
from app.models import (
    AppointmentRequest,
    CalendarEvent,
    CallbackRequest,
    CompanySettings,
    Conversation,
    KnowledgeBaseEntry,
    User,
)
from app.models.enums import (
    AppointmentStatus,
    CalendarEventStatus,
    CalendarEventType,
    CallbackStatus,
    ConversationCategory,
    ConversationChannel,
    ConversationStatus,
    KnowledgeCategory,
    UserRole,
)
from app.schemas.common import _normalize_email
from app.seed_knowledge_advice import KNOWLEDGE_ADVICE
from app.seed_knowledge_details import KNOWLEDGE_DETAILS
from app.seed_knowledge_oil import KNOWLEDGE_OIL
from app.seed_knowledge_timing import KNOWLEDGE_TIMING
from app.seed_knowledge_tires import KNOWLEDGE_TIRES

LOCAL_PASSWORD_FILE = BACKEND_DIR / ".local_admin_password.txt"
ONLINE_PASSWORD_FILE = BACKEND_DIR / ".online_admin_password.txt"
EXAMPLE_TAG = "[Beispieldaten]"

OPENING_HOURS = {
    "mon": [["07:30", "17:30"]],
    "tue": [["07:30", "17:30"]],
    "wed": [["07:30", "17:30"]],
    "thu": [["07:30", "17:30"]],
    "fri": [["07:30", "17:30"]],
    "sat": [["08:00", "12:00"]],
    "sun": [],
}

COMPANY = {
    "name": "NordWerk Kfz-Service",
    "industry": "Kfz-Werkstatt",
    "address": "Musterweg 12, 24937 Flensburg",
    "phone": "0461 000000",
    "email": "info@nordwerk-demo.test",
    "website": "https://nordwerk-demo.test",
    "description": (
        "Freie Kfz-Meisterwerkstatt für alle Marken mit 8 Mitarbeitenden. "
        "Schwerpunkte: Inspektion, Reifenservice, Hauptuntersuchung, Klimaservice und Unfallinstandsetzung."
    ),
    "opening_hours": OPENING_HOURS,
    "appointment_slot_minutes": 60,
    "bot_greeting": (
        "Guten Tag, Sie sprechen mit dem KI-Assistenten von NordWerk Kfz-Service. "
        "Ich bin eine künstliche Intelligenz. Wie kann ich Ihnen helfen?"
    ),
    "is_demo_data": False,
    "store_transcripts": False,
}

K = KnowledgeCategory
KNOWLEDGE: list[tuple[KnowledgeCategory, str, str, str]] = [
    (
        K.OEFFNUNGSZEITEN,
        "Öffnungszeiten",
        "Montag bis Freitag 7:30 bis 17:30 Uhr, Samstag 8:00 bis 12:00 Uhr. Sonntags und an Feiertagen geschlossen.",
        "geöffnet, offen, aufmachen, schließen, zu, wann, uhrzeit, samstag, sonntag, feiertag",
    ),
    (
        K.KONTAKT,
        "Adresse und Anfahrt",
        "Musterweg 12, 24937 Flensburg. Kundenparkplätze direkt vor der Werkstatt.",
        "adresse, anfahrt, standort, seid, sitzt, befindet, liegt, parkplatz, parken, finden",
    ),
    (
        K.KONTAKT,
        "Kontakt",
        "Telefon 0461 000000, E-Mail info@nordwerk-demo.test.",
        "telefon, nummer, email, mail, erreichen, kontakt",
    ),
    (
        K.LEISTUNGEN,
        "Inspektion nach Herstellervorgaben",
        "Wir führen Inspektionen für alle Marken nach Herstellervorgaben durch, mit Stempel im Serviceheft. "
        "Die Herstellergarantie bleibt erhalten. Dauer meist 2 bis 4 Stunden.",
        "wartung, service, kundendienst, scheckheft, serviceheft, garantie, durchsicht",
    ),
    (
        K.PREISE,
        "Preis Inspektion",
        "Kleine Inspektion ab 149 Euro, große Inspektion ab 289 Euro, jeweils zuzüglich Material. "
        "Der genaue Preis hängt vom Fahrzeug ab.",
        "kosten, kostet, preis, teuer, inspektion, wartung",
    ),
    (
        K.LEISTUNGEN,
        "Reifenwechsel und Einlagerung",
        "Räderwechsel (Sommer/Winter) ohne Termin nach Verfügbarkeit, mit Termin garantiert. "
        "Einlagerung eines Radsatzes für eine Saison möglich.",
        "reifen, räder, winterreifen, sommerreifen, wechseln, einlagern, einlagerung, umstecken",
    ),
    (
        K.PREISE,
        "Preis Reifenwechsel",
        "Räderwechsel 39 Euro, Einlagerung pro Saison 30 Euro, Reifenmontage inklusive Wuchten 69 Euro für vier Reifen.",
        "kosten, kostet, preis, reifen, räder, wechsel, einlagerung, wuchten",
    ),
    (
        K.LEISTUNGEN,
        "Hauptuntersuchung (HU/TÜV)",
        "Die Hauptuntersuchung mit Abgasuntersuchung wird zweimal pro Woche (dienstags und donnerstags) "
        "durch einen externen Prüfingenieur in unserer Werkstatt abgenommen.",
        "tüv, hu, au, hauptuntersuchung, plakette, abgasuntersuchung, prüfung",
    ),
    (
        K.PREISE,
        "Preis Hauptuntersuchung",
        "Hauptuntersuchung inklusive Abgasuntersuchung 145 Euro. Eventuelle Nacharbeiten werden vorher abgesprochen.",
        "kosten, kostet, preis, tüv, hu, au, hauptuntersuchung",
    ),
    (
        K.LEISTUNGEN,
        "Klimaservice",
        "Klimaanlagen-Service mit Desinfektion und Kältemittel-Befüllung, Dauer etwa eine Stunde.",
        "klima, klimaanlage, kältemittel, desinfektion, kühlt",
    ),
    (
        K.PREISE,
        "Preis Klimaservice",
        "Klimaservice ab 99 Euro inklusive Desinfektion.",
        "kosten, kostet, preis, klima, klimaanlage",
    ),
    (
        K.PREISE,
        "Preis Ölwechsel",
        "Ölwechsel inklusive Ölfilter ab 79 Euro, je nach Motor und Ölmenge.",
        "kosten, kostet, preis, öl, ölwechsel, motoröl, filter",
    ),
    (
        K.FAQ,
        "Ersatzwagen",
        "Ein Ersatzwagen kann nach Verfügbarkeit für 29 Euro pro Tag reserviert werden. Bitte bei der Terminvereinbarung angeben.",
        "leihwagen, ersatzwagen, ersatzfahrzeug, mietwagen, auto leihen",
    ),
    (
        K.FAQ,
        "Zahlungsmöglichkeiten",
        "Bezahlung bar, mit EC-Karte oder Kreditkarte. Firmenkunden auch auf Rechnung.",
        "bezahlen, zahlung, karte, bar, rechnung, ec, kreditkarte",
    ),
    (
        K.FAQ,
        "Elektro- und Hybridfahrzeuge",
        "Wir warten Hybrid- und Elektrofahrzeuge; zwei Mitarbeiter sind für Hochvoltsysteme geschult. "
        "Arbeiten an der Hochvoltbatterie selbst führen wir nicht durch.",
        "elektro, e-auto, hybrid, elektroauto, batterie, hochvolt, akku",
    ),
    (
        K.FAQ,
        "Kostenvoranschlag",
        "Kostenvoranschläge sind kostenlos. Für Unfallschäden erstellen wir auf Wunsch ein Gutachten über einen Partner-Sachverständigen.",
        "kostenvoranschlag, angebot, schätzung, unfall, schaden, gutachten",
    ),
    (
        K.ALLGEMEIN,
        "Über NordWerk",
        "NordWerk Kfz-Service ist eine freie Meisterwerkstatt für alle Marken mit 8 Mitarbeitenden.",
        "werkstatt, firma, unternehmen, marken, meisterbetrieb, wer",
    ),
    (
        K.FAQ,
        "Terminvereinbarung",
        "Termine können telefonisch über den KI-Assistenten angefragt werden. Ein Mitarbeiter bestätigt die Anfrage anschließend.",
        "termin, vereinbaren, buchen, anmelden, bestätigung",
    ),
]


def seed_company(db: Session) -> bool:
    """Legt die Firmendaten an, falls noch keine existieren. Gibt zurück, ob etwas angelegt wurde."""
    if db.get(CompanySettings, 1):
        return False
    db.add(CompanySettings(id=1, **COMPANY))
    return True


def seed_knowledge(db: Session) -> int:
    """Ergänzt fehlende Wissenseinträge (Abgleich über den Titel).

    Vorhandene Einträge werden NIE verändert – Anpassungen der Mitarbeiter im Dashboard bleiben erhalten.
    So lassen sich neue Testdaten auch in eine bestehende Datenbank einspielen.
    """
    existing = set(db.scalars(select(KnowledgeBaseEntry.title)))
    added = 0
    for category, title, content, keywords in (
        KNOWLEDGE + KNOWLEDGE_DETAILS + KNOWLEDGE_TIRES + KNOWLEDGE_OIL + KNOWLEDGE_ADVICE + KNOWLEDGE_TIMING
    ):
        if title not in existing:
            db.add(KnowledgeBaseEntry(category=category, title=title, content=content, keywords=keywords))
            existing.add(title)
            added += 1
    return added


def seed_admin(db: Session) -> str | None:
    """Legt den Erst-Administrator an. Gibt ein neu generiertes Passwort zurück (sonst None)."""
    settings = get_settings()
    email = _normalize_email(settings.admin_email)  # wirft bei ungültiger Adresse – kein Konto ohne E-Mail
    if db.scalars(select(User).where(User.email == email)).first():
        return None
    password = settings.admin_password or secrets.token_urlsafe(12)
    db.add(User(email=email, full_name="Administrator", role=UserRole.ADMIN, hashed_password=hash_password(password)))
    return None if settings.admin_password else password


def seed_calendar(db: Session, now: datetime | None = None) -> int:
    """Belegt einige Zeitfenster der nächsten Tage, damit die Verfügbarkeitsprüfung realistisch ist."""
    if db.scalar(select(func.count(CalendarEvent.id))):
        return 0
    now = now or now_local()
    created = 0
    for offset, hour, title in [
        (1, 8, "Interner Termin: Teambesprechung"),
        (1, 10, "Werkstatt belegt"),
        (2, 13, "Werkstatt belegt"),
        (3, 9, "Werkstatt belegt"),
        (4, 15, "Werkstatt belegt"),
    ]:
        day = (now + timedelta(days=offset)).date()
        if day.weekday() >= 5:
            continue
        start = datetime.combine(day, time(hour, 30))
        db.add(
            CalendarEvent(
                title=f"{title} {EXAMPLE_TAG}",
                start=start,
                end=start + timedelta(hours=1),
                event_type=CalendarEventType.BLOCKER,
                status=CalendarEventStatus.BESTAETIGT,
            )
        )
        created += 1
    return created


def seed_examples(db: Session) -> int:
    """Beispielgespräche – deutlich als Beispieldaten gekennzeichnet."""
    if db.scalar(select(func.count(Conversation.id)).where(Conversation.summary.like(f"{EXAMPLE_TAG}%"))):
        return 0
    now = now_local()
    c1 = Conversation(
        channel=ConversationChannel.TELEFON,
        status=ConversationStatus.ERLEDIGT,
        category=ConversationCategory.ALLGEMEINE_FRAGE,
        caller_name="Erika Beispiel",
        concern="Fragt nach den Öffnungszeiten am Samstag.",
        summary=f"{EXAMPLE_TAG} Anruferin fragte nach den Samstags-Öffnungszeiten (8–12 Uhr). Frage beantwortet.",
        started_at=now - timedelta(hours=3),
        ended_at=now - timedelta(hours=3) + timedelta(minutes=2),
    )
    c2 = Conversation(
        channel=ConversationChannel.WEB,
        status=ConversationStatus.OFFEN,
        category=ConversationCategory.RUECKRUFWUNSCH,
        caller_name="Max Mustermann",
        caller_phone="+491701234567",
        concern="Möchte Rückruf wegen Kostenvoranschlag Unfallschaden.",
        summary=f"{EXAMPLE_TAG} Kunde hat einen Blechschaden hinten links und wünscht einen Rückruf.",
        next_steps="Kunden zurückrufen und Besichtigungstermin anbieten.",
        started_at=now - timedelta(hours=1),
        ended_at=now - timedelta(minutes=55),
    )
    db.add_all([c1, c2])
    db.flush()
    db.add(
        CallbackRequest(
            conversation_id=c2.id,
            name="Max Mustermann",
            phone="+491701234567",
            reason=f"{EXAMPLE_TAG} Kostenvoranschlag für Blechschaden",
            preferred_time="heute ab 15 Uhr",
            status=CallbackStatus.OFFEN,
        )
    )
    db.add(
        AppointmentRequest(
            customer_name="Erika Beispiel",
            customer_phone="+4946112345678",
            service_type="Reifenwechsel",
            preferred_period="nächste Woche vormittags",
            notes=EXAMPLE_TAG,
            status=AppointmentStatus.OFFEN,
        )
    )
    return 2


def run(with_examples: bool = False) -> None:
    """Füllt eine leere Datenbank: Firmendaten, Wissensbasis, Admin-Konto, optional Beispielvorgänge."""
    db = SessionLocal()
    try:
        company = seed_company(db)
        knowledge = seed_knowledge(db)
        new_password = seed_admin(db)
        events = seed_calendar(db)
        examples = seed_examples(db) if with_examples else 0
        db.commit()
    finally:
        db.close()

    print(
        f"Unternehmen angelegt: {company} | Wissenseinträge: {knowledge} | Kalender-Sperren: {events} | "
        f"Beispielgespräche: {examples}"
    )
    if new_password:
        # Lokale und Online-Datenbank bekommen getrennte Dateien, damit nichts überschrieben wird.
        is_local = get_settings().database_url.startswith("sqlite")
        target = LOCAL_PASSWORD_FILE if is_local else ONLINE_PASSWORD_FILE
        if target.exists():
            # Bestehende Zugangsdaten nie überschreiben (DEF-014) – vorher sichern
            backup = target.with_name(f"{target.stem}.{now_local():%Y%m%d-%H%M%S}.bak.txt")
            target.replace(backup)
            print(f"Vorhandene Zugangsdatei gesichert als: {backup.name}")
        target.write_text(f"E-Mail:   {get_settings().admin_email}\nPasswort: {new_password}\n", encoding="utf-8")
        print(f"Admin-Konto angelegt. Zugangsdaten stehen in: {Path(target).name} (nicht im Git).")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Testdaten NordWerk Kfz-Service anlegen")
    parser.add_argument("--examples", action="store_true", help="Beispiel-Gespräche und -Anfragen anlegen")
    run(with_examples=parser.parse_args().examples)
