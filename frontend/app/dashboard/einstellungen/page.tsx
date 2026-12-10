"use client";

/**
 * Einstellungen: Firmendaten und Öffnungszeiten, Status der Integrationen (Sprach-KI, E-Mail),
 * eigenes Konto (Passwort) und – nur für Admins – die Benutzerverwaltung.
 */

import { type FormEvent, useState } from "react";

import { Alert, Badge, Button, Card, Field, Loading, PageHeader, inputClass } from "@/components/ui";
import { OwnAccount } from "@/components/settings/OwnAccount";
import { UserManagement } from "@/components/settings/UserManagement";
import { useApi } from "@/hooks/useApi";
import { ApiError, api } from "@/lib/api";
import { WEEKDAYS } from "@/lib/labels";
import type { CompanySettings, IntegrationStatus, OpeningHours, User } from "@/lib/types";

/** Seite „Einstellungen“ (Aufbau siehe Kopfkommentar). */
export default function SettingsPage() {
  const me = useApi<User>("/api/auth/me");
  const company = useApi<CompanySettings>("/api/settings/company");
  const integrations = useApi<IntegrationStatus>("/api/settings/integrations");
  const isAdmin = me.data?.role === "admin";
  // Liegt hier statt im Formular: Nach dem Speichern wird das Formular mit den neuen Daten
  // neu aufgebaut (key = updated_at) – ein Zustand im Formular ginge dabei verloren.
  const [saved, setSaved] = useState(false);

  return (
    <>
      <PageHeader
        title="Einstellungen"
        description="Unternehmensdaten, Öffnungszeiten, Integrationen, Ihr Konto und Benutzer."
      />
      {!isAdmin && me.data && (
        <div className="mb-4">
          <Alert tone="info">
            Nur Administratoren können Einstellungen ändern. Sie sehen die Werte schreibgeschützt.
          </Alert>
        </div>
      )}
      {company.error && <Alert>{company.error}</Alert>}
      {company.loading && <Loading />}
      {company.data && (
        <CompanyForm
          key={company.data.updated_at}
          initial={company.data}
          readOnly={!isAdmin}
          saved={saved}
          onSaveStart={() => setSaved(false)}
          onSaved={async () => {
            await company.reload();
            setSaved(true);
          }}
        />
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card title="Integrationen">
          {integrations.data ? (
            <ul className="space-y-4 text-sm">
              <li>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Sprach-KI: {integrations.data.voice_provider}</span>
                  <Badge tone={integrations.data.voice_configured ? "success" : "warning"}>
                    {integrations.data.voice_configured ? "eingerichtet" : "Zugangsdaten fehlen"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-navy-700">
                  API-Schlüssel werden ausschließlich serverseitig in der Datei <code>.env</code> gepflegt und hier nie
                  angezeigt (ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID). Anleitung: docs/SETUP_VOICE_AGENT.md
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Kalender</span>
                  <Badge tone="info">
                    {integrations.data.calendar_provider === "local"
                      ? "Lokaler Kalender"
                      : integrations.data.calendar_provider}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-navy-700">
                  Google Calendar ist vorbereitet, aber nicht angebunden (docs/SETUP_CALENDAR.md).
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="font-medium">E-Mail-Benachrichtigung</span>
                  <Badge tone={integrations.data.email_configured ? "success" : "warning"}>
                    {integrations.data.email_configured ? "aktiv (Brevo)" : "nur simuliert"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-navy-700">
                  Terminbestätigungen per E-Mail. Ohne Zugangsdaten (BREVO_API_KEY, NOTIFY_SENDER_EMAIL) wird der
                  Versand nur simuliert und protokolliert.
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Telefonnummer (Twilio über ElevenLabs)</span>
                  <Badge tone="neutral">nicht eingerichtet</Badge>
                </div>
                <p className="mt-1 text-xs text-navy-700">
                  Einrichtung im ElevenLabs-Dashboard, siehe docs/SETUP_TELEPHONY.md.
                </p>
              </li>
            </ul>
          ) : (
            <Loading />
          )}
        </Card>
        {me.data && <OwnAccount user={me.data} />}
      </div>
      {isAdmin && (
        <div className="mt-6">
          <UserManagement currentUserId={me.data!.id} />
        </div>
      )}
    </>
  );
}

function CompanyForm({
  initial,
  readOnly,
  saved,
  onSaveStart,
  onSaved,
}: {
  initial: CompanySettings;
  readOnly: boolean;
  saved: boolean;
  onSaveStart: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const setField = (key: keyof CompanySettings) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });

  function toggleService(key: string, on: boolean) {
    const selected = new Set(form.auto_confirm_services);
    if (on) selected.add(key);
    else selected.delete(key);
    setForm({ ...form, auto_confirm_services: [...selected] });
  }

  function setDay(day: string, range: [string, string] | null) {
    const hours: OpeningHours = { ...form.opening_hours, [day]: range ? [range] : [] };
    setForm({ ...form, opening_hours: hours });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    onSaveStart();
    try {
      const { id: _id, updated_at: _u, routine_service_choices: _c, ...payload } = form;
      void _id;
      void _u;
      void _c;
      await api.put("/api/settings/company", {
        ...payload,
        appointment_slot_minutes: Number(form.appointment_slot_minutes),
      });
      await onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={readOnly} className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card title="Unternehmensinformationen">
          <div className="space-y-3">
            <Field label="Name">
              <input className={inputClass} value={form.name} onChange={setField("name")} />
            </Field>
            <Field label="Branche">
              <input className={inputClass} value={form.industry} onChange={setField("industry")} />
            </Field>
            <Field label="Adresse">
              <input className={inputClass} value={form.address} onChange={setField("address")} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Telefon">
                <input className={inputClass} value={form.phone} onChange={setField("phone")} />
              </Field>
              <Field label="E-Mail">
                <input className={inputClass} value={form.email} onChange={setField("email")} />
              </Field>
            </div>
            <Field label="Website">
              <input className={inputClass} value={form.website} onChange={setField("website")} />
            </Field>
            <Field label="Beschreibung">
              <textarea className={inputClass} rows={3} value={form.description} onChange={setField("description")} />
            </Field>
          </div>
        </Card>
        <Card title="Öffnungszeiten & KI-Konfiguration">
          <div className="space-y-2">
            {WEEKDAYS.map(({ key, label }) => {
              const range = form.opening_hours[key]?.[0] ?? null;
              const extra = (form.opening_hours[key]?.length ?? 0) > 1;
              return (
                <div key={key} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="w-24">{label}</span>
                  <label className="flex items-center gap-1 text-xs">
                    <input
                      type="checkbox"
                      checked={!range}
                      onChange={(e) => setDay(key, e.target.checked ? null : ["08:00", "17:00"])}
                    />
                    geschlossen
                  </label>
                  {range && (
                    <>
                      <input
                        type="time"
                        className={`${inputClass} w-28`}
                        value={range[0]}
                        onChange={(e) => setDay(key, [e.target.value, range[1]])}
                        aria-label={`${label} von`}
                      />
                      <span>–</span>
                      <input
                        type="time"
                        className={`${inputClass} w-28`}
                        value={range[1]}
                        onChange={(e) => setDay(key, [range[0], e.target.value])}
                        aria-label={`${label} bis`}
                      />
                    </>
                  )}
                  {extra && (
                    <span className="text-xs text-amber-700">weitere Zeiträume werden beim Speichern entfernt</span>
                  )}
                </div>
              );
            })}
            <div className="grid gap-3 pt-3 sm:grid-cols-2">
              <Field label="Termindauer (Minuten)" hint="Länge eines buchbaren Zeitfensters">
                <input
                  type="number"
                  min={15}
                  max={480}
                  step={15}
                  className={inputClass}
                  value={form.appointment_slot_minutes}
                  onChange={setField("appointment_slot_minutes")}
                />
              </Field>
            </div>
            <Field
              label="Begrüßung des Bots (Referenz)"
              hint="Die tatsächliche Begrüßung wird in der ElevenLabs-Agent-Konfiguration gepflegt."
            >
              <textarea className={inputClass} rows={2} value={form.bot_greeting} onChange={setField("bot_greeting")} />
            </Field>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.store_transcripts}
                onChange={(e) => setForm({ ...form, store_transcripts: e.target.checked })}
              />
              <span>
                Gesprächsverläufe (Text) speichern
                <span className="block text-xs text-navy-700">
                  Standard: aus (Datensparsamkeit). Audio wird nie gespeichert.
                </span>
              </span>
            </label>
          </div>
        </Card>
        <Card title="Direktbuchung durch die KI">
          <p className="mb-3 text-sm text-navy-700">
            Bei diesen Routineleistungen bucht die KI einen Termin sofort verbindlich, wenn das gewählte Zeitfenster
            frei ist. Alle anderen Termine bleiben Anfragen, die ein Mitarbeiter bestätigt. Schildert der Anrufer ein
            Problem (z. B. Geräusch, Defekt, Unfall), entscheidet ebenfalls ein Mitarbeiter.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {form.routine_service_choices.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.auto_confirm_services.includes(key)}
                  onChange={(e) => toggleService(key, e.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </Card>
      </fieldset>
      {!readOnly && (
        <div className="mt-4 flex items-center gap-3">
          <Button type="submit">Einstellungen speichern</Button>
          {saved && <span className="text-sm text-emerald-700">Gespeichert.</span>}
          {error && <Alert>{error}</Alert>}
        </div>
      )}
    </form>
  );
}
