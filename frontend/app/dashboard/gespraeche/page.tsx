"use client";

/**
 * Gespräche: Liste mit Filtern (auch nach Tag und Markierung, US-37) und Suche, Detailansicht mit Zusammenfassung und Verlauf,
 * manuelles Erfassen von Telefonaten, CSV-Export und Löschen erledigter Gespräche (US-28, US-29). `?open=<id>` öffnet ein Gespräch direkt.
 */

import { type FormEvent, useState } from "react";

import {
  Alert,
  Badge,
  Button,
  Card,
  DetailRow,
  EmptyState,
  Field,
  Loading,
  Modal,
  PageHeader,
  Table,
  inputClass,
} from "@/components/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ExportButton } from "@/components/ExportButton";
import { DayFilter } from "@/components/lists/DayFilter";
import { DeleteFinishedButton, DeleteRowButton } from "@/components/lists/DeleteButtons";
import { MarkerBadge, MarkerFilter, MarkerSelect } from "@/components/lists/Markers";
import { OpenFromUrl } from "@/components/search/OpenFromUrl";
import { CustomerLink } from "@/components/search/CustomerLink";
import { CustomerNumber } from "@/components/search/CustomerNumber";
import { QualityChecks } from "@/components/quality/QualityChecks";
import { LIVE_REFRESH_MS, useApi } from "@/hooks/useApi";
import { ApiError, api, query } from "@/lib/api";
import { formatDate, formatDateTime, formatSlot, formatTime, truncate } from "@/lib/format";
import { CATEGORY_LABELS, CHANNEL_LABELS, CONVERSATION_STATUS } from "@/lib/labels";
import type { Conversation, ConversationCategory, ConversationListItem, ConversationStatus, Marker } from "@/lib/types";

