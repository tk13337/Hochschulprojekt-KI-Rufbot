"use client";

import {
  type ComponentType,
  type ReactNode,
  type SVGProps,
  useState,
} from "react";

import {
  BarList,
  type BarDatum,
  ColumnChart,
  Meter,
  StatusBreakdown,
} from "@/components/charts/BarCharts";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Loading,
  PageHeader,
} from "@/components/ui";
import {
  IconCalendar,
  IconChat,
  IconCheck,
  IconClock,
} from "@/components/ui/icons";
import { useApi } from "@/hooks/useApi";
import { CATEGORY_LABELS } from "@/lib/labels";
import type { ConversationCategory, DashboardAnalytics } from "@/lib/types";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const RANGES = [7, 30, 90] as const;

const WEEKDAY = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** "2026-12-09" -> Achse "9.12.", Tooltip "Mi., 9. Dezember 2026" (ohne Zeitzonen-Verschiebung). */
function dayDatum(iso: string, count: number): BarDatum {
  const [y, m, d] = iso.split("-").map(Number);
  return {
    label: `${d}.${m}.`,
    title: WEEKDAY.format(new Date(y, m - 1, d)),
    value: count,
  };
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) return "–";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min ${s.toString().padStart(2, "0")} s` : `${s} s`;
}

function percent(rate: number | null): string {
  return rate === null ? "–" : `${Math.round(rate * 100)} %`;
}

function Tile({
  label,
  value,
  hint,
  icon: Icon,
  children,
}: {
  label: string;
  value: string;
  hint: ReactNode;
  icon: IconType;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-navy-700">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-chart-700">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-navy-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-navy-700">{hint}</p>
      {children}
    </div>
  );
}

/** Veränderung gegenüber dem gleich langen Zeitraum davor (neutral eingefärbt: mehr Anrufe sind weder gut noch schlecht). */
function Delta({
  current,
  previous,
  days,
}: {
  current: number;
  previous: number;
  days: number;
}) {
  if (previous === 0)
    return (
      <>
        {current
          ? `vorherige ${days} Tage: keine`
          : `in den letzten ${days} Tagen`}
      </>
    );
  const change = Math.round(((current - previous) / previous) * 100);
  const arrow = change > 0 ? "▲" : change < 0 ? "▼" : "■";
  return (
    <>
      <span className="font-semibold text-navy-900">
        <span aria-hidden="true" className="mr-0.5 text-[11px]">
          {arrow}
        </span>
        {change > 0 ? "+" : ""}
        {change} %
      </span>{" "}
      ggü. den {days} Tagen davor ({previous})
    </>
  );
}

export default function StatisticsPage() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const { data, loading, error } = useApi<DashboardAnalytics>(
    `/api/dashboard/analytics?days=${days}`,
  );

  const funnel = data?.appointments;

  return (
    <>
      <PageHeader
        title="Statistik"
        description="Auswertung der Gespräche, Terminanfragen und Rückrufwünsche – live aus der Datenbank berechnet."
        actions={
          <div
            role="group"
            aria-label="Zeitraum"
            className="flex gap-1 rounded-xl border border-navy-100 bg-white p-1"
          >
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

      {error && <Alert>{error}</Alert>}
      {loading && !data && <Loading />}
      {data && (
        <div
          className={
            loading ? "opacity-60 transition-opacity" : "transition-opacity"
          }
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-[1400px]:grid-cols-4">
            <Tile
              label="Gespräche"
              icon={IconChat}
              value={String(data.conversations)}
              hint={
                <Delta
                  current={data.conversations}
                  previous={data.previous_conversations}
                  days={data.days}
                />
              }
            />
            <Tile
              label="Ø Gesprächsdauer"
              icon={IconClock}
              value={formatDuration(data.avg_duration_seconds)}
              hint="beendete Anrufe, ohne Nachträge"
            />
            <Tile
              label="Ohne Rückruf geklärt"
              icon={IconCheck}
              value={percent(data.without_callback_rate)}
              hint="Gespräche ohne Rückrufwunsch"
            >
              {data.without_callback_rate !== null && (
                <Meter
                  value={data.without_callback_rate}
                  label="Anteil ohne Rückrufwunsch"
                />
              )}
            </Tile>
            <Tile
              label="Termine bestätigt"
              icon={IconCalendar}
              value={
                funnel && funnel.requested
                  ? `${funnel.confirmed} von ${funnel.requested}`
                  : "–"
              }
              hint="Terminanfragen im Zeitraum"
            >
              {funnel && funnel.requested > 0 && (
                <Meter
                  value={funnel.confirmed / funnel.requested}
                  label="Anteil bestätigter Terminanfragen"
                />
              )}
            </Tile>
          </div>

          <Card title="Gespräche pro Tag" className="mt-6">
            {data.conversations === 0 ? (
              <EmptyState>
                Im gewählten Zeitraum gab es noch keine Gespräche.
              </EmptyState>
            ) : (
              <ColumnChart
                data={data.calls_per_day.map((d) => dayDatum(d.date, d.count))}
                caption={`Gespräche pro Tag, letzte ${data.days} Tage`}
                valueLabel="Gespräche"
                labelEvery={data.days <= 7 ? 1 : data.days <= 30 ? 5 : 15}
                average={data.conversations / data.days}
                peakLabel={(d) => `Spitze ${d.value}`}
              />
            )}
          </Card>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card title="Anliegen der Anrufer">
              {data.conversations === 0 ? (
                <EmptyState>Noch keine Daten.</EmptyState>
              ) : (
                <BarList
                  data={data.categories.map((c) => ({
                    label:
                      CATEGORY_LABELS[c.key as ConversationCategory] ?? c.key,
                    value: c.count,
                  }))}
                  caption="Gespräche nach Anliegen"
                  valueLabel="Gespräche"
                />
              )}
            </Card>
            <Card title="Uhrzeit der Anrufe">
              {data.conversations === 0 ? (
                <EmptyState>Noch keine Daten.</EmptyState>
              ) : (
                <ColumnChart
                  data={data.calls_per_hour.map((count, h) => ({
                    label: String(h),
                    title: `${h}:00–${h + 1}:00 Uhr`,
                    value: count,
                  }))}
                  caption="Gespräche nach Uhrzeit"
                  valueLabel="Gespräche"
                  labelEvery={3}
                  height={140}
                  peakLabel={(d) => `Stoßzeit ${d.title}`}
                />
              )}
            </Card>
            <Card title="Terminanfragen">
              {!funnel || funnel.requested === 0 ? (
                <EmptyState>
                  Im gewählten Zeitraum gab es keine Terminanfragen.
                </EmptyState>
              ) : (
                <StatusBreakdown
                  parts={[
                    {
                      label: "Bestätigt oder erledigt",
                      value: funnel.confirmed,
                      tone: "good",
                    },
                    {
                      label: "Noch in Bearbeitung",
                      value: funnel.open,
                      tone: "warning",
                    },
                    {
                      label: "Abgelehnt",
                      value: funnel.declined,
                      tone: "critical",
                    },
                    {
                      label: "Vom Kunden abgesagt",
                      value: funnel.cancelled,
                      tone: "neutral",
                    },
                  ]}
                  caption="Terminanfragen nach Ergebnis"
                  valueLabel="Anfragen"
                />
              )}
            </Card>
            <Card title="Gefragteste Leistungen">
              {data.top_services.length === 0 ? (
                <EmptyState>Noch keine Terminanfragen mit Leistung.</EmptyState>
              ) : (
                <BarList
                  data={data.top_services.map((s) => ({
                    label: s.key,
                    value: s.count,
                  }))}
                  caption="Terminanfragen nach Leistung"
                  valueLabel="Anfragen"
                />
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
