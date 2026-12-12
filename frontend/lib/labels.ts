/** Anzeigetexte, Farben und fachliche Regeln, die im Frontend gebraucht werden. */

import type {
  AppointmentStatus,
  CallbackStatus,
  ConversationCategory,
  ConversationChannel,
  ConversationStatus,
  KnowledgeCategory,
  Marker,
} from "./types";

export type Tone = "neutral" | "info" | "warning" | "success" | "danger" | "accent";

export const CATEGORY_LABELS: Record<ConversationCategory, string> = {
  allgemeine_frage: "Allgemeine Frage",
  terminwunsch: "Terminwunsch",
  rueckrufwunsch: "Rückrufwunsch",
  sonstiges: "Sonstiges",
};

/** Markierungen in fester Reihenfolge (US-37); `tone` färbt das Etikett. */
export const MARKER_LABELS: Record<Marker, { label: string; tone: Tone }> = {
  dringend: { label: "Dringend", tone: "danger" },
  unfall_versicherung: { label: "Unfall/Versicherung", tone: "info" },
  wartet_auf_teile: { label: "Wartet auf Teile", tone: "warning" },
  rueckfrage_kunde: { label: "Rückfrage beim Kunden", tone: "neutral" },
};

export const CHANNEL_LABELS: Record<ConversationChannel, string> = {
  web: "Web-Anruf",
  telefon: "Telefon",
  manuell: "Manuell erfasst",
};

export const CONVERSATION_STATUS: Record<ConversationStatus, { label: string; tone: Tone }> = {
  laufend: { label: "Läuft", tone: "info" },
  offen: { label: "Offen", tone: "warning" },
  erledigt: { label: "Erledigt", tone: "success" },
};

export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: string; tone: Tone }> = {
  offen: { label: "Offen", tone: "warning" },
  vorgeschlagen: { label: "Vorgeschlagen", tone: "info" },
  bestaetigt: { label: "Bestätigt", tone: "success" },
  abgelehnt: { label: "Abgelehnt", tone: "danger" },
  erledigt: { label: "Erledigt", tone: "neutral" },
  storniert: { label: "Vom Kunden abgesagt", tone: "neutral" },
};

export const CALLBACK_STATUS: Record<CallbackStatus, { label: string; tone: Tone }> = {
  offen: { label: "Offen", tone: "warning" },
  in_bearbeitung: { label: "In Bearbeitung", tone: "info" },
  erledigt: { label: "Erledigt", tone: "success" },
};

export const KNOWLEDGE_CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  allgemein: "Allgemein",
  oeffnungszeiten: "Öffnungszeiten",
  leistungen: "Leistungen",
  leistungsdetails: "Leistungsdetails",
  preise: "Preise",
  faq: "Häufige Fragen",
  kontakt: "Kontakt",
  sonstiges: "Sonstiges",
};

/**
 * Erlaubte Statuswechsel einer Terminanfrage – identisch zum Backend
 * (backend/app/services/appointment_service.py, ALLOWED_TRANSITIONS).
 * Das Backend prüft verbindlich; das Frontend zeigt nur passende Buttons.
 */
export const APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  offen: ["vorgeschlagen", "abgelehnt", "storniert"],
  vorgeschlagen: ["bestaetigt", "abgelehnt", "offen", "storniert"],
  bestaetigt: ["erledigt", "abgelehnt", "storniert"],
  abgelehnt: [],
  erledigt: [],
  storniert: [],
};

export const WEEKDAYS: { key: string; label: string }[] = [
  { key: "mon", label: "Montag" },
  { key: "tue", label: "Dienstag" },
  { key: "wed", label: "Mittwoch" },
  { key: "thu", label: "Donnerstag" },
  { key: "fri", label: "Freitag" },
  { key: "sat", label: "Samstag" },
  { key: "sun", label: "Sonntag" },
];
