"use client";

/**
 * Terminanfragen (US-08, US-09, US-10, US-28, US-29, US-37): Liste mit Status-, Tages- und Markierungsfilter, CSV-Export und
 * Löschen abgeschlossener Anfragen (einzeln, per Haken ausgewählt oder alle); Detailansicht mit
 * Zeitfensterwahl aus dem Kalender, Statuswechsel nach dem Zustandsmodell, Kundenbenachrichtigung,
 * Benachrichtigungsprotokoll und Verlauf; Formular für manuell erfasste Anfragen.
 * Erlaubte Statuswechsel prüft das Backend; `lib/labels.ts` spiegelt sie nur für die Anzeige.
 */

import { type FormEvent, useRef, useState } from "react";

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Loading,
  Modal,
  PageHeader,
  Table,
  inputClass,
} from "@/components/ui";
import { ActivityTimeline } from "@/components/activity/ActivityTimeline";
import { NotificationLog } from "@/components/appointments/NotificationLog";
import { NotifyDialog } from "@/components/appointments/NotifyDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ExportButton } from "@/components/ExportButton";
import { DayFilter } from "@/components/lists/DayFilter";
import {
  DeleteFinishedButton,
  DeleteRowButton,
  DeleteSelectedButton,
  SelectBox,
} from "@/components/lists/DeleteButtons";
import { APPOINTMENT_CLOSED, MarkerBadge, MarkerFilter, MarkerSelect } from "@/components/lists/Markers";
import { OpenFromUrl } from "@/components/search/OpenFromUrl";
import { CustomerLink } from "@/components/search/CustomerLink";
import { CustomerNumber } from "@/components/search/CustomerNumber";
import { LIVE_REFRESH_MS, useApi } from "@/hooks/useApi";
import { ApiError, api, query } from "@/lib/api";
import { formatDateTime, formatSlot, isoDate, toLocalInput, truncate } from "@/lib/format";
import { APPOINTMENT_STATUS, APPOINTMENT_TRANSITIONS } from "@/lib/labels";
import type { Appointment, AppointmentStatus, TimeSlot } from "@/lib/types";

// Abgeschlossen – nur diese lassen sich aus der Liste löschen (siehe appointment_service.FINISHED_STATUSES)
const FINISHED = APPOINTMENT_CLOSED;

const TRANSITION_LABELS: Partial<Record<AppointmentStatus, string>> = {
  bestaetigt: "Termin bestätigen",
  abgelehnt: "Ablehnen",
  erledigt: "Als erledigt markieren",
  offen: "Zeitfenster freigeben",
  storniert: "Kunde hat abgesagt",
};

