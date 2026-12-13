/** Datentypen der Backend-API (entsprechen den Pydantic-Schemas in backend/app/schemas). */

export type UserRole = "admin" | "staff";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export type ConversationCategory = "allgemeine_frage" | "terminwunsch" | "rueckrufwunsch" | "sonstiges";

/** Markierung durch Mitarbeiter (US-37), höchstens eine je Vorgang. */
export type Marker = "dringend" | "unfall_versicherung" | "wartet_auf_teile" | "rueckfrage_kunde";
export type ConversationStatus = "laufend" | "offen" | "erledigt";
export type ConversationChannel = "web" | "telefon" | "manuell";
export type AppointmentStatus = "offen" | "vorgeschlagen" | "bestaetigt" | "abgelehnt" | "erledigt" | "storniert";
export type CallbackStatus = "offen" | "in_bearbeitung" | "erledigt";
export type KnowledgeCategory =
  "allgemein" | "oeffnungszeiten" | "leistungen" | "leistungsdetails" | "preise" | "faq" | "kontakt" | "sonstiges";

export interface CalendarEventBrief {
  id: number;
  start: string;
  end: string;
  status: "reserviert" | "bestaetigt";
}

export type NotificationStatus = "gesendet" | "simuliert" | "fehlgeschlagen";
export type NotificationEvent =
  "termin_bestaetigt" | "termin_abgelehnt" | "termin_geaendert" | "termin_storniert" | "termin_erinnerung";

export interface AppointmentNotification {
  id: number;
  event: NotificationEvent;
  channel: "email" | "sms";
  recipient: string;
  subject: string;
  body: string;
  status: NotificationStatus;
  provider: string;
  error: string | null;
  created_at: string;
}

export interface NotificationPreview {
  available: boolean;
  channel: "email" | "sms" | null;
  recipient: string | null;
  subject: string;
  body: string;
  mode: string; // brevo | demo
  reason: string | null;
}

export interface AppointmentStatusInfo {
  reference_code: string;
  service_type: string;
  status: AppointmentStatus;
  status_text: string;
  slot: string | null;
  can_change: boolean;
  change_request: string | null;
}

export interface PublicActionResult {
  message: string;
  appointment: AppointmentStatusInfo;
}

export interface Appointment {
  id: number;
  conversation_id: number | null;
  customer_name: string;
  customer_phone: string;
  /** Kundennummer, z. B. „K-10001“ */
  customer_number: string | null;
  customer_email: string | null;
  reference_code: string | null;
  service_type: string;
  preferred_period: string | null;
  requested_start: string | null;
  requested_end: string | null;
  notes: string | null;
  staff_note: string | null;
  change_request: string | null;
  change_requested_at: string | null;
  status: AppointmentStatus;
  marker: Marker | null;
  calendar_event: CalendarEventBrief | null;
  notifications: AppointmentNotification[];
  created_at: string;
  updated_at: string;
}

export interface Callback {
  id: number;
  conversation_id: number | null;
  name: string;
  phone: string;
  customer_number: string | null;
  reason: string;
  preferred_time: string | null;
  staff_note: string | null;
  status: CallbackStatus;
  marker: Marker | null;
  created_at: string;
  updated_at: string;
}

export interface ConversationListItem {
  id: number;
  channel: ConversationChannel;
  status: ConversationStatus;
  category: ConversationCategory;
  marker: Marker | null;
  caller_name: string | null;
  caller_phone: string | null;
  customer_number: string | null;
  concern: string | null;
  summary: string | null;
  started_at: string;
  ended_at: string | null;
}

export interface Conversation extends ConversationListItem {
  next_steps: string | null;
  transcript: string | null;
  appointment_requests: Appointment[];
  callback_requests: Callback[];
  created_at: string;
  updated_at: string;
  /** Qualitätsprüfung (US-33); nur in der Einzelansicht */
  quality?: ConversationQuality | null;
}

export type QualityResult = "ok" | "hinweis" | "problem" | "nicht_zutreffend" | "unbekannt";
export type QualityCheckKey = "anliegen" | "antwort" | "termin" | "uebernahme" | "wissen";

export interface QualityCheck {
  key: QualityCheckKey;
  label: string;
  result: QualityResult;
  text: string;
}

export interface ConversationQuality {
  rating: "gut" | "pruefen" | "nicht_bewertet";
  reason: string | null;
  checks: QualityCheck[];
}

export interface QualityOverview {
  days: number;
  evaluated: number;
  good: number;
  to_check: number;
  handover: number;
  checks: { key: QualityCheckKey; label: string; ok: number; hinweis: number; problem: number }[];
  knowledge_gaps: {
    query: string;
    count: number;
    last_asked: string;
    conversation_id: number;
    /** Findet die Suche inzwischen etwas (US-40)? */
    answered_now: boolean;
  }[];
  flagged: {
    conversation_id: number;
    started_at: string;
    caller_name: string | null;
    concern: string | null;
    problems: string[];
  }[];
}