/** Seite „Gespräche“ (Aufbau siehe Kopfkommentar). */
export default function ConversationsPage() {
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [day, setDay] = useState("");
  const [marker, setMarker] = useState("");
  const list = useApi<ConversationListItem[]>(
    `/api/conversations${query({ category, status, q: search, day, marker })}`,
    {
      refreshMs: LIVE_REFRESH_MS,
    },
  );
  const finishedIds = (list.data ?? []).filter((c) => c.status === "erledigt").map((c) => c.id);
  const [openId, setOpenId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader
        title="Gespräche"
        description="Dokumentation aller Anrufe und Sprachgespräche mit Zusammenfassung."
        actions={
          <>
            <ExportButton kind="gespraeche" />
            <Button onClick={() => setCreating(true)}>Gespräch manuell erfassen</Button>
          </>
        }
      />
      <Card>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <input
            className={inputClass}
            placeholder="Suche: Name, Telefon, Anliegen …"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Gespräche durchsuchen"
          />
          <select
            className={inputClass}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Kategorie"
          >
            <option value="">Alle Kategorien</option>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">Alle Status</option>
            {Object.entries(CONVERSATION_STATUS).map(([value, s]) => (
              <option key={value} value={value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-4">
          <MarkerFilter value={marker} onChange={setMarker} />
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <DayFilter label="Datum" value={day} onChange={setDay} />
          <DeleteFinishedButton kind="conversations" ids={finishedIds} finishedText="erledigt" onDone={list.reload} />
        </div>
        {list.error && <Alert>{list.error}</Alert>}
        {list.loading && <Loading />}
        {list.data && list.data.length === 0 && <EmptyState>Keine Gespräche gefunden.</EmptyState>}
        {list.data && list.data.length > 0 && (
          <Table
            head={["Datum", "Uhrzeit", "Anrufer / Telefon", "Anliegen", "Kategorie", "Zusammenfassung", "Status", ""]}
          >
            {list.data.map((c) => (
              <tr key={c.id} className="cursor-pointer hover:bg-ink-50" onClick={() => setOpenId(c.id)}>
                <td className="whitespace-nowrap px-3 py-2">{formatDate(c.started_at)}</td>
                <td className="px-3 py-2">{formatTime(c.started_at)}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {c.caller_name ?? "Unbekannt"} <CustomerNumber value={c.customer_number} />
                  </div>
                  <div className="text-xs text-ink-700">{c.caller_phone ?? "keine Nummer"}</div>
                </td>
                <td className="px-3 py-2">{truncate(c.concern, 50)}</td>
                <td className="px-3 py-2">
                  <Badge tone="info">{CATEGORY_LABELS[c.category]}</Badge>
                </td>
                <td className="max-w-xs px-3 py-2 text-ink-700">{truncate(c.summary, 70)}</td>
                <td className="px-3 py-2">
                  <StatusBadge kind="conversation" status={c.status} />
                  {c.marker && (
                    <div className="mt-1">
                      <MarkerBadge marker={c.marker} />
                    </div>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  {c.status === "erledigt" && (
                    <DeleteRowButton
                      kind="conversations"
                      id={c.id}
                      label={c.caller_name ?? `#${c.id}`}
                      onDone={list.reload}
                    />
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <OpenFromUrl onOpen={setOpenId} />
      {openId !== null && <ConversationDetail id={openId} onClose={() => setOpenId(null)} onChanged={list.reload} />}
      {creating && (
        <CreateConversation
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            void list.reload();
          }}
        />
      )}
    </>
  );
}

function ConversationDetail({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const detail = useApi<Conversation>(`/api/conversations/${id}`);
  const [error, setError] = useState<string | null>(null);
  const c = detail.data;

  async function setStatus(status: ConversationStatus) {
    await patch({ status });
  }

  async function patch(body: { status?: ConversationStatus; marker?: Marker | null }) {
    setError(null);
    try {
      await api.patch(`/api/conversations/${id}`, body);
      await detail.reload();
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  async function remove() {
    if (!window.confirm("Gespräch endgültig löschen? Verknüpfte Termin- und Rückrufanfragen bleiben erhalten.")) return;
    try {
      await api.del(`/api/conversations/${id}`);
      onChanged();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <Modal
      title={`Gespräch #${id}`}
      onClose={onClose}
      wide
      footer={
        c && (
          <>
            <Button variant="danger" onClick={remove}>
              Löschen
            </Button>
            {c.status !== "erledigt" ? (
              <Button onClick={() => setStatus("erledigt")}>Als erledigt markieren</Button>
            ) : (
              <Button variant="secondary" onClick={() => setStatus("offen")}>
                Wieder öffnen
              </Button>
            )}
          </>
        )
      }
    >
      {detail.loading && <Loading />}
      {(detail.error || error) && <Alert>{detail.error ?? error}</Alert>}
      {c && (
        <dl className="divide-y divide-ink-100">
          <DetailRow label="Beginn">{formatDateTime(c.started_at)}</DetailRow>
          <DetailRow label="Ende">{formatDateTime(c.ended_at)}</DetailRow>
          <DetailRow label="Kanal">{CHANNEL_LABELS[c.channel]}</DetailRow>
          <DetailRow label="Status">
            <StatusBadge kind="conversation" status={c.status} />
          </DetailRow>
          <DetailRow label="Kategorie">{CATEGORY_LABELS[c.category]}</DetailRow>
          <DetailRow label="Markierung">
            <div className="w-56">
              <MarkerSelect
                value={c.marker}
                onChange={(m) => patch({ marker: m })}
                label="Markierung des Gesprächs"
                closed={c.status === "erledigt"}
              />
            </div>
          </DetailRow>
          <DetailRow label="Anrufer">{c.caller_name ?? "–"}</DetailRow>
          {c.customer_number && (
            <DetailRow label="Kundennummer">
              <CustomerNumber value={c.customer_number} />
            </DetailRow>
          )}
          <DetailRow label="Telefon">
            {c.caller_phone ?? "–"}
            <CustomerLink phone={c.caller_phone} />
          </DetailRow>
          <DetailRow label="Anliegen">{c.concern ?? "–"}</DetailRow>
          <DetailRow label="Zusammenfassung">
            <span className="whitespace-pre-line">{c.summary ?? "Keine Zusammenfassung gespeichert."}</span>
          </DetailRow>
          <DetailRow label="Nächste Schritte">{c.next_steps ?? "–"}</DetailRow>
          {c.quality && (
            <DetailRow label="Qualitätsprüfung">
              <QualityChecks quality={c.quality} />
            </DetailRow>
          )}
          <DetailRow label="Terminanfragen">
            {c.appointment_requests.length === 0
              ? "–"
              : c.appointment_requests.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center gap-2">
                    #{a.id} {a.service_type} · {formatSlot(a.requested_start, a.requested_end)}
                    <StatusBadge kind="appointment" status={a.status} />
                  </div>
                ))}
          </DetailRow>
          <DetailRow label="Rückrufwünsche">
            {c.callback_requests.length === 0
              ? "–"
              : c.callback_requests.map((cb) => (
                  <div key={cb.id} className="flex flex-wrap items-center gap-2">
                    #{cb.id} {truncate(cb.reason, 60)} <StatusBadge kind="callback" status={cb.status} />
                  </div>
                ))}
          </DetailRow>
          <DetailRow label="Gesprächsverlauf">
            {c.transcript ? (
              <span className="whitespace-pre-line">{c.transcript}</span>
            ) : (
              <span className="text-ink-700">Nicht gespeichert (Datensparsamkeit – siehe Einstellungen).</span>
            )}
          </DetailRow>
        </dl>
      )}
    </Modal>
  );
}

function CreateConversation({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    category: "sonstiges" as ConversationCategory,
    caller_name: "",
    caller_phone: "",
    concern: "",
    summary: "",
    next_steps: "",
  });
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post("/api/conversations", {
        ...form,
        channel: "manuell",
        caller_phone: form.caller_phone || null,
        caller_name: form.caller_name || null,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <Modal
      title="Gespräch manuell erfassen"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="create-conversation">
            Speichern
          </Button>
        </>
      }
    >
      <form id="create-conversation" onSubmit={submit} className="space-y-3">
        <Field label="Kategorie">
          <select className={inputClass} value={form.category} onChange={set("category")}>
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name des Anrufers">
            <input className={inputClass} value={form.caller_name} onChange={set("caller_name")} />
          </Field>
          <Field label="Telefonnummer" hint="mit Vorwahl, z. B. 0461 123456">
            <input className={inputClass} value={form.caller_phone} onChange={set("caller_phone")} />
          </Field>
        </div>
        <Field label="Anliegen">
          <input className={inputClass} value={form.concern} onChange={set("concern")} />
        </Field>
        <Field label="Zusammenfassung">
          <textarea className={inputClass} rows={3} value={form.summary} onChange={set("summary")} />
        </Field>
        <Field label="Nächste Schritte">
          <input className={inputClass} value={form.next_steps} onChange={set("next_steps")} />
        </Field>
        {error && <Alert>{error}</Alert>}
      </form>
    </Modal>
  );
}
