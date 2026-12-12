"""Deutsche Bezeichnungen für Status, Anliegen und Kanäle (Export, Verlauf, E-Mails)."""

from app.models.enums import (
    AppointmentStatus,
    CallbackStatus,
    ConversationCategory,
    ConversationChannel,
    ConversationStatus,
    Marker,
)

APPOINTMENT_STATUS = {
    AppointmentStatus.OFFEN: "Offen",
    AppointmentStatus.VORGESCHLAGEN: "Zeitfenster vorgeschlagen",
    AppointmentStatus.BESTAETIGT: "Bestätigt",
    AppointmentStatus.ABGELEHNT: "Abgelehnt",
    AppointmentStatus.ERLEDIGT: "Erledigt",
    AppointmentStatus.STORNIERT: "Vom Kunden abgesagt",
}
CALLBACK_STATUS = {
    CallbackStatus.OFFEN: "Offen",
    CallbackStatus.IN_BEARBEITUNG: "In Bearbeitung",
    CallbackStatus.ERLEDIGT: "Erledigt",
}
CONVERSATION_STATUS = {
    ConversationStatus.LAUFEND: "Laufend",
    ConversationStatus.OFFEN: "Offen",
    ConversationStatus.ERLEDIGT: "Erledigt",
}
CATEGORY = {
    ConversationCategory.ALLGEMEINE_FRAGE: "Allgemeine Frage",
    ConversationCategory.TERMINWUNSCH: "Terminwunsch",
    ConversationCategory.RUECKRUFWUNSCH: "Rückrufwunsch",
    ConversationCategory.SONSTIGES: "Sonstiges",
}
MARKER = {
    Marker.DRINGEND: "Dringend",
    Marker.UNFALL_VERSICHERUNG: "Unfall/Versicherung",
    Marker.WARTET_AUF_TEILE: "Wartet auf Teile",
    Marker.RUECKFRAGE_KUNDE: "Rückfrage beim Kunden",
}
CHANNEL = {
    ConversationChannel.WEB: "Web-Anruf",
    ConversationChannel.TELEFON: "Telefon",
    ConversationChannel.MANUELL: "Manuell erfasst",
}
