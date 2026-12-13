"use client";

/**
 * Markierungen (US-37): Etikett, Auswahl und Filter für Gespräche, Terminanfragen und Rückrufwünsche.
 * Die Markierungen sind fest vorgegeben (siehe `MARKER_LABELS`); ein Vorgang hat höchstens eine.
 * Die Seitenleiste zählt nur offene Vorgänge; abgeschlossene stehen auf der Seite „Markierungen“ unter
 * „Abgeschlossen“ (gleiche Regel wie `dashboard_service.marker_counts`).
 */

import { Badge, Button, inputClass } from "@/components/ui";
import { IconFlag } from "@/components/ui/icons";
import { MARKER_LABELS } from "@/lib/labels";
import type { AppointmentStatus, Marker } from "@/lib/types";

export const MARKERS = Object.keys(MARKER_LABELS) as Marker[];

/** Terminanfragen in diesen Status zählen nicht mehr als offene Arbeit. */
export const APPOINTMENT_CLOSED = new Set<AppointmentStatus>(["erledigt", "abgelehnt", "storniert"]);

export const CLOSED_MARKER_HINT = "Abgeschlossen – zählt nicht in der Seitenleiste, steht unter „Abgeschlossen“.";

/** Farbiges Etikett mit Fähnchen; ohne Markierung wird nichts angezeigt. */
export function MarkerBadge({ marker }: { marker: Marker | null }) {
  if (!marker) return null;
  const { label, tone } = MARKER_LABELS[marker];
  return (
    <Badge tone={tone}>
      <IconFlag className="mr-1 h-3 w-3" />
      {label}
    </Badge>
  );
}

/** Auswahlfeld zum Setzen oder Entfernen der Markierung (`null` = keine). */
export function MarkerSelect({
  value,
  onChange,
  label,
  closed = false,
}: {
  value: Marker | null;
  onChange: (marker: Marker | null) => void;
  /** Wird vorgelesen, z. B. „Markierung von Rückruf 12“. */
  label: string;
  /** Vorgang ist abgeschlossen: Hinweis, dass die Markierung nicht mitgezählt wird. */
  closed?: boolean;
}) {
  return (
    <div>
      <select
        className={`${inputClass} min-w-44 py-1 text-xs`}
        value={value ?? ""}
        onChange={(e) => onChange((e.target.value || null) as Marker | null)}
        aria-label={label}
      >
        <option value="">Keine Markierung</option>
        {MARKERS.map((m) => (
          <option key={m} value={m}>
            {MARKER_LABELS[m].label}
          </option>
        ))}
      </select>
      {closed && value && <p className="mt-1 text-xs text-ink-700">{CLOSED_MARKER_HINT}</p>}
    </div>
  );
}

/** Filterknöpfe über einer Liste: „Alle Markierungen“ oder genau eine. */
export function MarkerFilter({ value, onChange }: { value: string; onChange: (marker: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Nach Markierung filtern">
      <Button size="sm" variant={value === "" ? "primary" : "secondary"} onClick={() => onChange("")}>
        Alle Markierungen
      </Button>
      {MARKERS.map((m) => (
        <Button key={m} size="sm" variant={value === m ? "primary" : "secondary"} onClick={() => onChange(m)}>
          <IconFlag className="mr-1 h-3.5 w-3.5" />
          {MARKER_LABELS[m].label}
        </Button>
      ))}
    </div>
  );
}