export interface KnowledgeEntry {
  id: number;
  category: KnowledgeCategory;
  title: string;
  content: string;
  keywords: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeHit {
  entry: KnowledgeEntry;
  score: number;
}

export interface CalendarEvent {
  id: number;
  title: string;
  start: string;
  end: string;
  event_type: "termin" | "blocker";
  status: "reserviert" | "bestaetigt";
  notes: string | null;
  appointment_request_id: number | null;
  /** Status der zugehörigen Terminanfrage; bei Sperrzeiten `null`. */
  appointment_status: AppointmentStatus | null;
}

export interface TimeSlot {
  start: string;
  end: string;
  label: string;
}

export type OpeningHours = Record<string, [string, string][]>;

export interface CompanySettings {
  id: number;
  name: string;
  industry: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  description: string;
  opening_hours: OpeningHours;
  appointment_slot_minutes: number;
  bot_greeting: string;
  is_demo_data: boolean;
  store_transcripts: boolean;
  /** Routineleistungen, die die KI bei freiem Zeitfenster direkt verbindlich bucht (Schlüssel). */
  auto_confirm_services: string[];
  /** Von der Werkstatt ergänzte Leistungen für die Direktbuchung (US-39). */
  custom_routine_services: CustomRoutineService[];
  /** Auswahl für die Einstellungen; vom Backend vorgegeben, wird nicht gespeichert. */
  routine_service_choices: { key: string; label: string }[];
  updated_at: string;
}

export interface PublicCompany {
  name: string;
  industry: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  description: string;
  opening_hours: OpeningHours;
  is_demo_data: boolean;
}

/** Öffentliche Sicht auf einen Wissenseintrag (ohne interne Suchbegriffe). */
export interface PublicKnowledgeEntry {
  id: number;
  category: KnowledgeCategory;
  title: string;
  content: string;
}

export interface IntegrationStatus {
  voice_provider: string;
  voice_configured: boolean;
  calendar_provider: string;
  telephony_configured: boolean;
  email_provider: string;
  email_configured: boolean;
}

export interface ActivityItem {
  kind: "conversation" | "appointment" | "callback";
  id: number;
  title: string;
  status: string;
  timestamp: string;
}

export interface DashboardStats {
  conversations_total: number;
  conversations_today: number;
  callbacks_open: number;
  appointments_open: number;
  resolved_total: number;
  /** Offene Vorgänge je Markierung (Seitenleiste) */
  marker_counts: Record<Marker, number>;
  recent_activity: ActivityItem[];
}

export interface VoiceStatus {
  provider: string;
  configured: boolean;
}

export interface VoiceSession {
  conversation_id: number;
  voice_token: string;
  provider: string;
  credentials: { conversation_token?: string };
  context: string;
}

export interface CountItem {
  key: string;
  count: number;
}

export interface DashboardAnalytics {
  days: number;
  conversations: number;
  previous_conversations: number;
  calls_per_day: { date: string; count: number }[];
  calls_per_hour: number[];
  categories: CountItem[];
  avg_duration_seconds: number | null;
  without_callback_rate: number | null;
  appointments: { requested: number; confirmed: number; declined: number; cancelled: number; open: number };
  top_services: CountItem[];
  callbacks: number;
}

// --- Suche & Kundenhistorie -------------------------------------------------------

export type SearchHitKind = "appointment" | "callback" | "conversation";

export interface SearchHit {
  kind: SearchHitKind;
  id: number;
  title: string;
  subtitle: string;
  status: string;
  phone: string | null;
  timestamp: string;
}

export interface CustomerHit {
  phone: string;
  name: string;
  number: string | null;
  contacts: number;
}

export interface SearchResult {
  query: string;
  customers: CustomerHit[];
  hits: SearchHit[];
}

export interface CustomerHistory {
  phone: string;
  name: string;
  number: string | null;
  email: string | null;
  first_contact: string | null;
  appointments: number;
  callbacks: number;
  conversations: number;
  timeline: SearchHit[];
}

/** Kunde in der Kundenübersicht (US-32). */
export interface CustomerSummary {
  number: string;
  phone: string;
  name: string;
  email: string | null;
  first_contact: string;
  last_contact: string;
  appointments: number;
  callbacks: number;
  conversations: number;
  open_items: number;
  next_appointment: string | null;
}

export type CustomerFilter = "alle" | "offen" | "stamm" | "neu";
export type CustomerSort = "letzter_kontakt" | "name" | "nummer" | "kontakte";

export interface CustomerOverview {
  total: number;
  with_open: number;
  regulars: number;
  new_customers: number;
  customers: CustomerSummary[];
}

/** Eintrag im Verlauf „wer hat was wann“. */
export interface ActivityEntry {
  id: number;
  message: string;
  actor: string;
  created_at: string;
}

/** Admin-Übersicht „Aktivitäten“ (US-41): Verlaufseinträge aller Vorgänge, neueste zuerst. */
export interface ActivityOverview {
  items: (ActivityEntry & {
    entity_type: "appointment" | "callback";
    entity_id: number;
    /** Name und Anliegen; null, wenn der Vorgang gelöscht ist */
    entity_label: string | null;
  })[];
  /** alle Namen im Zeitraum, für den Filter */
  actors: string[];
  truncated: boolean;
}

/** Eigene Leistung für die Direktbuchung durch die KI (US-39). */
export interface CustomRoutineService {
  /** `eigen_…`, wird im Browser vergeben. */
  key: string;
  label: string;
  keywords: string[];
}
