"use client";

/**
 * Bestätigungsdialog für Statuswechsel mit Kundenbenachrichtigung.
 * Zeigt die Nachricht vorab und lässt den Mitarbeiter entscheiden, ob sie verschickt wird.
 */

import { useState } from "react";

import { Alert, Button, Loading, Modal } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { query } from "@/lib/api";
import { APPOINTMENT_STATUS } from "@/lib/labels";
import type { AppointmentStatus, NotificationPreview } from "@/lib/types";

const ACTION_LABELS: Partial<Record<AppointmentStatus, string>> = {
  bestaetigt: "Termin bestätigen",
  abgelehnt: "Anfrage ablehnen",
};

/** Dialog vor einem Statuswechsel: zeigt die E-Mail an den Kunden und fragt, ob sie verschickt wird. */
export function NotifyDialog({
  appointmentId,
  target,
  onCancel,
  onConfirm,
}: {
  appointmentId: number;
  target: AppointmentStatus;
  onCancel: () => void;
  onConfirm: (notify: boolean) => Promise<void>;
}) {
  const preview = useApi<NotificationPreview>(
    `/api/appointments/${appointmentId}/notification-preview${query({ status: target })}`,
  );
  // null = Standard (an, wenn Versand möglich); danach Entscheidung des Mitarbeiters
  const [choice, setChoice] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const available = preview.data?.available ?? false;
  const notify = available && (choice ?? true);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm(notify);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={ACTION_LABELS[target] ?? APPOINTMENT_STATUS[target].label}
      onClose={onCancel}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Abbrechen
          </Button>
          <Button
            variant={target === "abgelehnt" ? "danger" : "accent"}
            onClick={confirm}
            disabled={busy || preview.loading}
          >
            {busy
              ? "Wird gespeichert …"
              : notify
                ? `${ACTION_LABELS[target]} und Kunden benachrichtigen`
                : ACTION_LABELS[target]}
          </Button>
        </>
      }
    >
      {preview.loading && <Loading text="Nachricht wird vorbereitet …" />}
      {preview.error && <Alert>{preview.error}</Alert>}
      {preview.data && (
        <div className="space-y-4 text-sm">
          {preview.data.available ? (
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" checked={notify} onChange={(e) => setChoice(e.target.checked)} />
              <span>
                Kunden per E-Mail benachrichtigen an <strong>{preview.data.recipient}</strong>
                {preview.data.mode === "demo" && (
                  <span className="block text-xs text-amber-700">
                    Simulationsmodus: Es ist noch kein E-Mail-Dienst eingerichtet. Der Versand wird nur simuliert und
                    protokolliert.
                  </span>
                )}
              </span>
            </label>
          ) : (
            <Alert tone="warning">{preview.data.reason}</Alert>
          )}
          <div className={`rounded-lg border border-navy-100 p-4 ${notify ? "" : "opacity-60"}`}>
            <p className="text-xs uppercase tracking-wide text-navy-700">Vorschau</p>
            <p className="mt-1 font-semibold text-navy-900">{preview.data.subject}</p>
            <pre className="mt-2 whitespace-pre-wrap font-sans text-navy-800">{preview.data.body}</pre>
          </div>
        </div>
      )}
    </Modal>
  );
}
