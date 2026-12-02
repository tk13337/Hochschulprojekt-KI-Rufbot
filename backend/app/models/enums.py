"""Statuswerte und Kategorien der Domäne (Werte werden so in der DB gespeichert)."""

from enum import StrEnum


class UserRole(StrEnum):
    ADMIN = "admin"
    STAFF = "staff"


class ConversationChannel(StrEnum):
    WEB = "web"
    TELEFON = "telefon"
    MANUELL = "manuell"


class ConversationStatus(StrEnum):
    LAUFEND = "laufend"
    OFFEN = "offen"
    ERLEDIGT = "erledigt"


class ConversationCategory(StrEnum):
    ALLGEMEINE_FRAGE = "allgemeine_frage"
    TERMINWUNSCH = "terminwunsch"
    RUECKRUFWUNSCH = "rueckrufwunsch"
    SONSTIGES = "sonstiges"


class AppointmentStatus(StrEnum):
    """Lebenszyklus einer Terminanfrage.

    ``offen`` und ``vorgeschlagen`` sind *Anfragen*; erst ``bestaetigt`` ist eine
    verbindliche Buchung, die ein Mitarbeiter ausgelöst hat.
    """

    OFFEN = "offen"
    VORGESCHLAGEN = "vorgeschlagen"
    BESTAETIGT = "bestaetigt"
    ABGELEHNT = "abgelehnt"
    ERLEDIGT = "erledigt"


class CallbackStatus(StrEnum):
    OFFEN = "offen"
    IN_BEARBEITUNG = "in_bearbeitung"
    ERLEDIGT = "erledigt"


class KnowledgeCategory(StrEnum):
    ALLGEMEIN = "allgemein"
    OEFFNUNGSZEITEN = "oeffnungszeiten"
    LEISTUNGEN = "leistungen"
    PREISE = "preise"
    FAQ = "faq"
    KONTAKT = "kontakt"
    SONSTIGES = "sonstiges"


class CalendarEventStatus(StrEnum):
    RESERVIERT = "reserviert"  # vorläufig gehalten (Terminanfrage mit Zeitfenster)
    BESTAETIGT = "bestaetigt"


class CalendarEventType(StrEnum):
    TERMIN = "termin"
    BLOCKER = "blocker"  # z. B. Betriebsurlaub, interne Termine
