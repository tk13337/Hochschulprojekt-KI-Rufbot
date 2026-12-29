"use client";

/**
 * Übersicht des Dashboards: Kennzahlen (offene Terminanfragen, Rückrufe, Gespräche), die letzten
 * Aktivitäten und der Status der Integrationen (Sprach-KI, E-Mail).
 * Daten: `GET /api/dashboard/stats`, `GET /api/settings/integrations`, `GET /api/auth/me`.
 */

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ComponentType, SVGProps } from "react";

import { CountUp, SplitWords } from "@/components/site/motion";
import { pillGlass, pillPrimary } from "@/components/site/SiteSections";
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
      className={`group relative h-full overflow-hidden rounded-sm border p-6 shadow-sm hover:-translate-y-1.5 hover:shadow-xl motion-reduce:hover:translate-y-0 ${
        highlight && value > 0
          ? "border-rust-700/30 bg-white ring-1 ring-rust-100 hover:border-rust-700/50"
          : "border-ink-100 bg-white hover:border-ink-700/20"
      }`}
    >
      {/* Symbol über der Beschriftung: lange Wörter wie „Terminanfragen“ verdrängen es so nicht aus der Karte */}
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-full transition duration-500 ${
          highlight && value > 0 ? "accent-fill" : "hover-accent-fill bg-ink-50 text-ink-800"
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-4 text-sm font-medium text-ink-700">{label}</p>
      <p
        className={`mt-4 font-display text-5xl font-extrabold leading-none tracking-tight ${highlight && value > 0 ? "text-rust-700" : "text-ink-900"}`}
      >
        <CountUp value={value} />
      </p>
      <p className="mt-2 text-xs text-ink-700">{hint}</p>
      {/* Linie wächst beim Darüberfahren */}
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-1 w-0 bg-linear-to-r from-[#c8b79e] to-[#c8b79e] transition-[width] duration-500 group-hover:w-full"
      />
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
      <div className="brand-surface brand-deep relative mb-8 overflow-hidden rounded-sm bg-ink-950 text-white shadow-xl shadow-black/20">
        <Image
          src="/scenes/nacht.webp"
          alt=""
          fill
          priority
          sizes="(min-width: 1280px) 1150px, 100vw"
          className="ken-burns object-cover opacity-70"
        />
        <div aria-hidden="true" className="photo-tone" />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-ink-950 via-ink-950/75 to-ink-950/10" />
        <div className="relative px-6 pb-10 pt-10 sm:px-10 sm:pb-12 sm:pt-14">
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="flex items-center gap-3 font-display text-xs font-bold uppercase tracking-[0.24em] text-[#d4c4ab]">
                <span aria-hidden="true" className="h-px w-8 bg-linear-to-r from-[#c8b79e] to-[#c8b79e]" />
                Willkommen zurück{firstName ? `, ${firstName}` : ""}
              </p>
              <h1 className="mt-3 font-display text-5xl font-extrabold uppercase leading-[0.9] tracking-tight sm:text-7xl">
                <SplitWords>
                  <span className="accent-text">Übersicht</span>
                </SplitWords>
              </h1>
              <p className="mt-4 max-w-xl text-lg text-white/80">
                {stats.data
                  ? openWork > 0
                    ? `${openWork} ${openWork === 1 ? "Anliegen wartet" : "Anliegen warten"} auf Bearbeitung durch das Team.`
                    : "Alles erledigt – derzeit wartet kein Anliegen auf Bearbeitung."
                  : "Alle Kennzahlen werden live aus der Datenbank berechnet."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/termine" className={`${pillPrimary} px-5 py-3 text-sm tracking-[0.08em]`}>
                <IconInbox className="h-4 w-4" /> Terminanfragen
              </Link>
              <Link href="/" className={`${pillGlass} px-5 py-3 text-sm tracking-[0.08em]`}>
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
                <ul className="dash-stagger -my-2 divide-y divide-ink-100">
                  {stats.data.recent_activity.map((item, i) => {
                    const kind = KIND[item.kind];
                    const status = activityStatus(item);
                    const Icon = kind.icon;
                    return (
                      <li key={`${item.kind}-${item.id}`} style={{ "--i": i } as CSSProperties}>
                        <Link
                          href={kind.href}
                          className="group -mx-3 flex items-center gap-4 rounded-sm px-3 py-3 transition duration-300 hover:bg-ink-50 motion-safe:hover:translate-x-1"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover-accent-fill bg-ink-50 text-ink-800 transition duration-300">
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink-950">{item.title}</span>
                            <span className="block text-xs text-ink-700">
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
                        className="-mx-2 flex items-center gap-3 rounded-sm px-2 py-2 font-medium text-ink-900 hover:bg-ink-50"
                      >
                        <Icon className="h-5 w-5 text-ink-700" />
                        <span className="flex-1">{label}</span>
                        <IconArrowRight className="h-4 w-4 text-ink-700" />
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
    // darf umbrechen: bei schmaler Karte rutscht das Etikett in die nächste Zeile statt über den Rand
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span className="flex min-w-0 items-center gap-2.5 text-ink-900">
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot} ${ok ? "shadow-[0_0_0_3px_rgb(16_185_129/0.15)]" : ""}`}
        />
        {label}
      </span>
      <span className="ml-auto">
        <Badge tone={ok ? "success" : neutral ? "neutral" : "warning"}>{ok ? okText : badText}</Badge>
      </span>
    </li>
  );
}