/** Seite „Terminanfragen“ (Aufbau siehe Kopfkommentar). */
export default function AppointmentsPage() {
  const [status, setStatus] = useState("");
  const [day, setDay] = useState("");
  const [marker, setMarker] = useState("");
  const list = useApi<Appointment[]>(`/api/appointments${query({ status, day, marker })}`, {
    refreshMs: LIVE_REFRESH_MS,
  });
  const finishedIds = (list.data ?? []).filter((a) => FINISHED.has(a.status)).map((a) => a.id);
  // Auswahl per Haken; zählt nur, was die Liste gerade als abgeschlossen zeigt (Filter, Statuswechsel)
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const selectedIds = finishedIds.filter((id) => picked.has(id));
  const allSelected = finishedIds.length > 0 && selectedIds.length === finishedIds.length;
  const [openId, setOpenId] = useState<number | null>(null);

  function toggle(id: number, on: boolean) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function afterDelete() {
    setPicked(new Set());
    void list.reload();
  }
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader
        title="Terminanfragen"
        description="Anfragen sind unverbindlich, bis ein Mitarbeiter sie bestätigt. Belegte Zeitfenster können nicht doppelt vergeben werden."
        actions={
          <>
            <ExportButton kind="terminanfragen" />
            <Button onClick={() => setCreating(true)}>Neue Terminanfrage</Button>
          </>
        }
      />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Nach Status filtern">
          {[["", "Alle"], ...Object.entries(APPOINTMENT_STATUS).map(([k, v]) => [k, v.label])].map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={status === value ? "primary" : "secondary"}
              onClick={() => setStatus(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="mb-4">
          <MarkerFilter value={marker} onChange={setMarker} />
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <DayFilter label="Termin am" value={day} onChange={setDay} />
          <div className="flex flex-wrap items-center gap-2">
            <DeleteSelectedButton kind="appointments" ids={selectedIds} onDone={afterDelete} />
            <DeleteFinishedButton
              kind="appointments"
              ids={finishedIds}
              finishedText="erledigt, abgelehnt oder abgesagt"
              onDone={afterDelete}
            />
          </div>
        </div>
        {list.error && <Alert>{list.error}</Alert>}
        {list.loading && <Loading />}
        {list.data && list.data.length === 0 && (
          <EmptyState>
            {marker
              ? "Keine Terminanfragen mit dieser Markierung."
              : day
                ? "Für diesen Tag gibt es keine Termine."
                : "Keine Terminanfragen vorhanden."}
          </EmptyState>
        )}
        {list.data && list.data.length > 0 && (
          <Table
            head={[
              <SelectBox
                key="all"
                checked={allSelected}
                onChange={(on) => setPicked(on ? new Set(finishedIds) : new Set())}
                label="Alle abgeschlossenen Terminanfragen auswählen"
                disabled={finishedIds.length === 0}
                title={finishedIds.length === 0 ? "Keine abgeschlossenen Anfragen in der Liste" : undefined}
              />,
              "Eingang",
              "Kunde",
              "Leistung",
              "Wunschzeitraum",
              "Zeitfenster",
              "Status",
              "",
            ]}
          >
            {list.data.map((a) => (
              <tr key={a.id} className="cursor-pointer hover:bg-ink-50" onClick={() => setOpenId(a.id)}>
                <td className="w-10 px-3 py-2">
                  <SelectBox
                    checked={picked.has(a.id) && FINISHED.has(a.status)}
                    onChange={(on) => toggle(a.id, on)}
                    label={`Terminanfrage ${a.customer_name} auswählen`}
                    disabled={!FINISHED.has(a.status)}
                    title={
                      FINISHED.has(a.status)
                        ? undefined
                        : "Nur erledigte, abgelehnte oder abgesagte Anfragen lassen sich löschen"
                    }
                  />
                </td>
                <td className="whitespace-nowrap px-3 py-2">{formatDateTime(a.created_at)}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.customer_name} <CustomerNumber value={a.customer_number} />
                  </div>
                  <div className="text-xs text-ink-700">{a.customer_phone}</div>
                  {a.reference_code && <div className="text-xs text-ink-700">{a.reference_code}</div>}
                </td>
                <td className="px-3 py-2">{a.service_type}</td>
                <td className="px-3 py-2 text-ink-700">{truncate(a.preferred_period, 40)}</td>
                <td className="whitespace-nowrap px-3 py-2">{formatSlot(a.requested_start, a.requested_end)}</td>
                <td className="px-3 py-2">
                  <StatusBadge kind="appointment" status={a.status} />
                  {a.change_request && (
                    <div className="mt-1">
                      <Badge tone="accent">Änderungswunsch</Badge>
                    </div>
                  )}
                  {a.marker && (
                    <div className="mt-1">
                      <MarkerBadge marker={a.marker} />
                    </div>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  {FINISHED.has(a.status) && (
                    <DeleteRowButton kind="appointments" id={a.id} label={a.customer_name} onDone={afterDelete} />
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <OpenFromUrl onOpen={setOpenId} />
      {openId !== null && <AppointmentDetail id={openId} onClose={() => setOpenId(null)} onChanged={list.reload} />}
      {creating && (
        <AppointmentForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            void list.reload();
          }}
        />
      )}
    </>
  );
}

function AppointmentDetail({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const detail = useApi<Appointment>(`/api/appointments/${id}`);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<AppointmentStatus | null>(null);
  const slotPickerRef = useRef<HTMLDivElement>(null);
  const a = detail.data;

  // Springt zur Terminauswahl unten im Fenster (Gegenvorschlag an den Kunden)
  function showSlotPicker() {
    const el = slotPickerRef.current;
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    el?.focus({ preventScroll: true });
  }

  async function run(action: () => Promise<unknown>, success: string) {
    setError(null);
    setNotice(null);
    try {
      await action();
      await detail.reload();
      onChanged();
      setNotice(success);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  async function remove() {
    if (!window.confirm("Terminanfrage endgültig löschen? Ein reserviertes Zeitfenster wird freigegeben.")) return;
    await run(() => api.del(`/api/appointments/${id}`), "Gelöscht.");
    onClose();
  }

  if (pendingStatus && a) {
    return (
      <NotifyDialog
        appointmentId={a.id}
        target={pendingStatus}
        onCancel={() => setPendingStatus(null)}
        onConfirm={async (notify) => {
          const target = pendingStatus;
          setPendingStatus(null);
          await run(
            () => api.post(`/api/appointments/${id}/status`, { status: target, notify }),
            `Status geändert: ${APPOINTMENT_STATUS[target].label}${notify ? " – Kunde wurde benachrichtigt (siehe Protokoll)" : ""}`,
          );
        }}
      />
    );
  }

  if (editing && a) {
    return (
      <AppointmentForm
        existing={a}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          void detail.reload();
          onChanged();
        }}
      />
    );
  }

  // Bestätigte Termine nur verschieben, wenn der Kunde es gewünscht hat (danach wieder „Vorgeschlagen“)
  const canChangeSlot =
    a &&
    (a.status === "offen" || a.status === "vorgeschlagen" || (a.status === "bestaetigt" && Boolean(a.change_request)));

  return (
    <Modal
      title={`Terminanfrage #${id}`}
      onClose={onClose}
      wide
      footer={
        a && (
          <>
            <Button variant="danger" onClick={remove}>
              Löschen
            </Button>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Angaben bearbeiten
            </Button>
            {canChangeSlot && (
              <Button variant="secondary" onClick={showSlotPicker}>
                {a.requested_start ? "Anderen Termin vorschlagen" : "Termin vorschlagen"}
              </Button>
            )}
            {APPOINTMENT_TRANSITIONS[a.status]
              .filter((s) => s !== "vorgeschlagen")
              .map((target) => (
                <Button
                  key={target}
                  variant={target === "bestaetigt" ? "accent" : target === "abgelehnt" ? "danger" : "secondary"}
                  onClick={() =>
                    target === "bestaetigt" || target === "abgelehnt"
                      ? setPendingStatus(target)
                      : run(
                          () => api.post(`/api/appointments/${id}/status`, { status: target }),
                          `Status geändert: ${APPOINTMENT_STATUS[target].label}`,
                        )
                  }
                >
                  {TRANSITION_LABELS[target] ?? APPOINTMENT_STATUS[target].label}
                </Button>
              ))}
          </>
        )
      }
    >
      {detail.loading && <Loading />}
      {(detail.error || error) && <Alert>{detail.error ?? error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}
      {a && (
        <div className="mt-2 space-y-4 text-sm">
          {a.change_request && (
            <Alert tone="warning" title="Kunde wünscht einen anderen Termin">
              <p>„{a.change_request}“</p>
              <p className="mt-1 text-xs">
                Eingegangen {a.change_requested_at ? formatDateTime(a.change_requested_at) : ""} über die Statusseite.
                Wählen Sie unten ein neues Zeitfenster – der Termin wird dann wieder zum Vorschlag und kann wie gewohnt
                bestätigt werden.
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-2"
                onClick={() =>
                  run(
                    () => api.patch(`/api/appointments/${id}`, { change_request: null }),
                    "Änderungswunsch als erledigt markiert – der bisherige Termin bleibt bestehen.",
                  )
                }
              >
                Wunsch erledigt, Termin bleibt
              </Button>
            </Alert>
          )}
          <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            <p>
              <span className="text-ink-700">Status: </span>
              <StatusBadge kind="appointment" status={a.status} />
            </p>
            <p>
              <span className="text-ink-700">Eingang: </span>
              {formatDateTime(a.created_at)}
            </p>
            <div className="flex items-center gap-2 sm:col-span-2">
              <span className="shrink-0 text-ink-700">Markierung: </span>
              <div className="w-56">
                <MarkerSelect
                  value={a.marker}
                  label="Markierung der Terminanfrage"
                  closed={APPOINTMENT_CLOSED.has(a.status)}
                  onChange={(m) =>
                    run(
                      () => api.patch(`/api/appointments/${id}`, { marker: m }),
                      m ? "Markierung gesetzt." : "Markierung entfernt.",
                    )
                  }
                />
              </div>
            </div>
            <p>
              <span className="text-ink-700">Kunde: </span>
              {a.customer_name} <CustomerNumber value={a.customer_number} />
            </p>
            <p>
              <span className="text-ink-700">Telefon: </span>
              {a.customer_phone}
              <CustomerLink phone={a.customer_phone} />
            </p>
            <p>
              <span className="text-ink-700">E-Mail: </span>
              {a.customer_email ?? "– (Benachrichtigung nur telefonisch)"}
            </p>
            <p>
              <span className="text-ink-700">Vorgangsnummer: </span>
              {a.reference_code ?? "–"}
            </p>
            <p>
              <span className="text-ink-700">Leistung: </span>
              {a.service_type}
            </p>
            <p>
              <span className="text-ink-700">Wunschzeitraum: </span>
              {a.preferred_period ?? "–"}
            </p>
            <p className="sm:col-span-2">
              <span className="text-ink-700">Zeitfenster: </span>
              {formatSlot(a.requested_start, a.requested_end)}
              {a.calendar_event &&
                ` (Kalender: ${a.calendar_event.status === "bestaetigt" ? "bestätigt" : "reserviert"})`}
            </p>
            <p className="sm:col-span-2">
              <span className="text-ink-700">Notizen: </span>
              {a.notes ?? "–"}
            </p>
            <p className="sm:col-span-2">
              <span className="text-ink-700">Interne Notiz: </span>
              {a.staff_note ?? "–"}
            </p>
            <p className="sm:col-span-2">
              <span className="text-ink-700">Aus Gespräch: </span>
              {a.conversation_id ? `#${a.conversation_id}` : "manuell angelegt"}
            </p>
          </div>
          {canChangeSlot ? (
            <div ref={slotPickerRef} tabIndex={-1} className="scroll-mt-4 rounded-lg">
              <SlotPicker
                key={a.requested_start ?? "ohne-zeitfenster"}
                current={a.requested_start}
                serviceType={a.service_type}
                canNotify={Boolean(a.customer_email)}
                onPick={(start, notify) =>
                  run(
                    () => api.post(`/api/appointments/${id}/propose`, { start, notify }),
                    `Zeitfenster reserviert (Status: Vorgeschlagen)${notify ? " – Kunde wurde informiert" : ""}${
                      a.change_request ? ". Der Änderungswunsch ist damit erledigt" : ""
                    }.`,
                  )
                }
              />
            </div>
          ) : (
            <p className="rounded-lg bg-ink-50 p-3 text-xs text-ink-700">
              Das Zeitfenster kann im Status „{APPOINTMENT_STATUS[a.status].label}“ nicht mehr geändert werden.
            </p>
          )}
          <NotificationLog items={a.notifications} />
          <ActivityTimeline kind="appointment" id={a.id} refreshKey={a.updated_at} />
        </div>
      )}
    </Modal>
  );
}

/** Freie Zeitfenster aus dem Kalender anzeigen und eines auswählen. */
function SlotPicker({
  current,
  serviceType,
  canNotify,
  onPick,
}: {
  current: string | null;
  /** Leistung der Anfrage: Die freien Zeitfenster sind so lang, wie sie dauert (US-44). */
  serviceType: string;
  canNotify: boolean;
  onPick: (start: string, notify: boolean) => void;
}) {
  const [from, setFrom] = useState(isoDate(new Date()));
  // Bei einer Änderung eines bestehenden Vorschlags standardmäßig informieren
  const [notify, setNotify] = useState(canNotify && current !== null);
  const slots = useApi<TimeSlot[]>(
    `/api/calendar/availability${query({ date_from: from, days: 7, limit: 30, service_type: serviceType })}`,
  );
  const [manual, setManual] = useState(toLocalInput(current));

  return (
    <div className="rounded-lg border border-ink-100 p-4">
      <h3 className="mb-3 text-sm font-semibold text-ink-900">
        {current ? "Zeitfenster ändern" : "Zeitfenster vorschlagen"}
      </h3>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Field label="Freie Termine ab">
          <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
      </div>
      {slots.loading && <Loading />}
      {slots.error && <Alert>{slots.error}</Alert>}
      {slots.data && slots.data.length === 0 && <EmptyState>In den nächsten 7 Tagen ist nichts frei.</EmptyState>}
      {slots.data && slots.data.length > 0 && (
        <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
          {slots.data.map((s) => (
            <Button key={s.start} size="sm" variant="secondary" onClick={() => onPick(s.start, notify)}>
              {s.label}
            </Button>
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-ink-100 pt-3">
        <Field label="Oder Zeitpunkt manuell (Dauer laut Leistung)">
          <input
            type="datetime-local"
            className={inputClass}
            value={manual}
            onChange={(e) => setManual(e.target.value)}
          />
        </Field>
        <Button size="sm" disabled={!manual} onClick={() => onPick(manual, notify)}>
          Übernehmen
        </Button>
      </div>
      {canNotify && (
        <label className="mt-3 flex items-center gap-2 text-xs text-ink-800">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Kunden per E-Mail über den Terminvorschlag informieren
        </label>
      )}
    </div>
  );
}

function AppointmentForm({
  existing,
  onClose,
  onSaved,
}: {
  existing?: Appointment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    customer_name: existing?.customer_name ?? "",
    customer_phone: existing?.customer_phone ?? "",
    customer_email: existing?.customer_email ?? "",
    service_type: existing?.service_type ?? "",
    preferred_period: existing?.preferred_period ?? "",
    notes: existing?.notes ?? "",
    staff_note: existing?.staff_note ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      ...form,
      preferred_period: form.preferred_period || null,
      notes: form.notes || null,
      staff_note: form.staff_note || null,
    };
    try {
      if (existing) await api.patch(`/api/appointments/${existing.id}`, payload);
      else {
        const { staff_note: _ignored, ...createPayload } = payload;
        void _ignored;
        await api.post("/api/appointments", createPayload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <Modal
      title={existing ? `Terminanfrage #${existing.id} bearbeiten` : "Neue Terminanfrage"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="appointment-form">
            Speichern
          </Button>
        </>
      }
    >
      <form id="appointment-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name *">
            <input required className={inputClass} value={form.customer_name} onChange={set("customer_name")} />
          </Field>
          <Field label="Telefonnummer *" hint="mit Vorwahl">
            <input required className={inputClass} value={form.customer_phone} onChange={set("customer_phone")} />
          </Field>
        </div>
        <Field label="E-Mail (optional)" hint="Für Terminbestätigungen per E-Mail">
          <input type="email" className={inputClass} value={form.customer_email} onChange={set("customer_email")} />
        </Field>
        <Field label="Leistung *">
          <input
            required
            className={inputClass}
            placeholder="z. B. Inspektion"
            value={form.service_type}
            onChange={set("service_type")}
          />
        </Field>
        <Field label="Wunschzeitraum">
          <input
            className={inputClass}
            placeholder="z. B. nächste Woche vormittags"
            value={form.preferred_period}
            onChange={set("preferred_period")}
          />
        </Field>
        <Field label="Notizen (Fahrzeug, Problem …)">
          <textarea className={inputClass} rows={2} value={form.notes} onChange={set("notes")} />
        </Field>
        {existing && (
          <Field label="Interne Notiz">
            <textarea className={inputClass} rows={2} value={form.staff_note} onChange={set("staff_note")} />
          </Field>
        )}
        {!existing && (
          <p className="text-xs text-ink-700">Das Zeitfenster wählen Sie nach dem Speichern in der Detailansicht.</p>
        )}
        {error && <Alert>{error}</Alert>}
      </form>
    </Modal>
  );
}
