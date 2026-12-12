"""Statuswerte und Kategorien der Domäne (Werte werden so in der DB gespeichert)."""

from enum import StrEnum


class UserRole(StrEnum):
    """Rolle eines Benutzerkontos: Admin darf zusätzlich Benutzer und Firmendaten verwalten."""

    ADMIN = "admin"
    STAFF = "staff"


class ConversationChannel(StrEnum):
    """Wie das Gespräch zustande kam."""

    WEB = "web"
    TELEFON = "telefon"
    MANUELL = "manuell"


class ConversationStatus(StrEnum):
    """Bearbeitungsstand eines Gesprächs; „laufend“ nur während des Sprachgesprächs."""

    LAUFEND = "laufend"
    OFFEN = "offen"
    ERLEDIGT = "erledigt"


class Marker(StrEnum):
    """Markierung, die Mitarbeiter an Gespräche, Terminanfragen und Rückrufwünsche hängen (US-37)."""

    DRINGEND = "dringend"
    UNFALL_VERSICHERUNG = "unfall_versicherung"
    WARTET_AUF_TEILE = "wartet_auf_teile"
    RUECKFRAGE_KUNDE = "rueckfrage_kunde"


class ConversationCategory(StrEnum):
    """Hauptanliegen eines Gesprächs."""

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
    STORNIERT = "storniert"  # vom Kunden abgesagt (Statusseite oder telefonisch)


class CallbackStatus(StrEnum):
    """Bearbeitungsstand eines Rückrufwunsches."""

    OFFEN = "offen"
    IN_BEARBEITUNG = "in_bearbeitung"
    ERLEDIGT = "erledigt"


class KnowledgeCategory(StrEnum):
    """Themenbereich eines Wissenseintrags."""

    ALLGEMEIN = "allgemein"
    OEFFNUNGSZEITEN = "oeffnungszeiten"
    LEISTUNGEN = "leistungen"
    LEISTUNGSDETAILS = "leistungsdetails"  # Ablauf, Dauer, Umfang einzelner Leistungen
    PREISE = "preise"
    FAQ = "faq"
    KONTAKT = "kontakt"
    SONSTIGES = "sonstiges"


class CalendarEventStatus(StrEnum):
    """Ob ein Zeitfenster nur reserviert oder fest bestätigt ist."""

    RESERVIERT = "reserviert"  # vorläufig gehalten (Terminanfrage mit Zeitfenster)
    BESTAETIGT = "bestaetigt"


class CalendarEventType(StrEnum):
    """Art eines Kalendereintrags."""

    TERMIN = "termin"
    BLOCKER = "blocker"  # z. B. Betriebsurlaub, interne Termine


class NotificationChannel(StrEnum):
    """Weg, auf dem Kunden benachrichtigt werden."""

    EMAIL = "email"
    SMS = "sms"  # vorbereitet, noch kein Anbieter angebunden


class NotificationEvent(StrEnum):
    """Anlass einer Kundenbenachrichtigung."""

    TERMIN_BESTAETIGT = "termin_bestaetigt"
    TERMIN_ABGELEHNT = "termin_abgelehnt"
    TERMIN_GEAENDERT = "termin_geaendert"
    TERMIN_STORNIERT = "termin_storniert"
    TERMIN_ERINNERUNG = "termin_erinnerung"  # automatisch am Vortag


class NotificationStatus(StrEnum):
    """Ergebnis eines Benachrichtigungsversuchs."""

    GESENDET = "gesendet"  # vom Anbieter angenommen
    SIMULIERT = "simuliert"  # Demo-Modus: kein Anbieter eingerichtet, nichts verschickt
    FEHLGESCHLAGEN = "fehlgeschlagen"
