"use client";

/**
 * Markierungen (US-37): alle offenen Terminanfragen, Rückrufwünsche und Gespräche mit einer Markierung
 * an einer Stelle. Aufruf aus der Seitenleiste mit `?m=<markierung>`; ein Klick öffnet den Vorgang
 * auf seiner Listen-Seite. Abgeschlossene markierte Vorgänge stehen darunter gesammelt unter
 * „Abgeschlossen“ – die Seitenleiste zählt sie nicht mit.
 */

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense } from "react";

import { APPOINTMENT_CLOSED, MARKERS } from "@/components/lists/Markers";
import { Alert, Button, Card, EmptyState, Loading, PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { IconFlag } from "@/components/ui/icons";
import { LIVE_REFRESH_MS, useApi } from "@/hooks/useApi";
import { formatDateTime, truncate } from "@/lib/format";
import { MARKER_LABELS } from "@/lib/labels";
import { hitHref } from "@/lib/links";
import type { Appointment, Callback, ConversationListItem, Marker } from "@/lib/types";

type Row = { key: string; href: string; when: string; who: string; what: string; status: ReactNode; closed: boolean };

function Section({
  title,
  rows,
  loading,
  error,
  empty,
  description,
}: {
  title: string;
  rows: Row[] | null;
  loading: boolean;
  error: string | null;
  empty: string;
  description?: string;
}) {
  return (
    <Card title={rows ? `${title} (${rows.length})` : title}>
      {description && <p className="mb-2 text-sm text-ink-700">{description}</p>}
      {error && <Alert>{error}</Alert>}
      {loading && !rows && <Loading />}
      {rows && rows.length === 0 && <EmptyState>{empty}</EmptyState>}
      {rows && rows.length > 0 && (
        <ul className="divide-y divide-ink-100">
          {rows.map((r) => (
            <li key={r.key}>
              <Link href={r.href} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 py-3 hover:bg-ink-50">
                <span className="w-36 shrink-0 text-sm text-ink-700">{formatDateTime(r.when)}</span>
                <span className="min-w-40 font-semibold text-ink-900">{r.who}</span>
                <span className="flex-1 text-sm text-ink-800">{r.what}</span>
                {r.status}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function MarkerOverview() {
  const router = useRouter();
  const param = useSearchParams().get("m");
  const marker = param && param in MARKER_LABELS ? (param as Marker) : null;
  const q = marker ? `?marker=${marker}` : null;
  const appts = useApi<Appointment[]>(q && `/api/appointments${q}`, { refreshMs: LIVE_REFRESH_MS });
  const cbs = useApi<Callback[]>(q && `/api/callbacks${q}`, { refreshMs: LIVE_REFRESH_MS });
  const convs = useApi<ConversationListItem[]>(q && `/api/conversations${q}`, { refreshMs: LIVE_REFRESH_MS });

  // Gleiche Regel wie die Zähler in der Seitenleiste (dashboard_service.marker_counts)
  const apptAll = appts.data?.map<Row>((a) => ({
    key: `a${a.id}`,
    href: hitHref("appointment", a.id),
    when: a.created_at,
    who: a.customer_name,
    what: a.service_type,
    status: <StatusBadge kind="appointment" status={a.status} />,
    closed: APPOINTMENT_CLOSED.has(a.status),
  }));
  const cbAll = cbs.data?.map<Row>((c) => ({
    key: `c${c.id}`,
    href: hitHref("callback", c.id),
    when: c.created_at,
    who: c.name,
    what: truncate(c.reason, 80),
    status: <StatusBadge kind="callback" status={c.status} />,
    closed: c.status === "erledigt",
  }));
  const convAll = convs.data?.map<Row>((c) => ({
    key: `g${c.id}`,
    href: hitHref("conversation", c.id),
    when: c.started_at,
    who: c.caller_name ?? "Unbekannt",
    what: truncate(c.concern ?? c.summary, 80),
    status: <StatusBadge kind="conversation" status={c.status} />,
    closed: c.status === "erledigt",
  }));
  const open = (rows: Row[] | undefined) => rows?.filter((r) => !r.closed) ?? null;
  const allLoaded = apptAll && cbAll && convAll;
  const closedRows = allLoaded
    ? [
        ...apptAll.filter((r) => r.closed).map((r) => ({ ...r, what: `Terminanfrage: ${r.what}` })),
        ...cbAll.filter((r) => r.closed).map((r) => ({ ...r, what: `Rückruf: ${r.what}` })),
        ...convAll.filter((r) => r.closed).map((r) => ({ ...r, what: `Gespräch: ${r.what}` })),
      ].sort((x, y) => y.when.localeCompare(x.when))
    : null;

  return (
    <>
      <PageHeader
        title={marker ? MARKER_LABELS[marker].label : "Markierungen"}
        description="Vorgänge mit dieser Markierung: offene oben, abgeschlossene darunter. Markieren können Sie in den Listen und in der Detailansicht."
      />
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Markierung wählen">
        {MARKERS.map((m) => (
          <Button
            key={m}
            size="sm"
            variant={m === marker ? "primary" : "secondary"}
            aria-pressed={m === marker}
            onClick={() => router.push(`/dashboard/markierungen?m=${m}`)}
          >
            <IconFlag className="mr-1 h-3.5 w-3.5" />
            {MARKER_LABELS[m].label}
          </Button>
        ))}
      </div>
      {!marker ? (
        <Alert tone="info">Bitte wählen Sie oben eine Markierung.</Alert>
      ) : (
        <div className="space-y-6">
          <Section
            title="Terminanfragen"
            rows={open(apptAll)}
            loading={appts.loading}
            error={appts.error}
            empty="Keine offenen Terminanfragen mit dieser Markierung."
          />
          <Section
            title="Rückrufwünsche"
            rows={open(cbAll)}
            loading={cbs.loading}
            error={cbs.error}
            empty="Keine offenen Rückrufwünsche mit dieser Markierung."
          />
          <Section
            title="Gespräche"
            rows={open(convAll)}
            loading={convs.loading}
            error={convs.error}
            empty="Keine offenen Gespräche mit dieser Markierung."
          />
          <Section
            title="Abgeschlossen"
            description="Erledigte, abgelehnte oder abgesagte Vorgänge mit dieser Markierung. Sie zählen nicht in der Seitenleiste."
            rows={closedRows}
            loading={appts.loading || cbs.loading || convs.loading}
            error={null}
            empty="Keine abgeschlossenen Vorgänge mit dieser Markierung."
          />
        </div>
      )}
    </>
  );
}

/** Seite „Markierungen“ (Aufbau siehe Kopfkommentar). */
export default function MarkersPage() {
  return (
    <Suspense fallback={<Loading />}>
      <MarkerOverview />
    </Suspense>
  );
}
