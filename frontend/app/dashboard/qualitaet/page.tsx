"use client";

/**
 * Gesprächsauswertung und KI-Qualitätskontrolle (US-33): Jedes KI-Gespräch wird nach fünf Punkten
 * geprüft (Anliegen erkannt, passende Antwort, Termin korrekt aufgenommen, ohne Mitarbeiter erledigt,
 * Wissensbasis ausreichend). Die Seite zeigt die Ergebnisse im Zeitraum, Fragen ohne Antwort in der
 * Wissensbasis und Gespräche, die geprüft werden sollten. Daten: `GET /api/quality`.
 * Eine Wissenslücke lässt sich direkt schließen (US-40): neuen Eintrag mit der Frage anlegen oder die Frage
 * als Suchwort an einen bestehenden Eintrag hängen; „Wird jetzt beantwortet“ zeigt, dass die Suche sie findet.
 */

import Link from "next/link";
import { type ComponentType, type ReactNode, type SVGProps, useState } from "react";

import { Meter } from "@/components/charts/BarCharts";
import { AddKeywordDialog } from "@/components/quality/AddKeywordDialog";
import { RESULT_STYLE } from "@/components/quality/QualityChecks";
import { Alert, Badge, Button, Card, EmptyState, Loading, PageHeader, Table } from "@/components/ui";
import { IconBook, IconChat, IconCheck, IconUser } from "@/components/ui/icons";
import { useApi } from "@/hooks/useApi";
import { formatDateTime } from "@/lib/format";
import { hitHref } from "@/lib/links";
import type { QualityOverview } from "@/lib/types";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const RANGES = [7, 30, 90] as const;

/** Farben der Ergebnisse im Balken; Bedeutung steht zusätzlich als Text daneben. */
const SEGMENTS = [
  { key: "ok", className: "bg-status-good" },
  { key: "hinweis", className: "bg-status-warning" },
  { key: "problem", className: "bg-status-critical" },
] as const;

function percent(part: number, total: number): string {
  return total ? `${Math.round((part / total) * 100)} %` : "–";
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
    <div className="rounded-lg border border-ink-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-700">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink-50 text-chart-700">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-ink-900">{value}</p>
      <p className="mt-1 text-xs text-ink-700">{hint}</p>
      {children}
    </div>
  );
}

