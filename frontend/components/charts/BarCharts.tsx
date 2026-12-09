"use client";

/**
 * Diagramme für die Statistik-Seite, ohne Fremdbibliothek.
 *
 * Gestaltungsregeln (siehe Farb-Tokens `chart-*` / `status-*` in globals.css):
 * - Mengen in einem Blauton (`chart-500`), Hervorhebung in der dunkleren Stufe (`chart-700`).
 * - Statusfarben (grün/gelb/rot/grau) nur für Zustände und immer mit Beschriftung.
 * - Säulen mit 4 px abgerundeten Enden und 2 px Abstand, dezente Gitterlinien,
 *   Tooltip beim Überfahren, wenige direkte Beschriftungen (Spitzenwert, Durchschnitt).
 * - Zu jedem Diagramm gibt es eine ausklappbare Tabelle mit denselben Werten.
 */

import { useState } from "react";

export interface BarDatum {
  label: string; // Achsenbeschriftung / Tooltip-Titel
  value: number;
  title?: string; // ausführlicher Tooltip-Titel (z. B. vollständiges Datum)
}

const fmt = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

function share(value: number, total: number): string {
  return total ? `${Math.round((value / total) * 100)} %` : "–";
}

function DataTable({
  data,
  caption,
  valueLabel,
}: {
  data: BarDatum[];
  caption: string;
  valueLabel: string;
}) {
  return (
    <details className="mt-4 text-xs text-navy-700">
      <summary className="cursor-pointer select-none hover:text-navy-900">
        Als Tabelle anzeigen
      </summary>
      <table className="mt-2 w-full">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-left">
            <th className="py-1 font-semibold">Eintrag</th>
            <th className="py-1 text-right font-semibold">{valueLabel}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.title ?? d.label} className="border-t border-navy-100">
              <td className="py-1">{d.title ?? d.label}</td>
              <td className="py-1 text-right tabular-nums">{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Rundet den Achsen-Höchstwert auf eine „schöne“ Zahl (1, 2, 5, 10, 20, …). */
function niceMax(value: number): number {
  if (value <= 4) return Math.max(1, value);
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const steps = [1, 2, 2.5, 5, 10];
  return steps.map((s) => s * magnitude).find((s) => s >= value) ?? value;
}

/**
 * Senkrechte Säulen, z. B. Gespräche pro Tag oder pro Stunde.
 * `average` zeichnet eine gestrichelte Durchschnittslinie, `peakLabel` beschriftet den Höchstwert.
 */
export function ColumnChart({
  data,
  caption,
  valueLabel,
  labelEvery = 1,
  height = 180,
  average,
  peakLabel,
}: {
  data: BarDatum[];
  caption: string;
  valueLabel: string;
  labelEvery?: number;
  height?: number;
  average?: number;
  peakLabel?: (d: BarDatum) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const peak = Math.max(0, ...data.map((d) => d.value));
  const max = niceMax(peak);
  const peakIndex = peak > 0 ? data.findIndex((d) => d.value === peak) : -1;
  const active = hover !== null ? data[hover] : null;
  const pos = (v: number) => `${100 - (v / max) * 100}%`;
  // Mittellinie nur bei ganzzahliger Hälfte (keine „halben Gespräche“ an der Achse)
  const ticks = max >= 2 && max % 2 === 0 ? [max, max / 2, 0] : [max, 0];
  // Spitzen-Beschriftung am Rand nicht über die Karte hinausragen lassen
  const peakPos = peakIndex >= 0 ? (peakIndex + 0.5) / data.length : 0.5;
  const peakAlign = peakPos > 0.8 ? "-translate-x-full" : peakPos < 0.2 ? "" : "-translate-x-1/2";

  return (
    <figure>
      <div className="flex gap-2" style={{ paddingTop: peakLabel ? 22 : 8 }}>
        {/* Achse links */}
        <div
          aria-hidden="true"
          className="relative w-7 shrink-0 text-right text-xs tabular-nums text-navy-700"
          style={{ height }}
        >
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: pos(t) }}
            >
              {fmt.format(t)}
            </span>
          ))}
        </div>
        <div className="relative flex-1" style={{ height }}>
          {ticks.slice(0, -1).map((t) => (
            <div
              key={t}
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-navy-100"
              style={{ top: pos(t) }}
            />
          ))}
          <div
            role="img"
            aria-label={`${caption}. Höchstwert ${peak} ${valueLabel}.`}
            className="absolute inset-0 flex items-end gap-[2px] border-b border-navy-700/25"
            onMouseLeave={() => setHover(null)}
          >
            {data.map((d, i) => (
              <div
                key={d.title ?? d.label}
                className="relative flex h-full flex-1 cursor-default items-end"
                onMouseEnter={() => setHover(i)}
              >
                {/* Hover-Fläche über die ganze Höhe, Säule darin */}
                <div
                  className={`absolute inset-0 rounded-md transition-colors ${hover === i ? "bg-navy-50" : ""}`}
                />
                <div
                  className={`relative mx-auto w-full max-w-10 rounded-t-[4px] transition-colors ${
                    hover === i ||
                    (hover === null && i === peakIndex && peakLabel)
                      ? "bg-chart-700"
                      : "bg-chart-500"
                  }`}
                  style={{
                    height: d.value ? `${(d.value / max) * 100}%` : 0,
                    minHeight: d.value ? 3 : 0,
                  }}
                />
              </div>
            ))}
          </div>

          {average !== undefined && average > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-navy-900/50"
              style={{ top: pos(average) }}
            >
              <span className="absolute left-1 -translate-y-full rounded bg-white/90 px-1 pb-0.5 text-xs font-semibold text-navy-900">
                Ø {fmt.format(average)}
              </span>
            </div>
          )}

          {peakLabel && peakIndex >= 0 && hover === null && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute ${peakAlign} -translate-y-full whitespace-nowrap pb-1 text-xs font-semibold text-navy-900`}
              style={{
                left: `${((peakIndex + 0.5) / data.length) * 100}%`,
                top: pos(peak),
              }}
            >
              {peakLabel(data[peakIndex])}
            </span>
          )}

          {active && hover !== null && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-navy-950 px-2.5 py-1.5 text-xs text-white shadow-lg"
              style={{
                left: `${((hover + 0.5) / data.length) * 100}%`,
                top: pos(active.value),
                marginTop: -6,
              }}
            >
              <span className="block text-navy-100">
                {active.title ?? active.label}
              </span>
              <span className="font-semibold tabular-nums">
                {active.value} {valueLabel}
              </span>
            </div>
          )}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="ml-9 mt-2 flex gap-[2px] text-xs text-navy-700"
      >
        {data.map((d, i) => (
          <span
            key={d.title ?? d.label}
            className="flex-1 overflow-visible whitespace-nowrap text-center"
          >
            {i % labelEvery === 0 ? d.label : ""}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
      <DataTable data={data} caption={caption} valueLabel={valueLabel} />
    </figure>
  );
}

/** Waagerechte Balken, nach Wert sortiert, mit Anzahl und Anteil, z. B. Anliegen oder Leistungen. */
export function BarList({
  data,
  caption,
  valueLabel,
}: {
  data: BarDatum[];
  caption: string;
  valueLabel: string;
}) {
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...sorted.map((d) => d.value));
  const total = sorted.reduce((sum, d) => sum + d.value, 0);
  return (
    <figure>
      <ul className="space-y-3.5" aria-label={caption}>
        {sorted.map((d) => (
          <li key={d.label} title={`${d.label}: ${d.value} ${valueLabel}`}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span
                className={`truncate ${d.value ? "text-navy-900" : "text-navy-700/70"}`}
              >
                {d.label}
              </span>
              <span className="shrink-0 tabular-nums">
                <span className="font-semibold text-navy-900">{d.value}</span>
                <span className="ml-2 inline-block w-12 whitespace-nowrap text-right text-xs text-navy-700">
                  {share(d.value, total)}
                </span>
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-navy-50">
              <div
                className="h-2 rounded-full bg-chart-500"
                style={{
                  width: `${(d.value / max) * 100}%`,
                  minWidth: d.value ? 6 : 0,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      <DataTable data={sorted} caption={caption} valueLabel={valueLabel} />
    </figure>
  );
}

export interface StatusPart {
  label: string;
  value: number;
  tone: "good" | "warning" | "critical" | "neutral";
}

const TONE_CLASS: Record<StatusPart["tone"], string> = {
  good: "bg-status-good",
  warning: "bg-status-warning",
  critical: "bg-status-critical",
  neutral: "bg-status-neutral",
};

/**
 * Ein Ganzes, aufgeteilt nach Status (z. B. Terminanfragen nach Ergebnis):
 * schmaler segmentierter Balken, darunter jede Zeile mit Farbfeld, Name, Anzahl und Anteil.
 * Die Farbe trägt nie allein die Bedeutung – jede Zeile ist beschriftet.
 */
export function StatusBreakdown({
  parts,
  caption,
  valueLabel,
}: {
  parts: StatusPart[];
  caption: string;
  valueLabel: string;
}) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  return (
    <figure>
      <div
        role="img"
        aria-label={`${caption}: ${parts.map((p) => `${p.label} ${p.value}`).join(", ")}`}
        className="flex h-3 gap-[2px]"
      >
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <div
              key={p.label}
              title={`${p.label}: ${p.value} (${share(p.value, total)})`}
              className={`h-full rounded-full ${TONE_CLASS[p.tone]}`}
              style={{ flexGrow: p.value, flexBasis: 0 }}
            />
          ))}
      </div>
      <ul className="mt-5 divide-y divide-navy-100 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-3 py-2.5">
            <span
              aria-hidden="true"
              className={`h-3 w-3 shrink-0 rounded-[3px] ${TONE_CLASS[p.tone]}`}
            />
            <span className="flex-1 text-navy-900">{p.label}</span>
            <span className="font-semibold tabular-nums text-navy-900">
              {p.value}
            </span>
            <span className="w-12 whitespace-nowrap text-right text-xs tabular-nums text-navy-700">
              {share(p.value, total)}
            </span>
          </li>
        ))}
      </ul>
      <DataTable data={parts} caption={caption} valueLabel={valueLabel} />
    </figure>
  );
}

/** Schmale Fortschrittsanzeige für eine Quote (0–1), Spur in einer helleren Stufe desselben Blautons. */
export function Meter({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="mt-3 h-1.5 rounded-full bg-chart-100"
    >
      <div
        className="h-1.5 rounded-full bg-chart-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
