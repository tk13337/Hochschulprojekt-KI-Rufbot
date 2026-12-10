/**
 * Einstellungen für Live-Hinweise (pro Browser gespeichert): Ton und Desktop-Benachrichtigung.
 * Als kleiner Store für `useSyncExternalStore`, damit Glocke und Hinweise synchron bleiben.
 */

export interface AlertSettings {
  sound: boolean;
  desktop: boolean;
}

const KEY = "rufbot_alerts";
const DEFAULTS: AlertSettings = { sound: false, desktop: false };
const listeners = new Set<() => void>();
let cache: AlertSettings | null = null;
let cacheRaw: string | null = null;

/** Liest die gespeicherten Einstellungen (mit Zwischenspeicher, damit React stabile Werte bekommt). */
export function getAlertSettings(): AlertSettings {
  if (typeof window === "undefined") return DEFAULTS;
  const raw = window.localStorage.getItem(KEY);
  if (cache && raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    cache = {
      ...DEFAULTS,
      ...(raw ? (JSON.parse(raw) as Partial<AlertSettings>) : {}),
    };
  } catch {
    cache = DEFAULTS;
  }
  return cache;
}

/** Standardwerte beim Rendern auf dem Server. */
export const getServerAlertSettings = () => DEFAULTS;

/** Speichert neue Einstellungen und benachrichtigt alle Abonnenten. */
export function setAlertSettings(next: AlertSettings): void {
  window.localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

/** Meldet Änderungen der Einstellungen; gibt eine Abmeldefunktion zurück. */
export function subscribeAlertSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Kurzer, dezenter Zweiklang über die Web-Audio-API (keine Audiodatei nötig). */
export function playChime(): void {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      const t = ctx.currentTime + i * 0.16;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
    window.setTimeout(() => void ctx.close(), 1000);
  } catch {
    // Ton ist optional – ohne Audio-Unterstützung einfach still
  }
}
