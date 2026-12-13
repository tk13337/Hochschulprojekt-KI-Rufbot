"use client";

/**
 * Rückrufwünsche: Liste nach Status, Eingangstag und Markierung (US-37), Bearbeiten im Dialog (mit Verlauf), manuelles
 * Erfassen, CSV-Export und Löschen erledigter Rückrufe (US-28, US-29). „Erledigt“ kann nur ein Admin zurücknehmen (US-41). `?open=<id>` öffnet einen Rückrufwunsch direkt (z. B. aus Suche oder Live-Hinweis).
 */

import { type FormEvent, useCallback, useState } from "react";

import { Alert, Button, Card, EmptyState, Field, Loading, Modal, PageHeader, Table, inputClass } from "@/components/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActivityTimeline } from "@/components/activity/ActivityTimeline";
import { ExportButton } from "@/components/ExportButton";
import { DayFilter } from "@/components/lists/DayFilter";
import { DeleteFinishedButton, DeleteRowButton } from "@/components/lists/DeleteButtons";
import { MarkerBadge, MarkerFilter, MarkerSelect } from "@/components/lists/Markers";
import { OpenFromUrl } from "@/components/search/OpenFromUrl";
import { CustomerLink } from "@/components/search/CustomerLink";
import { CustomerNumber } from "@/components/search/CustomerNumber";
import { LIVE_REFRESH_MS, useApi } from "@/hooks/useApi";
import { ApiError, api, query } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { CALLBACK_STATUS } from "@/lib/labels";
import type { Callback, CallbackStatus, Marker, User } from "@/lib/types";

