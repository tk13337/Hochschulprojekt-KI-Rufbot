"use client";

/**
 * Kalender-Wochenansicht: Termine, Sperrzeiten und freie Zeitfenster; Sperrzeiten anlegen und entfernen,
 * bestätigte Termine als erledigt markieren (US-30).
 */

import { type FormEvent, useState } from "react";

import { Alert, Badge, Button, Card, Field, Loading, Modal, PageHeader, inputClass } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { ApiError, api, query } from "@/lib/api";
import { addDays, formatDate, formatTime, isoDate } from "@/lib/format";
import { WEEKDAYS } from "@/lib/labels";
import type { CalendarEvent, TimeSlot } from "@/lib/types";

const DAY_NAMES = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

/** Wochen- und Tageskalender mit Terminen und Sperrzeiten. */
export function CalendarView() {
  const [start, setStart] = useState(() => new Date());
  const from = isoDate(start);
  const to = isoDate(addDays(start, 7));
  const events = useApi<CalendarEvent[]>(
    `/api/calendar/events${query({ start: `${from}T00:00:00`, end: `${to}T00:00:00` })}`,
  );
  const free = useApi<TimeSlot[]>(`/api/calendar/availability${query({ date_from: from, days: 7, limit: 500 })}`);
  const [blocking, setBlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  async function markDone(ev: CalendarEvent) {
    if (!window.confirm(`Termin „${ev.title}“ als erledigt markieren? Das lässt sich nicht rückgängig machen.`)) return;
    try {
      await api.post(`/api/appointments/${ev.appointment_request_id}/status`, { status: "erledigt" });
      await events.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  async function removeBlocker(ev: CalendarEvent) {
    if (!window.confirm(`Sperrzeit „${ev.title}“ entfernen?`)) return;
    try {
      await api.del(`/api/calendar/blockers/${ev.id}`);
      await Promise.all([events.reload(), free.reload()]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <>
      <PageHeader
        title="Kalender"
        description="Werkstattkalender. Reservierte und bestätigte Termine sowie Sperrzeiten blockieren ihr Zeitfenster."
        actions={
          <>
            <Button variant="secondary" onClick={() => setStart(addDays(start, -7))}>
              ← Vorherige Woche
            </Button>
            <Button variant="secondary" onClick={() => setStart(new Date())}>
              Heute
            </Button>
            <Button variant="secondary" onClick={() => setStart(addDays(start, 7))}>
              Nächste Woche →
            </Button>
            <Button onClick={() => setBlocking(true)}>Sperrzeit eintragen</Button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3 text-xs">
        <Badge tone="success">Termin bestätigt</Badge>
        <Badge tone="info">Termin reserviert (Anfrage)</Badge>
        <Badge tone="neutral">✓ Termin erledigt</Badge>
        <Badge tone="neutral">Sperrzeit</Badge>
      </div>
      {(events.error || free.error || error) && <Alert>{events.error ?? free.error ?? error}</Alert>}
      {(events.loading || free.loading) && <Loading />}
      {events.data && free.data && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {days.map((day) => {
            const key = isoDate(day);
            const dayEvents = events.data!.filter((e) => e.start.startsWith(key));
            const dayFree = free.data!.filter((s) => s.start.startsWith(key));
            return (
              <Card key={key} title={`${DAY_NAMES[day.getDay()]}, ${formatDate(key)}`}>
                {dayEvents.length === 0 ? (
                  <p className="text-sm text-navy-700">Keine Einträge.</p>
                ) : (
                  <ul className="space-y-2">
                    {dayEvents.map((ev) => {
                      const done = ev.appointment_status === "erledigt";
                      return (
                        <li
                          key={ev.id}
                          className={`rounded-lg border border-navy-100 p-2 text-sm ${done ? "bg-navy-50 text-navy-700" : ""}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">
                              {formatTime(ev.start)}–{formatTime(ev.end)}
                            </span>
                            <Badge
                              tone={
                                ev.event_type === "blocker" || done
                                  ? "neutral"
                                  : ev.status === "bestaetigt"
                                    ? "success"
                                    : "info"
                              }
                            >
                              {ev.event_type === "blocker"
                                ? "Sperrzeit"
                                : done
                                  ? "✓ erledigt"
                                  : ev.status === "bestaetigt"
                                    ? "bestätigt"
                                    : "reserviert"}
                            </Badge>
                          </div>
                          <p className={`mt-1 ${done ? "line-through" : "text-navy-800"}`}>{ev.title}</p>
                          {ev.event_type === "blocker" && (
                            <Button size="sm" variant="ghost" className="mt-1" onClick={() => removeBlocker(ev)}>
                              Entfernen
                            </Button>
                          )}
                          {ev.appointment_status === "bestaetigt" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="mt-1"
                              onClick={() => markDone(ev)}
                              aria-label={`Termin ${ev.title} als erledigt markieren`}
                            >
                              ✓ Erledigt
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <p className="mt-3 border-t border-navy-100 pt-2 text-xs text-navy-700">
                  {dayFree.length > 0
                    ? `${dayFree.length} freie Zeitfenster`
                    : "Keine freien Zeitfenster (geschlossen oder ausgebucht)"}
                </p>
              </Card>
            );
          })}
        </div>
      )}
      {blocking && (
        <BlockerForm
          onClose={() => setBlocking(false)}
          onSaved={() => {
            setBlocking(false);
            void events.reload();
            void free.reload();
          }}
        />
      )}
    </>
  );
}

function BlockerForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ title: "", start: "", end: "", notes: "" });
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post("/api/calendar/blockers", { ...form, notes: form.notes || null });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <Modal
      title="Sperrzeit eintragen"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="blocker-form">
            Speichern
          </Button>
        </>
      }
    >
      <form id="blocker-form" onSubmit={submit} className="space-y-3">
        <Field label="Titel *">
          <input
            required
            className={inputClass}
            placeholder="z. B. Betriebsversammlung"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Beginn *">
            <input
              required
              type="datetime-local"
              className={inputClass}
              value={form.start}
              onChange={(e) => setForm({ ...form, start: e.target.value })}
            />
          </Field>
          <Field label="Ende *">
            <input
              required
              type="datetime-local"
              className={inputClass}
              value={form.end}
              onChange={(e) => setForm({ ...form, end: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Notiz">
          <input
            className={inputClass}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Field>
        <p className="text-xs text-navy-700">
          Öffnungszeiten ({WEEKDAYS.length} Wochentage) werden unter Einstellungen gepflegt. Überschneidet sich die
          Sperrzeit mit einem Termin, wird sie abgelehnt.
        </p>
        {error && <Alert>{error}</Alert>}
      </form>
    </Modal>
  );
}
