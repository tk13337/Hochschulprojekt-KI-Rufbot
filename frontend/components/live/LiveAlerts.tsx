"use client";

/**
 * Live-Hinweise bei neuen Vorgängen (Terminanfrage, Rückrufwunsch, Gespräch).
 *
 * Das Dashboard-Layout fragt ohnehin alle 30 s die Kennzahlen ab; `useLiveAlerts().handle`
 * vergleicht die „letzten Aktivitäten“ mit dem bisher Gesehenen. Beim ersten Laden wird nichts
 * gemeldet (sonst gäbe es nach jedem Login eine Flut von Hinweisen).
 * Gemeldet wird nur, was nach dem neuesten bekannten Eintrag eingegangen ist: Die Liste zeigt nur die
 * letzten Einträge, und wenn einer gelöscht wird, rutscht ein älterer nach – der ist nicht neu.
 * Optional – pro Browser über die Glocke einstellbar – gibt es einen Ton und eine
 * Desktop-Benachrichtigung des Browsers.
 */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { IconBell, IconChat, IconClose, IconInbox, IconPhoneBack } from "@/components/ui/icons";
import {
  type AlertSettings,
  getAlertSettings,
  getServerAlertSettings,
  playChime,
  setAlertSettings,
  subscribeAlertSettings,
} from "@/lib/alertSettings";
import { hitHref } from "@/lib/links";
import type { ActivityItem } from "@/lib/types";

const TOAST_MS = 12_000;
const MAX_TOASTS = 3;

const KIND = {
  appointment: {
    label: "Neue Terminanfrage",
    icon: IconInbox,
    tone: "bg-chart-100 text-chart-700",
  },
  callback: {
    label: "Neuer Rückrufwunsch",
    icon: IconPhoneBack,
    tone: "bg-rust-50 text-rust-700",
  },
  conversation: {
    label: "Neues Gespräch",
    icon: IconChat,
    tone: "bg-ink-50 text-ink-800",
  },
} as const;

interface Toast {
  key: string;
  item: ActivityItem;
}

function useSettings(): AlertSettings {
  return useSyncExternalStore(subscribeAlertSettings, getAlertSettings, getServerAlertSettings);
}

/** Stand der Live-Hinweise: bereits gesehene Einträge und der Zeitpunkt des neuesten davon (ms). */
export interface SeenState {
  keys: Set<string>;
  newest: number;
}

/**
 * Ermittelt, welche Aktivitäten wirklich neu sind, und den neuen Stand.
 * Neu ist ein Eintrag nur, wenn er noch nicht gesehen wurde UND später als der neueste bekannte
 * eingegangen ist. Ältere Einträge, die nach einem Löschen in die Liste nachrutschen, zählen nicht.
 * Beim ersten Aufruf (`state` = null) wird nur der Stand gemerkt, nichts gemeldet.
 */
export function findNewActivity(
  activity: ActivityItem[],
  state: SeenState | null,
): { fresh: ActivityItem[]; state: SeenState } {
  const time = (a: ActivityItem) => Date.parse(a.timestamp);
  const latest = activity.reduce((max, a) => Math.max(max, time(a)), Number.NEGATIVE_INFINITY);
  const keys = new Set(state?.keys);
  activity.forEach((a) => keys.add(`${a.kind}-${a.id}`));
  if (state === null) return { fresh: [], state: { keys, newest: latest } };
  const fresh = activity.filter((a) => !state.keys.has(`${a.kind}-${a.id}`) && time(a) > state.newest);
  return { fresh, state: { keys, newest: Math.max(state.newest, latest) } };
}

