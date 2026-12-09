"use client";

import { type FormEvent, useState } from "react";

import { Alert, Badge, Button, Card, Field, Loading, PageHeader, Table, inputClass } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { ApiError, api } from "@/lib/api";
import { WEEKDAYS } from "@/lib/labels";
import type { CompanySettings, IntegrationStatus, OpeningHours, User } from "@/lib/types";

export default function SettingsPage() {
  const me = useApi<User>("/api/auth/me");
  const company = useApi<CompanySettings>("/api/settings/company");
  const integrations = useApi<IntegrationStatus>("/api/settings/integrations");
  const isAdmin = me.data?.role === "admin";

  return (
    <>
      <PageHeader title="Einstellungen" description="Unternehmensdaten, Öffnungszeiten, Integrationen und Benutzer." />
      {!isAdmin && me.data && (
        <div className="mb-4">
          <Alert tone="info">Nur Administratoren können Einstellungen ändern. Sie sehen die Werte schreibgeschützt.</Alert>
        </div>
      )}
      {company.error && <Alert>{company.error}</Alert>}
      {company.loading && <Loading />}
      {company.data && <CompanyForm key={company.data.updated_at} initial={company.data} readOnly={!isAdmin} onSaved={company.reload} />}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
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
                  API-Schlüssel werden ausschließlich serverseitig in der Datei <code>.env</code> gepflegt und hier nie angezeigt
                  (ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID). Anleitung: docs/SETUP_VOICE_AGENT.md
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Kalender</span>
                  <Badge tone="info">{integrations.data.calendar_provider === "local" ? "Lokaler Kalender" : integrations.data.calendar_provider}</Badge>
                </div>
                <p className="mt-1 text-xs text-navy-700">Google Calendar ist vorbereitet, aber nicht angebunden (docs/SETUP_CALENDAR.md).</p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="font-medium">E-Mail-Benachrichtigung</span>
                  <Badge tone={integrations.data.email_configured ? "success" : "warning"}>
                    {integrations.data.email_configured ? "aktiv (Brevo)" : "Demo-Modus"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-navy-700">
                  Terminbestätigungen per E-Mail. Ohne Zugangsdaten (BREVO_API_KEY, NOTIFY_SENDER_EMAIL) wird der Versand nur
                  simuliert und protokolliert.
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Telefonnummer (Twilio über ElevenLabs)</span>
                  <Badge tone="neutral">nicht eingerichtet</Badge>
                </div>
                <p className="mt-1 text-xs text-navy-700">Einrichtung im ElevenLabs-Dashboard, siehe docs/SETUP_TELEPHONY.md.</p>
              </li>
            </ul>
          ) : (
            <Loading />
          )}
        </Card>
        {isAdmin && <UserManagement currentUserId={me.data!.id} />}
      </div>
    </>
  );
}

function CompanyForm({ initial, readOnly, onSaved }: { initial: CompanySettings; readOnly: boolean; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const setField = (key: keyof CompanySettings) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  function setDay(day: string, range: [string, string] | null) {
    const hours: OpeningHours = { ...form.opening_hours, [day]: range ? [range] : [] };
    setForm({ ...form, opening_hours: hours });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    try {
      const { id: _id, updated_at: _u, ...payload } = form;
      void _id;
      void _u;
      await api.put("/api/settings/company", { ...payload, appointment_slot_minutes: Number(form.appointment_slot_minutes) });
      setSaved(true);
      await onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={readOnly} className="grid gap-6 xl:grid-cols-2">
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
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_demo_data} onChange={(e) => setForm({ ...form, is_demo_data: e.target.checked })} />
              Fiktive Testdaten (wird auf der Demo-Seite angezeigt)
            </label>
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
                    <input type="checkbox" checked={!range} onChange={(e) => setDay(key, e.target.checked ? null : ["08:00", "17:00"])} />
                    geschlossen
                  </label>
                  {range && (
                    <>
                      <input type="time" className={`${inputClass} w-28`} value={range[0]} onChange={(e) => setDay(key, [e.target.value, range[1]])} aria-label={`${label} von`} />
                      <span>–</span>
                      <input type="time" className={`${inputClass} w-28`} value={range[1]} onChange={(e) => setDay(key, [range[0], e.target.value])} aria-label={`${label} bis`} />
                    </>
                  )}
                  {extra && <span className="text-xs text-amber-700">weitere Zeiträume werden beim Speichern entfernt</span>}
                </div>
              );
            })}
            <div className="grid gap-3 pt-3 sm:grid-cols-2">
              <Field label="Termindauer (Minuten)" hint="Länge eines buchbaren Zeitfensters">
                <input type="number" min={15} max={480} step={15} className={inputClass} value={form.appointment_slot_minutes} onChange={setField("appointment_slot_minutes")} />
              </Field>
            </div>
            <Field label="Begrüßung des Bots (Referenz)" hint="Die tatsächliche Begrüßung wird in der ElevenLabs-Agent-Konfiguration gepflegt.">
              <textarea className={inputClass} rows={2} value={form.bot_greeting} onChange={setField("bot_greeting")} />
            </Field>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={form.store_transcripts} onChange={(e) => setForm({ ...form, store_transcripts: e.target.checked })} />
              <span>
                Gesprächsverläufe (Text) speichern
                <span className="block text-xs text-navy-700">Standard: aus (Datensparsamkeit). Audio wird nie gespeichert.</span>
              </span>
            </label>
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

function UserManagement({ currentUserId }: { currentUserId: number }) {
  const users = useApi<User[]>("/api/users");
  const [form, setForm] = useState({ email: "", full_name: "", password: "", role: "staff" });
  const [error, setError] = useState<string | null>(null);

  async function create(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/api/users", form);
      setForm({ email: "", full_name: "", password: "", role: "staff" });
      await users.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  async function toggleActive(u: User) {
    try {
      await api.patch(`/api/users/${u.id}`, { is_active: !u.is_active });
      await users.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <Card title="Benutzer">
      {users.data && (
        <Table head={["Name", "Rolle", "Status", ""]}>
          {users.data.map((u) => (
            <tr key={u.id}>
              <td className="px-3 py-2">
                {u.full_name}
                <div className="text-xs text-navy-700">{u.email}</div>
              </td>
              <td className="px-3 py-2">{u.role === "admin" ? "Admin" : "Mitarbeiter"}</td>
              <td className="px-3 py-2">
                <Badge tone={u.is_active ? "success" : "neutral"}>{u.is_active ? "aktiv" : "deaktiviert"}</Badge>
              </td>
              <td className="px-3 py-2">
                {u.id !== currentUserId && (
                  <Button size="sm" variant="ghost" onClick={() => toggleActive(u)}>
                    {u.is_active ? "Deaktivieren" : "Aktivieren"}
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
      <form onSubmit={create} className="mt-4 space-y-3 border-t border-navy-100 pt-4">
        <p className="text-sm font-medium">Neuen Benutzer anlegen</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required placeholder="Name" className={inputClass} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <input required type="email" placeholder="E-Mail" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input required type="password" minLength={10} placeholder="Passwort (mind. 10 Zeichen)" className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="staff">Mitarbeiter</option>
            <option value="admin">Administrator</option>
          </select>
        </div>
        {error && <Alert>{error}</Alert>}
        <Button type="submit">Anlegen</Button>
      </form>
    </Card>
  );
}
