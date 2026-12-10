"use client";

/** Protokoll der Kundenbenachrichtigungen einer Terminanfrage. */

import { Badge } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import type { Tone } from "@/lib/labels";
import type { AppointmentNotification, NotificationEvent, NotificationStatus } from "@/lib/types";

const STATUS: Record<NotificationStatus, { label: string; tone: Tone }> = {
  gesendet: { label: "gesendet", tone: "success" },
  simuliert: { label: "simuliert", tone: "info" },
  fehlgeschlagen: { label: "fehlgeschlagen", tone: "danger" },
};

const EVENTS: Record<NotificationEvent, string> = {
  termin_bestaetigt: "Bestätigung",
  termin_abgelehnt: "Absage",
  termin_geaendert: "Neuer Terminvorschlag",
  termin_storniert: "Absage durch Kunden bestätigt",
  termin_erinnerung: "Erinnerung am Vortag",
};

/** Liste der an den Kunden verschickten Benachrichtigungen mit Ergebnis. */
export function NotificationLog({ items }: { items: AppointmentNotification[] }) {
  return (
    <div className="rounded-lg border border-navy-100 p-4">
      <h3 className="mb-2 text-sm font-semibold text-navy-900">Kundenbenachrichtigungen</h3>
      {items.length === 0 ? (
        <p className="text-xs text-navy-700">Noch keine Benachrichtigung verschickt.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n.id} className="text-sm">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                  <Badge tone={STATUS[n.status].tone}>{STATUS[n.status].label}</Badge>
                  <span className="font-medium">{EVENTS[n.event]}</span>
                  <span className="text-navy-700">
                    per E-Mail an {n.recipient} · {formatDateTime(n.created_at)}
                  </span>
                </summary>
                {n.error && <p className="mt-1 text-xs text-bordeaux-700">Fehler: {n.error}</p>}
                <div className="mt-2 rounded bg-navy-50 p-3">
                  <p className="font-medium">{n.subject}</p>
                  <pre className="mt-1 whitespace-pre-wrap font-sans text-xs text-navy-800">{n.body}</pre>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
