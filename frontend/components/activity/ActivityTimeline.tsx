"use client";

/**
 * Verlauf „wer hat was wann“ zu einer Terminanfrage oder einem Rückrufwunsch.
 * `refreshKey` (z. B. `updated_at` des Vorgangs) lädt den Verlauf nach Änderungen neu.
 */

import { useEffect } from "react";

import { useApi } from "@/hooks/useApi";
import { formatDateTime } from "@/lib/format";
import type { ActivityEntry } from "@/lib/types";

const ACTOR_STYLE: Record<string, string> = {
  "KI-Assistent": "bg-chart-100 text-chart-700",
  Kunde: "bg-amber-50 text-amber-800",
  System: "bg-slate-100 text-slate-700",
};

function initials(name: string): string {
  if (name === "KI-Assistent") return "KI";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Verlauf „wer hat was wann“ zu einer Terminanfrage oder einem Rückruf (US-15). */
export function ActivityTimeline({
  kind,
  id,
  refreshKey,
}: {
  kind: "appointment" | "callback";
  id: number;
  refreshKey?: string;
}) {
  const { data, error, reload } = useApi<ActivityEntry[]>(`/api/activity/${kind}/${id}`);

  useEffect(() => {
    if (refreshKey) void reload();
  }, [refreshKey, reload]);

  return (
    <div className="rounded-lg border border-navy-100 p-4">
      <h3 className="mb-3 text-sm font-semibold text-navy-900">Verlauf</h3>
      {error && <p className="text-xs text-red-700">{error}</p>}
      {data && data.length === 0 && (
        <p className="text-xs text-navy-700">Noch keine Einträge (Vorgänge vor Einführung des Verlaufs).</p>
      )}
      {data && data.length > 0 && (
        <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[0.9rem] before:top-2 before:w-px before:bg-navy-100">
          {data.map((e) => (
            <li key={e.id} className="relative flex gap-3">
              <span
                title={e.actor}
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-4 ring-white ${
                  ACTOR_STYLE[e.actor] ?? "brand-surface bg-navy-700 text-white"
                }`}
              >
                {initials(e.actor)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-navy-950">{e.message}</span>
                <span className="block text-xs text-navy-700">
                  {e.actor} · {formatDateTime(e.created_at)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
