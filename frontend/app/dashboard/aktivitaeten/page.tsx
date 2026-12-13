"use client";

/**
 * Seite „Aktivitäten“ (US-41, nur Administratoren): wer hat was wann an Terminanfragen und Rückrufwünschen getan –
 * Mitarbeitende, Admins, KI-Assistent, Kunde und System. Daten: `GET /api/activity`, derselbe Verlauf wie im Vorgang.
 * Bewusst ohne Zählung oder Rangliste je Person: Die Seite dient dem Nachvollziehen von Vorgängen (ADR-18).
 */

import Link from "next/link";
import { useState } from "react";

import { Alert, Button, Card, EmptyState, Field, Loading, PageHeader, Table, inputClass } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { query } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { KIND_LABELS, hitHref } from "@/lib/links";
import type { ActivityOverview, User } from "@/lib/types";

const RANGES = [7, 30, 90] as const;

/** Seite „Aktivitäten“ (Aufbau siehe Kopfkommentar). */
export default function ActivityPage() {
  const me = useApi<User>("/api/auth/me");
  const isAdmin = me.data?.role === "admin";
  if (me.loading && !me.data) return <Loading />;
  if (me.data && !isAdmin) {
    return (
      <>
        <PageHeader title="Aktivitäten" />
        <Alert tone="info">
          Diese Seite ist nur für Administratoren. Den Verlauf eines Vorgangs sehen Sie in dessen Detailansicht.
        </Alert>
      </>
    );
  }
  return <ActivityList />;
}

function ActivityList() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [actor, setActor] = useState("");
  const [kind, setKind] = useState("");
  const { data, loading, error } = useApi<ActivityOverview>(
    `/api/activity${query({ days: String(days), actor, entity_type: kind })}`,
  );

  return (
    <>
      <PageHeader
        title="Aktivitäten"
        description="Wer hat wann eine Terminanfrage bestätigt, einen Rückruf erledigt oder einen Vorgang markiert? Neueste zuerst; Einträge werden nach der Löschfrist entfernt."
        actions={
          <div role="group" aria-label="Zeitraum" className="flex gap-1 rounded-xl border border-ink-100 bg-white p-1">
            {RANGES.map((r) => (
              <Button
                key={r}
                size="sm"
                variant={days === r ? "primary" : "ghost"}
                aria-pressed={days === r}
                onClick={() => setDays(r)}
              >
                {r} Tage
              </Button>
            ))}
          </div>
        }
      />
      <Card>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
          <Field label="Person" htmlFor="act-actor">
            <select id="act-actor" className={inputClass} value={actor} onChange={(e) => setActor(e.target.value)}>
              <option value="">Alle</option>
              {(data?.actors ?? []).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Vorgang" htmlFor="act-kind">
            <select id="act-kind" className={inputClass} value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">Alle</option>
              <option value="appointment">Terminanfragen</option>
              <option value="callback">Rückrufwünsche</option>
            </select>
          </Field>
        </div>
        {error && <Alert>{error}</Alert>}
        {loading && !data && <Loading />}
        {data && data.items.length === 0 && <EmptyState>Im gewählten Zeitraum gibt es keine Aktionen.</EmptyState>}
        {data && data.items.length > 0 && (
          <Table head={["Zeitpunkt", "Wer", "Aktion", "Vorgang"]}>
            {data.items.map((i) => (
              <tr key={i.id} className="border-b border-ink-100 align-top last:border-0">
                <td className="whitespace-nowrap px-3 py-2 pl-6 text-ink-700">{formatDateTime(i.created_at)}</td>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-ink-900">{i.actor}</td>
                <td className="px-3 py-2">{i.message}</td>
                <td className="px-3 py-2 pr-6">
                  <span className="block text-xs text-ink-700">{KIND_LABELS[i.entity_type]}</span>
                  {i.entity_label ? (
                    <Link
                      href={hitHref(i.entity_type, i.entity_id)}
                      className="font-medium text-rust-700 hover:underline"
                    >
                      {i.entity_label}
                    </Link>
                  ) : (
                    <span className="text-ink-700">gelöscht</span>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
        {data?.truncated && (
          <p className="mt-3 text-xs text-ink-700">
            Es werden die neuesten {data.items.length} Aktionen gezeigt. Grenzen Sie Zeitraum, Person oder Vorgang ein.
          </p>
        )}
      </Card>
    </>
  );
}
