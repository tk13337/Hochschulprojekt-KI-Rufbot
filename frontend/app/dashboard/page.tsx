"use client";

import Link from "next/link";

import { Alert, Badge, Card, EmptyState, Loading, PageHeader } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { formatDateTime } from "@/lib/format";
import type { ActivityItem, DashboardStats, IntegrationStatus } from "@/lib/types";

const KIND_LINKS: Record<ActivityItem["kind"], string> = {
  conversation: "/dashboard/gespraeche",
  appointment: "/dashboard/termine",
  callback: "/dashboard/rueckrufe",
};

function StatCard({ label, value, href, accent }: { label: string; value: number; href?: string; accent?: boolean }) {
  const content = (
    <div
      className={`rounded-xl border p-5 shadow-sm transition-colors ${
        accent ? "border-bordeaux-100 bg-bordeaux-50 hover:bg-bordeaux-100" : "border-navy-100 bg-white hover:bg-navy-50"
      }`}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-navy-700">{label}</p>
      <p className={`mt-2 text-3xl font-semibold ${accent ? "text-bordeaux-700" : "text-navy-900"}`}>{value}</p>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

export default function DashboardHome() {
  const stats = useApi<DashboardStats>("/api/dashboard/stats");
  const integrations = useApi<IntegrationStatus>("/api/settings/integrations");

  return (
    <>
      <PageHeader title="Übersicht" description="Alle Kennzahlen werden live aus der Datenbank berechnet." />
      {stats.error && <Alert>{stats.error}</Alert>}
      {stats.loading && <Loading />}
      {stats.data && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            <StatCard label="Gespräche gesamt" value={stats.data.conversations_total} href="/dashboard/gespraeche" />
            <StatCard label="Gespräche heute" value={stats.data.conversations_today} href="/dashboard/gespraeche" />
            <StatCard label="Offene Rückrufe" value={stats.data.callbacks_open} href="/dashboard/rueckrufe" accent />
            <StatCard label="Offene Terminanfragen" value={stats.data.appointments_open} href="/dashboard/termine" accent />
            <StatCard label="Erledigte Anliegen" value={stats.data.resolved_total} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Card title="Aktuelle Aktivitäten" className="lg:col-span-2">
              {stats.data.recent_activity.length === 0 ? (
                <EmptyState>Noch keine Aktivitäten. Starten Sie ein Gespräch über die Sprachdemo.</EmptyState>
              ) : (
                <ul className="divide-y divide-navy-100">
                  {stats.data.recent_activity.map((item) => (
                    <li key={`${item.kind}-${item.id}`}>
                      <Link href={KIND_LINKS[item.kind]} className="flex items-center justify-between gap-3 py-2.5 hover:bg-navy-50">
                        <span className="text-sm text-navy-950">{item.title}</span>
                        <span className="flex shrink-0 items-center gap-3 text-xs text-navy-700">
                          <Badge>{item.status.replace("_", " ")}</Badge>
                          {formatDateTime(item.timestamp)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Systemstatus">
              {integrations.data ? (
                <ul className="space-y-3 text-sm">
                  <li className="flex justify-between gap-2">
                    <span>Sprach-KI ({integrations.data.voice_provider})</span>
                    <Badge tone={integrations.data.voice_configured ? "success" : "warning"}>
                      {integrations.data.voice_configured ? "eingerichtet" : "Zugangsdaten fehlen"}
                    </Badge>
                  </li>
                  <li className="flex justify-between gap-2">
                    <span>Kalender</span>
                    <Badge tone="info">{integrations.data.calendar_provider === "local" ? "Lokaler Kalender" : integrations.data.calendar_provider}</Badge>
                  </li>
                  <li className="flex justify-between gap-2">
                    <span>E-Mail-Benachrichtigung</span>
                    <Badge tone={integrations.data.email_configured ? "success" : "warning"}>
                      {integrations.data.email_configured ? "aktiv (Brevo)" : "Demo-Modus"}
                    </Badge>
                  </li>
                  <li className="flex justify-between gap-2">
                    <span>Telefonnummer</span>
                    <Badge tone={integrations.data.telephony_configured ? "success" : "neutral"}>
                      {integrations.data.telephony_configured ? "aktiv" : "nicht eingerichtet"}
                    </Badge>
                  </li>
                </ul>
              ) : (
                <Loading />
              )}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
