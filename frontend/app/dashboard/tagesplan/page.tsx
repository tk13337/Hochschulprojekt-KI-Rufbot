"use client";

/**
 * Tagesplan zum Ausdrucken („Werkstattplan“): Termine des Tages in zeitlicher Reihenfolge,
 * Sperrzeiten aus dem Kalender und offene Rückrufwünsche – mit Abhakfeldern für die Werkstatt.
 * Am Bildschirm lassen sich bestätigte Termine und Rückrufe direkt als erledigt abhaken (US-30).
 * Beim Drucken werden Seitenleiste, Kopfzeile und Bedienelemente ausgeblendet.
 */

import { Suspense, useState } from "react";

import { Alert, Badge, Button, Loading, PageHeader } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { IconPrinter } from "@/components/ui/icons";
import { useApi } from "@/hooks/useApi";
import { addDays, formatDateTime, formatTime, isoDate } from "@/lib/format";
import { APPOINTMENT_STATUS, CALLBACK_STATUS } from "@/lib/labels";
import type { Appointment, CalendarEvent, Callback } from "@/lib/types";

// Alles mit Zeitfenster außer Absagen (auch „offen“: Bot-Anfragen reservieren ihr Wunschfenster direkt)
const SHOWN_STATUSES = new Set(["offen", "vorgeschlagen", "bestaetigt", "erledigt"]);

/** Seite „Tagesplan“ für den gewählten Tag, druckbar. */
export default function DailyPlanPage() {
  return (
    <Suspense fallback={<Loading text="Tagesplan wird geladen …" />}>
      <DailyPlan />
    </Suspense>
  );
}

