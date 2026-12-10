/**
 * Hell-/Dunkelmodus für Webseite und Mitarbeiterbereich (pro Browser gespeichert).
 *
 * Das Attribut `data-theme` am <html> setzt ein kleines Skript im Wurzel-Layout schon vor dem
 * ersten Zeichnen (kein Aufblitzen). Ohne gespeicherte Wahl gilt die Einstellung des Betriebssystems.
 * Die Farben selbst stehen in globals.css (Bereich `.app-theme`).
 */

export type Theme = "light" | "dark";

export const THEME_KEY = "rufbot_theme";

/** Läuft vor React im <head>: gespeicherte Wahl, sonst Systemeinstellung. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

const listeners = new Set<() => void>();

/** Aktuelles Farbschema aus der Seite. */
export function getTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

/** Beim Vorrendern ist die Wahl unbekannt – der Umschalter zeigt dann noch nichts an. */
export function getServerTheme(): Theme | null {
  return null;
}

/** Setzt das Farbschema, speichert es und benachrichtigt die Abonnenten. */
export function setTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Speicher gesperrt (z. B. privater Modus): Wahl gilt dann nur bis zum Neuladen
  }
  listeners.forEach((l) => l());
}

/** Meldet Änderungen des Farbschemas; gibt eine Abmeldefunktion zurück. */
export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
