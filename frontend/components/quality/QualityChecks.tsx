/**
 * Ergebnis der Qualitätsprüfung eines KI-Gesprächs (US-33): Gesamturteil und die fünf Prüfpunkte.
 * Das Ergebnis steht immer auch als Text da – die Farbe trägt nie allein die Bedeutung.
 */

import type { ConversationQuality, QualityResult } from "@/lib/types";

export const RESULT_STYLE: Record<QualityResult, { label: string; symbol: string; className: string }> = {
  ok: { label: "Erfüllt", symbol: "✓", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  hinweis: { label: "Hinweis", symbol: "!", className: "bg-amber-50 text-amber-900 ring-amber-200" },
  problem: { label: "Problem", symbol: "✕", className: "bg-bordeaux-50 text-bordeaux-700 ring-bordeaux-100" },
  nicht_zutreffend: { label: "Entfällt", symbol: "–", className: "bg-navy-50 text-navy-700 ring-navy-100" },
  unbekannt: { label: "Unbekannt", symbol: "?", className: "bg-navy-50 text-navy-700 ring-navy-100" },
};

export const RATING_TEXT: Record<ConversationQuality["rating"], string> = {
  gut: "Ohne Beanstandung",
  pruefen: "Bitte prüfen",
  nicht_bewertet: "Nicht bewertet",
};

/** Farbiges Etikett für das Ergebnis einer Prüfung (ok, Hinweis, Problem …). */
export function ResultBadge({ result }: { result: QualityResult }) {
  const s = RESULT_STYLE[result];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.className}`}
    >
      <span aria-hidden="true">{s.symbol}</span>
      {s.label}
    </span>
  );
}

/** Bewertung eines Gesprächs mit den fünf Einzelprüfungen und ihrer Begründung. */
export function QualityChecks({ quality }: { quality: ConversationQuality }) {
  if (quality.rating === "nicht_bewertet") {
    return <p className="text-sm text-navy-700">{quality.reason ?? "Nicht bewertet."}</p>;
  }
  return (
    <div>
      <p
        className={`mb-2 text-sm font-semibold ${quality.rating === "gut" ? "text-emerald-800" : "text-bordeaux-700"}`}
      >
        {RATING_TEXT[quality.rating]}
      </p>
      <ul className="space-y-2" aria-label="Prüfpunkte">
        {quality.checks.map((c) => (
          <li key={c.key} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
            <span className="w-28">
              <ResultBadge result={c.result} />
            </span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="font-medium text-navy-900">{c.label}</span>
              <span className="block text-navy-700">{c.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
