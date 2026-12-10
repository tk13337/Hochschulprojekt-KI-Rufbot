"use client";

/**
 * Übersicht des Dashboards: Kennzahlen (offene Terminanfragen, Rückrufe, Gespräche), die letzten
 * Aktivitäten und der Status der Integrationen (Sprach-KI, E-Mail).
 * Daten: `GET /api/dashboard/stats`, `GET /api/settings/integrations`, `GET /api/auth/me`.
 */

import Link from "next/link";
import type { ComponentType, SVGProps } from "react";

import { Alert, Badge, Card, EmptyState, Loading } from "@/components/ui";
import {
  IconArrowRight,
  IconBook,
  IconCalendar,
  IconChat,
  IconCheck,
  IconExternal,
  IconInbox,
  IconPhoneBack,
  IconTrend,
} from "@/components/ui/icons";
import { LIVE_REFRESH_MS, useApi } from "@/hooks/useApi";
import { formatDateTime } from "@/lib/format";
import { APPOINTMENT_STATUS, CALLBACK_STATUS, CONVERSATION_STATUS, type Tone } from "@/lib/labels";
import type { ActivityItem, DashboardStats, IntegrationStatus, User } from "@/lib/types";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const KIND: Record<ActivityItem["kind"], { href: string; label: string; icon: IconType }> = {
  conversation: { href: "/dashboard/gespraeche", label: "Gespräch", icon: IconChat },
  appointment: { href: "/dashboard/termine", label: "Terminanfrage", icon: IconInbox },
  callback: { href: "/dashboard/rueckrufe", label: "Rückruf", icon: IconPhoneBack },
};

/** Deutsches Label + Farbe für den Status einer Aktivität (je nach Art). */
function activityStatus(item: ActivityItem): { label: string; tone: Tone } {
  const maps: Record<ActivityItem["kind"], Record<string, { label: string; tone: Tone }>> = {
    conversation: CONVERSATION_STATUS,
    appointment: APPOINTMENT_STATUS,
    callback: CALLBACK_STATUS,
  };
  return maps[item.kind][item.status] ?? { label: item.status.replace("_", " "), tone: "neutral" };
}

