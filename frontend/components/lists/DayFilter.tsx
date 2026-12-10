"use client";

import { Suspense } from "react";

import { Button } from "@/components/ui";
import { formatDate, isoDate } from "@/lib/format";

/**
 * Tagesfilter für die Listen im Dashboard: Datum wählen, „Heute“ oder „Alle Tage“.
 * `value` ist ein ISO-Datum (`2026-12-10`) oder leer für „alle Tage“.
 */
type Props = {
  value: string;
  onChange: (day: string) => void;
  /** Worauf sich der Tag bezieht, z. B. „Eingegangen am“ oder „Termin am“. */
  label: string;
};

/** Tagesauswahl über den Listen (siehe Typ `Props`). */
export function DayFilter(props: Props) {
  // „Heute“ hängt von der aktuellen Zeit ab -> erst im Browser rendern (Next.js: Zeit nur unter Suspense)
  return (
    <Suspense fallback={<div className="h-9" />}>
      <DayFilterInner {...props} />
    </Suspense>
  );
}

function DayFilterInner({ value, onChange, label }: Props) {
  const today = isoDate(new Date());
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Nach Tag filtern">
      <label className="flex items-center gap-2 text-sm text-navy-800">
        {label}
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-xl border border-navy-100 bg-white px-3 py-1.5 text-sm"
        />
      </label>
      <Button size="sm" variant={value === today ? "primary" : "secondary"} onClick={() => onChange(today)}>
        Heute
      </Button>
      <Button size="sm" variant={value === "" ? "primary" : "secondary"} onClick={() => onChange("")}>
        Alle Tage
      </Button>
      {value && value !== today && <span className="text-xs text-navy-700">gefiltert: {formatDate(value)}</span>}
    </div>
  );
}