function longDate(day: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

/**
 * Abhakfeld: am Bildschirm anklickbar, im Ausdruck ein leeres bzw. abgehaktes Kästchen.
 * Ohne `onCheck` ist es nur ein Kästchen zum Abhaken auf Papier.
 */
function Checkbox({ checked = false, onCheck, label }: { checked?: boolean; onCheck?: () => void; label?: string }) {
  const box = `inline-flex h-5 w-5 items-center justify-center rounded border-2 text-xs font-bold ${
    checked ? "border-emerald-700 bg-emerald-50 text-emerald-700" : "border-navy-700/60"
  }`;
  if (!onCheck || checked) {
    return (
      <span className={box} aria-label={checked ? "erledigt" : undefined} role={checked ? "img" : undefined}>
        {checked ? "✓" : ""}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onCheck}
      aria-label={label}
      title={label}
      className={`${box} cursor-pointer hover:border-emerald-700 hover:bg-emerald-50`}
    />
  );
}

function DailyPlan() {
  const [day, setDay] = useState(() => isoDate(new Date()));
  const today = isoDate(new Date());
  const tomorrow = isoDate(addDays(new Date(), 1));

  const appointments = useApi<Appointment[]>("/api/appointments");
  const callbacks = useApi<Callback[]>("/api/callbacks");
  const events = useApi<CalendarEvent[]>(
    `/api/calendar/events?start=${day}T00:00:00&end=${isoDate(addDays(new Date(`${day}T12:00:00`), 1))}T00:00:00`,
  );

  const [actionError, setActionError] = useState<string | null>(null);
  const error = actionError ?? appointments.error ?? callbacks.error ?? events.error;

  async function run(action: () => Promise<unknown>, reload: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
      await reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  function finishAppointment(a: Appointment) {
    if (!window.confirm(`Termin von ${a.customer_name} (${a.service_type}) als erledigt markieren?`)) return;
    void run(() => api.post(`/api/appointments/${a.id}/status`, { status: "erledigt" }), appointments.reload);
  }

  function finishCallback(c: Callback) {
    void run(() => api.patch(`/api/callbacks/${c.id}`, { status: "erledigt" }), callbacks.reload);
  }
  const loading = !appointments.data || !callbacks.data || !events.data;

  const dayAppointments = (appointments.data ?? [])
    .filter((a) => a.requested_start?.startsWith(day) && SHOWN_STATUSES.has(a.status))
    .sort((a, b) => (a.requested_start ?? "").localeCompare(b.requested_start ?? ""));
  const blockers = (events.data ?? []).filter((e) => e.event_type === "blocker");
  const openCallbacks = (callbacks.data ?? [])
    .filter((c) => c.status !== "erledigt")
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const unplanned = (appointments.data ?? []).filter((a) => a.status === "offen").length;

  return (
    <div className="space-y-8 print:space-y-5">
      <div className="print:hidden">
        <PageHeader
          title="Tagesplan"
          description="Werkstattplan zum Ausdrucken: Termine, Sperrzeiten und offene Rückrufe auf einen Blick."
          actions={
            <Button variant="accent" onClick={() => window.print()} disabled={loading}>
              <IconPrinter className="h-4 w-4" />
              Drucken
            </Button>
          }
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 print:hidden" role="group" aria-label="Tag wählen">
        <Button variant={day === today ? "primary" : "secondary"} onClick={() => setDay(today)}>
          Heute
        </Button>
        <Button variant={day === tomorrow ? "primary" : "secondary"} onClick={() => setDay(tomorrow)}>
          Morgen
        </Button>
        <label className="ml-2 flex items-center gap-2 text-sm text-navy-800">
          Datum
          <input
            type="date"
            value={day}
            onChange={(e) => e.target.value && setDay(e.target.value)}
            className="rounded-xl border border-navy-100 bg-white px-3 py-2 text-sm"
          />
        </label>
      </div>

      {error && <Alert>{error}</Alert>}
      {loading && !error && <Loading text="Tagesplan wird geladen …" />}

      {!loading && (
        <article className="rounded-2xl border border-navy-100 bg-white p-6 shadow-sm sm:p-8 print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-navy-900 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-bordeaux-700">Werkstattplan</p>
              <h2 className="font-display text-3xl font-extrabold text-navy-950">{longDate(day)}</h2>
            </div>
            <p className="text-sm text-navy-700">
              {dayAppointments.length} {dayAppointments.length === 1 ? "Termin" : "Termine"} · {openCallbacks.length}{" "}
              offene {openCallbacks.length === 1 ? "Rückruf" : "Rückrufe"}
            </p>
          </header>

          <section className="mt-6 break-inside-avoid">
            <h3 className="mb-3 text-lg font-bold text-navy-950">Termine</h3>
            {dayAppointments.length === 0 ? (
              <p className="text-sm text-navy-700">Für diesen Tag sind keine Termine eingeplant.</p>
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-700">
                    <th className="py-2 pr-3 font-semibold">Zeit</th>
                    <th className="py-2 pr-3 font-semibold">Kunde</th>
                    <th className="py-2 pr-3 font-semibold">Leistung / Hinweise</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 text-center font-semibold">Erledigt</th>
                  </tr>
                </thead>
                <tbody>
                  {dayAppointments.map((a) => (
                    <tr key={a.id} className="break-inside-avoid border-b border-navy-50 align-top">
                      <td className="whitespace-nowrap py-3 pr-3 font-semibold tabular-nums text-navy-950">
                        {formatTime(a.requested_start)}
                        {a.requested_end && `–${formatTime(a.requested_end)}`}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium text-navy-950">{a.customer_name}</div>
                        <div className="text-xs text-navy-700">{a.customer_phone}</div>
                        {a.reference_code && <div className="text-xs text-navy-700">{a.reference_code}</div>}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="text-navy-950">{a.service_type}</div>
                        {a.notes && <div className="mt-0.5 whitespace-pre-line text-xs text-navy-700">{a.notes}</div>}
                        {a.staff_note && <div className="mt-0.5 text-xs text-bordeaux-700">Intern: {a.staff_note}</div>}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge tone={APPOINTMENT_STATUS[a.status].tone}>{APPOINTMENT_STATUS[a.status].label}</Badge>
                      </td>
                      <td className="py-3 text-center">
                        <Checkbox
                          checked={a.status === "erledigt"}
                          onCheck={a.status === "bestaetigt" ? () => finishAppointment(a) : undefined}
                          label={`Termin ${a.customer_name} als erledigt markieren`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {blockers.length > 0 && (
            <section className="mt-8 break-inside-avoid">
              <h3 className="mb-3 text-lg font-bold text-navy-950">Sperrzeiten</h3>
              <ul className="space-y-1 text-sm">
                {blockers.map((b) => (
                  <li key={b.id}>
                    <span className="font-semibold tabular-nums">
                      {formatTime(b.start)}–{formatTime(b.end)}
                    </span>{" "}
                    {b.title}
                    {b.notes && <span className="text-navy-700"> – {b.notes}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-8 break-inside-avoid">
            <h3 className="mb-3 text-lg font-bold text-navy-950">Offene Rückrufe</h3>
            {openCallbacks.length === 0 ? (
              <p className="text-sm text-navy-700">Keine offenen Rückrufwünsche.</p>
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wide text-navy-700">
                    <th className="py-2 pr-3 font-semibold">Kunde</th>
                    <th className="py-2 pr-3 font-semibold">Anliegen</th>
                    <th className="py-2 pr-3 font-semibold">Wunschzeit</th>
                    <th className="py-2 text-center font-semibold">Erledigt</th>
                  </tr>
                </thead>
                <tbody>
                  {openCallbacks.map((c) => (
                    <tr key={c.id} className="break-inside-avoid border-b border-navy-50 align-top">
                      <td className="py-3 pr-3">
                        <div className="font-medium text-navy-950">{c.name}</div>
                        <div className="text-xs text-navy-700">{c.phone}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="text-navy-950">{c.reason}</div>
                        <div className="text-xs text-navy-700">
                          seit {formatDateTime(c.created_at)} · {CALLBACK_STATUS[c.status].label}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-navy-800">{c.preferred_time ?? "–"}</td>
                      <td className="py-3 text-center">
                        <Checkbox
                          onCheck={() => finishCallback(c)}
                          label={`Rückruf ${c.name} als erledigt markieren`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t border-navy-100 pt-3 text-xs text-navy-700">
            <span>
              {unplanned > 0
                ? `Hinweis: ${unplanned} Terminanfrage${unplanned === 1 ? "" : "n"} noch ohne Zeitfenster.`
                : "Alle Terminanfragen haben ein Zeitfenster."}
            </span>
            <span>Gedruckt aus dem KI-Rufbot-Dashboard</span>
          </footer>
        </article>
      )}
    </div>
  );
}