function StatCard({
  label,
  value,
  hint,
  href,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: number;
  hint: string;
  href?: string;
  icon: IconType;
  highlight?: boolean;
}) {
  const content = (
    <div
      className={`group h-full rounded-2xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        highlight && value > 0 ? "border-bordeaux-100 bg-white ring-1 ring-bordeaux-100" : "border-navy-100 bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-navy-700">{label}</p>
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            highlight && value > 0 ? "bg-bordeaux-50 text-bordeaux-700" : "bg-navy-50 text-navy-800"
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p
        className={`mt-3 font-display text-4xl font-extrabold tracking-tight ${highlight && value > 0 ? "text-bordeaux-700" : "text-navy-900"}`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-navy-700">{hint}</p>
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {content}
    </Link>
  ) : (
    content
  );
}

/** Startseite des Dashboards mit Kennzahlen und letzten Aktivitäten. */
export default function DashboardHome() {
  const stats = useApi<DashboardStats>("/api/dashboard/stats", { refreshMs: LIVE_REFRESH_MS });
  const integrations = useApi<IntegrationStatus>("/api/settings/integrations");
  const me = useApi<User>("/api/auth/me");

  const firstName = me.data?.full_name.split(" ")[0];
  const openWork = stats.data ? stats.data.callbacks_open + stats.data.appointments_open : 0;

  return (
    <>
      <div className="brand-surface mb-8 overflow-hidden rounded-3xl bg-navy-900 text-white shadow-xl shadow-navy-900/20">
        <div className="relative px-6 py-8 sm:px-10">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-bordeaux-700/40 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:40px_40px]"
          />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-sm text-navy-100">Willkommen zurück{firstName ? `, ${firstName}` : ""}</p>
              <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Übersicht</h1>
              <p className="mt-2 max-w-xl text-navy-100">
                {stats.data
                  ? openWork > 0
                    ? `${openWork} ${openWork === 1 ? "Anliegen wartet" : "Anliegen warten"} auf Bearbeitung durch das Team.`
                    : "Alles erledigt – derzeit wartet kein Anliegen auf Bearbeitung."
                  : "Alle Kennzahlen werden live aus der Datenbank berechnet."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/termine"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 shadow-sm hover:bg-navy-50"
              >
                <IconInbox className="h-4 w-4" /> Terminanfragen
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                <IconExternal className="h-4 w-4" /> Zur Webseite
              </Link>
            </div>
          </div>
        </div>
      </div>

      {stats.error && <Alert>{stats.error}</Alert>}
      {stats.loading && <Loading />}
      {stats.data && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
            <StatCard
              label="Offene Terminanfragen"
              value={stats.data.appointments_open}
              hint="inkl. Änderungswünsche"
              href="/dashboard/termine"
              icon={IconInbox}
              highlight
            />
            <StatCard
              label="Offene Rückrufe"
              value={stats.data.callbacks_open}
              hint="noch nicht erledigt"
              href="/dashboard/rueckrufe"
              icon={IconPhoneBack}
              highlight
            />
            <StatCard
              label="Gespräche heute"
              value={stats.data.conversations_today}
              hint="mit dem KI-Assistenten"
              href="/dashboard/gespraeche"
              icon={IconChat}
            />
            <StatCard
              label="Gespräche gesamt"
              value={stats.data.conversations_total}
              hint="seit Inbetriebnahme"
              href="/dashboard/gespraeche"
              icon={IconTrend}
            />
            <StatCard
              label="Erledigte Anliegen"
              value={stats.data.resolved_total}
              hint="Gespräche, Termine, Rückrufe"
              icon={IconCheck}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card title="Aktuelle Aktivitäten" className="xl:col-span-2">
              {stats.data.recent_activity.length === 0 ? (
                <EmptyState>
                  Noch keine Aktivitäten. Starten Sie ein Gespräch über den Hörer-Button auf der Webseite.
                </EmptyState>
              ) : (
                <ul className="-my-2 divide-y divide-navy-100">
                  {stats.data.recent_activity.map((item) => {
                    const kind = KIND[item.kind];
                    const status = activityStatus(item);
                    const Icon = kind.icon;
                    return (
                      <li key={`${item.kind}-${item.id}`}>
                        <Link
                          href={kind.href}
                          className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-navy-50"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-navy-950">{item.title}</span>
                            <span className="block text-xs text-navy-700">
                              {kind.label} · {formatDateTime(item.timestamp)}
                            </span>
                            {/* auf dem Handy steht der Status unter dem Titel, damit der Titel Platz hat */}
                            <span className="mt-1.5 block sm:hidden">
                              <Badge tone={status.tone}>{status.label}</Badge>
                            </span>
                          </span>
                          <span className="hidden shrink-0 sm:block">
                            <Badge tone={status.tone}>{status.label}</Badge>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-1 xl:content-start">
              <Card title="Systemstatus">
                {integrations.data ? (
                  <ul className="space-y-3 text-sm">
                    <StatusRow
                      label={`Sprach-KI (${integrations.data.voice_provider})`}
                      ok={integrations.data.voice_configured}
                      okText="eingerichtet"
                      badText="Zugangsdaten fehlen"
                    />
                    <StatusRow
                      label="E-Mail-Benachrichtigung"
                      ok={integrations.data.email_configured}
                      okText="aktiv (Brevo)"
                      badText="nur simuliert"
                    />
                    <StatusRow
                      label="Kalender"
                      ok
                      okText={
                        integrations.data.calendar_provider === "local" ? "lokal" : integrations.data.calendar_provider
                      }
                      badText=""
                    />
                    <StatusRow
                      label="Telefonnummer"
                      ok={integrations.data.telephony_configured}
                      okText="aktiv"
                      badText="nicht eingerichtet"
                      neutral
                    />
                  </ul>
                ) : (
                  <Loading />
                )}
              </Card>
              <Card title="Schnellzugriff">
                <ul className="-my-1 space-y-1 text-sm">
                  {[
                    { href: "/dashboard/kalender", label: "Kalender & Sperrzeiten", icon: IconCalendar },
                    { href: "/dashboard/wissensbasis", label: "Wissensbasis pflegen", icon: IconBook },
                  ].map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 font-medium text-navy-900 hover:bg-navy-50"
                      >
                        <Icon className="h-5 w-5 text-navy-700" />
                        <span className="flex-1">{label}</span>
                        <IconArrowRight className="h-4 w-4 text-navy-700" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function StatusRow({
  label,
  ok,
  okText,
  badText,
  neutral = false,
}: {
  label: string;
  ok: boolean;
  okText: string;
  badText: string;
  neutral?: boolean;
}) {
  const dot = ok ? "bg-emerald-500" : neutral ? "bg-slate-300" : "bg-amber-500";
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2.5 text-navy-900">
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 rounded-full ${dot} ${ok ? "shadow-[0_0_0_3px_rgb(16_185_129/0.15)]" : ""}`}
        />
        {label}
      </span>
      <Badge tone={ok ? "success" : neutral ? "neutral" : "warning"}>{ok ? okText : badText}</Badge>
    </li>
  );
}