/** Seite „Rückrufwünsche“ (Aufbau siehe Kopfkommentar). */
export default function CallbacksPage() {
  const [status, setStatus] = useState("");
  const me = useApi<User>("/api/auth/me");
  const isAdmin = me.data?.role === "admin";
  const [day, setDay] = useState("");
  const [marker, setMarker] = useState("");
  const list = useApi<Callback[]>(`/api/callbacks${query({ status, day, marker })}`, { refreshMs: LIVE_REFRESH_MS });
  const finishedIds = (list.data ?? []).filter((c) => c.status === "erledigt").map((c) => c.id);
  const [editing, setEditing] = useState<Callback | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Link aus Suche/Kundenhistorie: Rückruf laden und direkt öffnen
  const openById = useCallback((id: number) => {
    api
      .get<Callback>(`/api/callbacks/${id}`)
      .then(setEditing)
      .catch(() => setError("Der Rückrufwunsch wurde nicht gefunden."));
  }, []);

  async function changeStatus(cb: Callback, next: CallbackStatus) {
    await patch(cb, { status: next });
  }

  async function changeMarker(cb: Callback, next: Marker | null) {
    await patch(cb, { marker: next });
  }

  async function patch(cb: Callback, body: Partial<Callback>) {
    setError(null);
    try {
      await api.patch(`/api/callbacks/${cb.id}`, body);
      await list.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <>
      <PageHeader
        title="Rückrufwünsche"
        description="Vom Bot aufgenommene oder manuell erfasste Rückrufbitten."
        actions={
          <>
            <ExportButton kind="rueckrufe" />
            <Button onClick={() => setEditing("new")}>Rückruf erfassen</Button>
          </>
        }
      />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          {[["", "Alle"], ...Object.entries(CALLBACK_STATUS).map(([k, v]) => [k, v.label])].map(([value, label]) => (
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
          <DayFilter label="Eingegangen am" value={day} onChange={setDay} />
          <DeleteFinishedButton kind="callbacks" ids={finishedIds} finishedText="erledigt" onDone={list.reload} />
        </div>
        {(list.error || error) && <Alert>{list.error ?? error}</Alert>}
        {list.loading && <Loading />}
        {list.data && list.data.length === 0 && (
          <EmptyState>
            {marker
              ? "Keine Rückrufwünsche mit dieser Markierung."
              : day
                ? "An diesem Tag sind keine Rückrufwünsche eingegangen."
                : "Keine Rückrufwünsche."}
          </EmptyState>
        )}
        {list.data && list.data.length > 0 && (
          <Table head={["Eingang", "Name / Telefon", "Grund", "Wunschzeit", "Status", ""]}>
            {list.data.map((cb) => (
              <tr key={cb.id} className="align-top">
                <td className="whitespace-nowrap px-3 py-2">{formatDateTime(cb.created_at)}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {cb.name} <CustomerNumber value={cb.customer_number} /> <MarkerBadge marker={cb.marker} />
                  </div>
                  <a href={`tel:${cb.phone}`} className="text-xs text-rust-700 hover:underline">
                    {cb.phone}
                  </a>
                  <CustomerLink phone={cb.phone} />
                </td>
                <td className="max-w-sm px-3 py-2">
                  {cb.reason}
                  {cb.staff_note && <p className="mt-1 text-xs text-ink-700">Notiz: {cb.staff_note}</p>}
                </td>
                <td className="px-3 py-2 text-ink-700">{cb.preferred_time ?? "–"}</td>
                <td className="px-3 py-2">
                  <div className="mb-1">
                    <StatusBadge kind="callback" status={cb.status} />
                  </div>
                  {cb.status === "erledigt" && !isAdmin ? (
                    // Mitarbeitende können „erledigt“ nicht zurücknehmen; das Backend lehnt es ebenfalls ab
                    <p className="text-xs text-ink-700">Wieder öffnen nur durch Administrator</p>
                  ) : (
                    <select
                      className={`${inputClass} py-1 text-xs`}
                      value={cb.status}
                      onChange={(e) => changeStatus(cb, e.target.value as CallbackStatus)}
                      aria-label={`Status von Rückruf ${cb.id}`}
                    >
                      {Object.entries(CALLBACK_STATUS).map(([v, s]) => (
                        <option key={v} value={v}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="mt-1">
                    <MarkerSelect
                      value={cb.marker}
                      onChange={(m) => changeMarker(cb, m)}
                      label={`Markierung von Rückruf ${cb.id}`}
                      closed={cb.status === "erledigt"}
                    />
                  </div>
                </td>
                <td className="px-3 py-2">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(cb)}>
                    Bearbeiten
                  </Button>
                  {cb.status === "erledigt" && (
                    <DeleteRowButton kind="callbacks" id={cb.id} label={cb.name} onDone={list.reload} />
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <OpenFromUrl onOpen={openById} />
      {editing && (
        <CallbackForm
          existing={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void list.reload();
          }}
        />
      )}
    </>
  );
}

function CallbackForm({
  existing,
  onClose,
  onSaved,
}: {
  existing?: Callback;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    phone: existing?.phone ?? "",
    reason: existing?.reason ?? "",
    preferred_time: existing?.preferred_time ?? "",
    staff_note: existing?.staff_note ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const payload = { ...form, preferred_time: form.preferred_time || null };
      if (existing)
        await api.patch(`/api/callbacks/${existing.id}`, { ...payload, staff_note: form.staff_note || null });
      else {
        const { staff_note: _unused, ...createPayload } = payload;
        void _unused;
        await api.post("/api/callbacks", createPayload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  async function remove() {
    if (!existing || !window.confirm("Rückrufwunsch endgültig löschen?")) return;
    try {
      await api.del(`/api/callbacks/${existing.id}`);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <Modal
      title={existing ? `Rückrufwunsch #${existing.id}` : "Rückruf erfassen"}
      onClose={onClose}
      footer={
        <>
          {existing && (
            <Button variant="danger" onClick={remove}>
              Löschen
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="callback-form">
            Speichern
          </Button>
        </>
      }
    >
      <form id="callback-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name *">
            <input required className={inputClass} value={form.name} onChange={set("name")} />
          </Field>
          <Field label="Telefonnummer *" hint="mit Vorwahl">
            <input required className={inputClass} value={form.phone} onChange={set("phone")} />
          </Field>
        </div>
        <Field label="Grund *">
          <textarea required className={inputClass} rows={2} value={form.reason} onChange={set("reason")} />
        </Field>
        <Field label="Gewünschte Rückrufzeit">
          <input className={inputClass} value={form.preferred_time} onChange={set("preferred_time")} />
        </Field>
        {existing && (
          <Field label="Interne Notiz">
            <textarea className={inputClass} rows={2} value={form.staff_note} onChange={set("staff_note")} />
          </Field>
        )}
        {error && <Alert>{error}</Alert>}
      </form>
      {existing && (
        <div className="mt-5">
          <ActivityTimeline kind="callback" id={existing.id} refreshKey={existing.updated_at} />
        </div>
      )}
    </Modal>
  );
}