/** Verwaltet die Live-Hinweise: `handle` prüft neue Aktivitäten, `toasts` sind die sichtbaren Hinweise, `dismiss` schließt einen. */
export function useLiveAlerts() {
  const seen = useRef<SeenState | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((key: string) => setToasts((t) => t.filter((x) => x.key !== key)), []);

  const handle = useCallback(
    (activity: ActivityItem[]) => {
      const result = findNewActivity(activity, seen.current);
      seen.current = result.state;
      const fresh = result.fresh;
      if (fresh.length === 0) return;

      setToasts((t) => [...fresh.map((item) => ({ key: `${item.kind}-${item.id}`, item })), ...t].slice(0, MAX_TOASTS));
      fresh.forEach((item) => window.setTimeout(() => dismiss(`${item.kind}-${item.id}`), TOAST_MS));

      const settings = getAlertSettings();
      if (settings.sound) playChime();
      if (settings.desktop && "Notification" in window && Notification.permission === "granted") {
        for (const item of fresh) {
          const n = new Notification(`${KIND[item.kind].label} – KI-Rufbot`, {
            body: item.title,
            tag: `${item.kind}-${item.id}`,
          });
          n.onclick = () => {
            window.focus();
            window.location.assign(hitHref(item.kind, item.id));
          };
        }
      }
    },
    [dismiss],
  );

  return { toasts, handle, dismiss };
}

/** Hinweis-Kästen unten rechts. */
export function LiveToasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (key: string) => void }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 print:hidden flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3"
    >
      {toasts.map(({ key, item }) => {
        const kind = KIND[item.kind];
        const Icon = kind.icon;
        return (
          <div
            key={key}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-lg border border-ink-100 bg-white p-4 shadow-2xl shadow-ink-900/20 motion-safe:animate-rise"
          >
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kind.tone}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-950">{kind.label}</p>
              <p className="truncate text-sm text-ink-700">{item.title}</p>
              <Link
                href={hitHref(item.kind, item.id)}
                onClick={() => onDismiss(key)}
                className="mt-1 inline-block text-sm font-semibold text-rust-700 hover:underline"
              >
                Öffnen →
              </Link>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(key)}
              aria-label="Hinweis schließen"
              className="rounded-lg p-1 text-ink-700 hover:bg-ink-50"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** Glocke in der Kopfzeile: Ton und Desktop-Benachrichtigung ein-/ausschalten. */
export function AlertBell() {
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  async function toggleDesktop(on: boolean) {
    setHint(null);
    if (!on) return setAlertSettings({ ...settings, desktop: false });
    if (!("Notification" in window)) return setHint("Dieser Browser unterstützt keine Desktop-Benachrichtigungen.");
    const permission =
      Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (permission !== "granted") {
      return setHint("Benachrichtigungen sind im Browser blockiert. Bitte in den Website-Einstellungen erlauben.");
    }
    setAlertSettings({ ...settings, desktop: true });
  }

  const active = settings.sound || settings.desktop;
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Hinweise bei neuen Anfragen einstellen"
        title="Hinweise bei neuen Anfragen"
        className="relative rounded-xl p-2.5 text-ink-800 hover:bg-ink-50"
      >
        <IconBell className="h-5 w-5" />
        {active && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rust-600 ring-2 ring-white" />}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 rounded-lg border border-ink-100 bg-white p-4 shadow-2xl shadow-ink-900/15">
          <p className="text-sm font-semibold text-ink-950">Hinweise bei neuen Anfragen</p>
          <p className="mt-1 text-xs text-ink-700">
            Neue Gespräche, Terminanfragen und Rückrufwünsche erscheinen unten rechts. Zusätzlich möglich:
          </p>
          <label className="mt-3 flex items-center gap-3 text-sm text-ink-900">
            <input
              type="checkbox"
              checked={settings.sound}
              onChange={(e) => {
                setAlertSettings({ ...settings, sound: e.target.checked });
                if (e.target.checked) playChime();
              }}
            />
            Ton abspielen
          </label>
          <label className="mt-2 flex items-center gap-3 text-sm text-ink-900">
            <input type="checkbox" checked={settings.desktop} onChange={(e) => void toggleDesktop(e.target.checked)} />
            Desktop-Benachrichtigung (auch bei anderem Tab)
          </label>
          {hint && <p className="mt-2 text-xs text-amber-800">{hint}</p>}
          <p className="mt-3 text-[11px] text-ink-700/80">Gilt nur für diesen Browser.</p>
        </div>
      )}
    </div>
  );
}
