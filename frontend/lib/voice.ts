/** Hilfsfunktionen für die Web-Sprachdemo (unabhängig vom React-Code testbar). */

/** Struktur des Trennungsgrunds, wie ihn das ElevenLabs-SDK an `onDisconnect` übergibt. */
export type DisconnectInfo =
  | { reason: "error"; message: string; closeCode?: number; closeReason?: string }
  | { reason: "agent"; closeCode?: number; closeReason?: string }
  | { reason: "user" };

/** ElevenLabs-Schließcode: „The AI agent you are trying to reach is not available.“ */
export const AGENT_UNAVAILABLE_CODE = 3000;

/**
 * Übersetzt einen Trennungsgrund in eine verständliche Meldung für die Nutzer.
 * Gibt `null` zurück, wenn das Gespräch regulär endete (durch Nutzer oder Bot).
 */
export function describeDisconnect(info: DisconnectInfo | undefined): string | null {
  if (!info || info.reason === "user") return null;
  const code = info.closeCode;
  if (code === AGENT_UNAVAILABLE_CODE) {
    return (
      "Die Sprach-KI ist gerade nicht verfügbar (ElevenLabs meldet: Agent nicht erreichbar – häufig ist das " +
      "Gesprächsguthaben aufgebraucht). Dashboard, Termine und Rückrufe funktionieren weiterhin."
    );
  }
  if (info.reason === "error") {
    const detail = info.closeReason || info.message;
    return `Die Verbindung zur Sprach-KI wurde unterbrochen${detail ? `: ${detail}` : "."}`;
  }
  return null; // Bot hat das Gespräch regulär beendet
}
