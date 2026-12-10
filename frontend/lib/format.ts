/**
 * Datums-/Zeitformatierung.
 *
 * Das Backend liefert lokale Zeiten ohne Zeitzone ("2026-12-08T10:30:00").
 * Diese werden bewusst NICHT als UTC interpretiert, sondern 1:1 angezeigt.
 */

function parts(iso: string) {
  const [date, time = "00:00"] = iso.split("T");
  const [y, m, d] = date.split("-");
  return { y, m, d, hhmm: time.slice(0, 5) };
}

/** "2026-12-08T10:30:00" -> "08.12.2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "–";
  const { y, m, d } = parts(iso);
  return `${d}.${m}.${y}`;
}

/** "2026-12-08T10:30:00" -> "10:30" */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "–";
  return parts(iso).hhmm;
}

/** "2026-12-08T10:30:00" -> "08.12.2026, 10:30 Uhr" */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "–";
  return `${formatDate(iso)}, ${formatTime(iso)} Uhr`;
}

/** Zeitfenster "08.12.2026, 10:30–11:30 Uhr" */
export function formatSlot(start: string | null, end: string | null): string {
  if (!start) return "–";
  return `${formatDate(start)}, ${formatTime(start)}–${formatTime(end)} Uhr`;
}

/** Wert für <input type="datetime-local"> */
export function toLocalInput(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 16) : "";
}

/** Datum als "YYYY-MM-DD" in lokaler Zeit */
export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Neues Datum, um `days` Tage verschoben (negativ für zurück). */
export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** Kürzt Text für Tabellen. */
export function truncate(text: string | null | undefined, max = 80): string {
  if (!text) return "–";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