/** Ein Prüfpunkt: segmentierter Balken (erfüllt / Hinweis / Problem) mit beschrifteten Zahlen. */
function CheckRow({ check }: { check: QualityOverview["checks"][number] }) {
  const total = check.ok + check.hinweis + check.problem;
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <span className="font-medium text-ink-900">{check.label}</span>
        <span className="flex flex-wrap gap-x-3 text-xs tabular-nums text-ink-700">
          {SEGMENTS.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-[3px] ${s.className}`} />
              <span className="font-semibold text-ink-900">{check[s.key]}</span> {RESULT_STYLE[s.key].label}
            </span>
          ))}
        </span>
      </div>
      {total === 0 ? (
        <p className="mt-1.5 text-xs text-ink-700">Kam im Zeitraum nicht vor.</p>
      ) : (
        <div
          role="img"
          aria-label={`${check.label}: ${check.ok} erfüllt, ${check.hinweis} Hinweis, ${check.problem} Problem`}
          className="mt-2 flex h-2.5 gap-[2px]"
        >
          {SEGMENTS.filter((s) => check[s.key] > 0).map((s) => (
            <div
              key={s.key}
              title={`${RESULT_STYLE[s.key].label}: ${check[s.key]} (${percent(check[s.key], total)})`}
              className={`h-full rounded-full ${s.className}`}
              style={{ flexGrow: check[s.key], flexBasis: 0 }}
            />
          ))}
        </div>
      )}
    </li>
  );
}

/** Seite „KI-Qualität“ (Aufbau siehe Kopfkommentar). */
export default function QualityPage() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const { data, loading, error, reload } = useApi<QualityOverview>(`/api/quality?days=${days}`);
  // Frage, die gerade als Suchwort an einen Eintrag gehängt wird
  const [keywordFor, setKeywordFor] = useState<string | null>(null);

  return (
    <>
      <PageHeader
        title="KI-Qualität"
        description="Nach jedem KI-Gespräch prüft das System automatisch: Anliegen erkannt? Passende Antwort? Termin korrekt aufgenommen? Musste ein Mitarbeiter übernehmen? Reichte die Wissensbasis?"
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

      {error && <Alert>{error}</Alert>}
      {loading && !data && <Loading />}
      {data && data.evaluated === 0 && (
        <Card>
          <EmptyState>
            Im gewählten Zeitraum gibt es noch keine bewerteten KI-Gespräche. Manuell erfasste Gespräche werden nicht
            bewertet.
          </EmptyState>
        </Card>
      )}
      {data && data.evaluated > 0 && (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-[1400px]:grid-cols-4">
            <Tile
              label="Bewertete KI-Gespräche"
              icon={IconChat}
              value={String(data.evaluated)}
              hint={`letzte ${data.days} Tage`}
            />
            <Tile
              label="Ohne Beanstandung"
              icon={IconCheck}
              value={percent(data.good, data.evaluated)}
              hint={`${data.good} von ${data.evaluated} Gesprächen`}
            >
              <Meter value={data.good / data.evaluated} label="Anteil Gespräche ohne Beanstandung" />
            </Tile>
            <Tile
              label="Mitarbeiter musste übernehmen"
              icon={IconUser}
              value={percent(data.handover, data.evaluated)}
              hint={`${data.handover} Gespräche mit Rückruf, Terminbestätigung o. Ä.`}
            >
              <Meter value={data.handover / data.evaluated} label="Anteil Gespräche mit Übernahme" />
            </Tile>
            <Tile
              label="Fragen ohne Antwort"
              icon={IconBook}
              value={String(data.knowledge_gaps.reduce((n, g) => n + g.count, 0))}
              hint={
                data.knowledge_gaps.length === 1
                  ? "1 Frage fehlt in der Wissensbasis"
                  : `${data.knowledge_gaps.length} verschiedene Fragen fehlen in der Wissensbasis`
              }
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card title="Prüfpunkte">
              <ul className="divide-y divide-ink-100">
                {data.checks.map((c) => (
                  <CheckRow key={c.key} check={c} />
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-700">
                „Hinweis“ ist kein Fehler: z. B. muss eine Terminanfrage noch bestätigt werden oder die KI hat eine
                Angabe erst im zweiten Versuch richtig aufgenommen.
              </p>
            </Card>

            <Card
              title="Lücken in der Wissensbasis"
              actions={
                <Link href="/dashboard/wissensbasis" className="text-sm font-semibold text-rust-700 hover:underline">
                  Zur Wissensbasis →
                </Link>
              }
            >
              {data.knowledge_gaps.length === 0 ? (
                <EmptyState>Alle Fragen der Anrufer konnten aus der Wissensbasis beantwortet werden.</EmptyState>
              ) : (
                <ul className="divide-y divide-ink-100">
                  {data.knowledge_gaps.map((g) => (
                    <li key={g.query} className="flex items-start gap-3 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-ink-900">„{g.query}“</span>
                        <span className="block text-xs text-ink-700">
                          {g.count}× gefragt · zuletzt {formatDateTime(g.last_asked)}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm">
                        {g.answered_now ? (
                          <Badge tone="success">Wird jetzt beantwortet</Badge>
                        ) : (
                          <>
                            <Link
                              href={`/dashboard/wissensbasis?neu=${encodeURIComponent(g.query)}`}
                              className="font-medium text-rust-700 hover:underline"
                            >
                              Eintrag anlegen
                            </Link>
                            <button
                              type="button"
                              className="font-medium text-rust-700 hover:underline"
                              onClick={() => setKeywordFor(g.query)}
                            >
                              Als Suchwort ergänzen
                            </button>
                          </>
                        )}
                        <Link
                          href={hitHref("conversation", g.conversation_id)}
                          className="font-medium text-rust-700 hover:underline"
                        >
                          Gespräch
                        </Link>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card title="Gespräche zur Prüfung" className="mt-6">
            {data.flagged.length === 0 ? (
              <EmptyState>Keine Gespräche mit Problemen im Zeitraum.</EmptyState>
            ) : (
              <Table head={["Beginn", "Anrufer / Anliegen", "Problem", ""]}>
                {data.flagged.map((f) => (
                  <tr key={f.conversation_id} className="align-top">
                    <td className="whitespace-nowrap px-3 py-2">{formatDateTime(f.started_at)}</td>
                    <td className="px-3 py-2">
                      <div className="text-ink-900">{f.caller_name ?? "Unbekannt"}</div>
                      <div className="text-xs text-ink-700">{f.concern ?? "kein Anliegen dokumentiert"}</div>
                    </td>
                    <td className="px-3 py-2">
                      <ul className="space-y-0.5">
                        {f.problems.map((p) => (
                          <li key={p} className="text-rust-700">
                            <span aria-hidden="true">✕ </span>
                            {p}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <Link
                        href={hitHref("conversation", f.conversation_id)}
                        className="text-sm font-medium text-rust-700 hover:underline"
                      >
                        Öffnen
                      </Link>
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
      )}
      {keywordFor !== null && (
        <AddKeywordDialog
          question={keywordFor}
          onClose={() => setKeywordFor(null)}
          onDone={() => {
            setKeywordFor(null);
            void reload();
          }}
        />
      )}
    </>
  );
}
