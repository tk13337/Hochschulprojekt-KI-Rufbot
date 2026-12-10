/** Verlinkung zwischen Suche, Kundenhistorie und den Listen-Seiten des Dashboards. */

import type { SearchHitKind } from "@/lib/types";

const PAGES: Record<SearchHitKind, string> = {
  appointment: "/dashboard/termine",
  callback: "/dashboard/rueckrufe",
  conversation: "/dashboard/gespraeche",
};

export const KIND_LABELS: Record<SearchHitKind, string> = {
  appointment: "Terminanfrage",
  callback: "Rückrufwunsch",
  conversation: "Gespräch",
};

/** Öffnet den Eintrag direkt (die Listen-Seite liest `?open=<id>`). */
export function hitHref(kind: SearchHitKind, id: number): string {
  return `${PAGES[kind]}?open=${id}`;
}

/** Link zur Kundenhistorie einer Telefonnummer. */
export function customerHref(phone: string): string {
  return `/dashboard/kunde?phone=${encodeURIComponent(phone)}`;
}
