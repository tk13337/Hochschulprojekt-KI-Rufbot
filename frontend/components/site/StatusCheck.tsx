"use client";

/**
 * Termin-Statusprüfung für Kunden: Vorgangsnummer (vom KI-Assistenten genannt) + Telefonnummer.
 * Es werden keine persönlichen Daten angezeigt, nur Leistung, Status und Zeitfenster.
 */

import { type FormEvent, useState } from "react";

import { Alert, Badge, Button, Field, inputClass } from "@/components/ui";
import { ApiError, apiFetch } from "@/lib/api";
import { APPOINTMENT_STATUS } from "@/lib/labels";
import type { AppointmentStatusInfo } from "@/lib/types";

export function StatusCheck() {
  const [reference, setReference] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<AppointmentStatusInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(
        await apiFetch<AppointmentStatusInfo>("/api/public/appointment-status", {
          method: "POST",
          body: { reference_code: reference, phone },
          token: null,
        }),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Der Status konnte nicht abgefragt werden.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="terminstatus" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-bordeaux-700">Terminstatus</p>
      <h2 className="mt-1 text-2xl font-semibold text-navy-900 sm:text-3xl">Wie steht es um meinen Termin?</h2>
      <p className="mt-2 text-navy-700">
        Geben Sie die Vorgangsnummer ein, die Ihnen unser KI-Assistent genannt hat, und Ihre Telefonnummer.
      </p>
      <form onSubmit={submit} className="mt-6 grid gap-4 rounded-xl border border-navy-100 bg-white p-6 shadow-sm sm:grid-cols-3">
        <Field label="Vorgangsnummer" htmlFor="status-ref">
          <input
            id="status-ref"
            required
            className={inputClass}
            placeholder="z. B. NW-48213"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </Field>
        <Field label="Telefonnummer" htmlFor="status-phone">
          <input
            id="status-phone"
            required
            type="tel"
            className={inputClass}
            placeholder="z. B. 0461 123456"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <div className="flex items-end">
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Wird geprüft …" : "Status prüfen"}
          </Button>
        </div>
      </form>
      <div className="mt-4" aria-live="polite">
        {error && <Alert>{error}</Alert>}
        {result && (
          <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-navy-900">{result.reference_code}</span>
              <Badge tone={APPOINTMENT_STATUS[result.status].tone}>{APPOINTMENT_STATUS[result.status].label}</Badge>
            </div>
            <p className="mt-2 text-sm text-navy-800">{result.status_text}</p>
            <p className="mt-3 text-sm">
              <span className="text-navy-700">Leistung: </span>
              {result.service_type}
            </p>
            {result.slot && (
              <p className="text-sm">
                <span className="text-navy-700">Termin: </span>
                {result.slot}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
