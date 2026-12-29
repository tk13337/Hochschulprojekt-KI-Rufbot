"use client";

/**
 * Termin-Statusseite für Kunden: Vorgangsnummer (vom KI-Assistenten oder aus der E-Mail) + Telefonnummer.
 * Es werden keine persönlichen Daten angezeigt, nur Leistung, Status und Zeitfenster.
 *
 * Solange der Termin bevorsteht, kann der Kunde ihn hier absagen oder einen anderen Termin wünschen.
 * Der Direktlink aus der E-Mail (…/?vorgang=NW-48213#terminstatus) füllt die Vorgangsnummer vor –
 * die Telefonnummer muss der Kunde trotzdem selbst eingeben.
 */

import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Alert, Badge, Button, Field, inputClass } from "@/components/ui";
import { ApiError, apiFetch } from "@/lib/api";
import { APPOINTMENT_STATUS } from "@/lib/labels";
import type { AppointmentStatusInfo, PublicActionResult } from "@/lib/types";

type Action = "cancel" | "change" | null;

// Vorgangsnummer aus dem Direktlink (?vorgang=…) – auf dem Server leer, im Browser aus der Adresszeile
const noSubscribe = () => () => {};
const referenceFromLink = () => (new URLSearchParams(window.location.search).get("vorgang") ?? "").slice(0, 16);
const noLinkOnServer = () => "";

/** Formular der Statusseite: Vorgangsnummer und Telefonnummer prüfen, dann Termin anzeigen, ändern oder absagen. */
export function StatusCheck() {
  const linkedReference = useSyncExternalStore(noSubscribe, referenceFromLink, noLinkOnServer);
  const [typedReference, setReference] = useState<string | null>(null);
  const reference = typedReference ?? linkedReference;
  const [phone, setPhone] = useState("");
  const [verified, setVerified] = useState<{ reference_code: string; phone: string } | null>(null);
  const [result, setResult] = useState<AppointmentStatusInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState<Action>(null);
  const [text, setText] = useState("");
  const phoneRef = useRef<HTMLInputElement>(null);

  // Direktlink aus der E-Mail: Vorgangsnummer ist vorausgefüllt, der Kunde gibt nur noch die Telefonnummer ein
  useEffect(() => {
    if (linkedReference) phoneRef.current?.focus({ preventScroll: true });
  }, [linkedReference]);

  async function call<T>(path: string, body: object): Promise<T | null> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      return await apiFetch<T>(path, { method: "POST", body, token: null });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Die Anfrage konnte nicht gesendet werden.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setResult(null);
    setAction(null);
    const credentials = { reference_code: reference.trim(), phone };
    const info = await call<AppointmentStatusInfo>("/api/public/appointment-status", credentials);
    if (info) {
      setResult(info);
      setVerified(credentials);
    }
  }

  async function runAction(event: FormEvent) {
    event.preventDefault();
    if (!verified || !action) return;
    const res =
      action === "cancel"
        ? await call<PublicActionResult>("/api/public/appointment-cancel", { ...verified, reason: text || null })
        : await call<PublicActionResult>("/api/public/appointment-change-request", { ...verified, wish: text });
    if (res) {
      setResult(res.appointment);
      setNotice(res.message);
      setAction(null);
      setText("");
    }
  }

  function choose(next: Action) {
    setAction(next);
    setText("");
    setNotice(null);
    setError(null);
  }

  return (
    <section id="terminstatus" aria-label="Terminstatus prüfen" className="scroll-mt-24">
      <form
        onSubmit={submit}
        className="grid gap-4 rounded-sm border border-ink-100 bg-white p-6 shadow-sm sm:grid-cols-2"
      >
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
            ref={phoneRef}
            required
            type="tel"
            className={inputClass}
            placeholder="z. B. 0461 123456"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Button pill type="submit" className="w-full" disabled={busy}>
            {busy && !result ? "Wird geprüft …" : "Status prüfen"}
          </Button>
        </div>
      </form>
      <div className="mt-4 space-y-3" aria-live="polite">
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
        {result && (
          <div className="rounded-sm border border-ink-100 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-ink-900">{result.reference_code}</span>
              <Badge tone={APPOINTMENT_STATUS[result.status].tone}>{APPOINTMENT_STATUS[result.status].label}</Badge>
            </div>
            <p className="mt-2 text-sm text-ink-800">{result.status_text}</p>
            <p className="mt-3 text-sm">
              <span className="text-ink-700">Leistung: </span>
              {result.service_type}
            </p>
            {result.slot && (
              <p className="text-sm">
                <span className="text-ink-700">Termin: </span>
                {result.slot}
              </p>
            )}

            {result.change_request && (
              <p className="mt-3 rounded-sm bg-ink-50 p-3 text-sm text-ink-800">
                Ihr Änderungswunsch liegt uns vor: „{result.change_request}“. Wir schlagen Ihnen einen neuen Termin vor.
              </p>
            )}

            {result.can_change && action === null && (
              <div className="mt-5 flex flex-wrap gap-3 border-t border-ink-100 pt-4">
                <Button pill variant="secondary" onClick={() => choose("change")}>
                  {result.change_request ? "Änderungswunsch anpassen" : "Anderen Termin wünschen"}
                </Button>
                <Button pill variant="danger" onClick={() => choose("cancel")}>
                  Termin absagen
                </Button>
              </div>
            )}

            {result.can_change && action !== null && (
              <form onSubmit={runAction} className="mt-5 space-y-3 border-t border-ink-100 pt-4">
                {action === "cancel" ? (
                  <>
                    <p className="text-sm font-medium text-ink-900">Möchten Sie diesen Termin wirklich absagen?</p>
                    <Field label="Grund (freiwillig)" htmlFor="status-text">
                      <input
                        id="status-text"
                        maxLength={500}
                        className={inputClass}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                      />
                    </Field>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-ink-800">
                      Nennen Sie uns Ihren Wunschzeitraum. Wir schlagen Ihnen daraufhin einen neuen Termin vor. Bis
                      dahin bleibt Ihr bisheriger Termin bestehen.
                    </p>
                    <Field label="Wunschzeitraum" htmlFor="status-text">
                      <textarea
                        id="status-text"
                        required
                        minLength={2}
                        maxLength={500}
                        rows={2}
                        className={inputClass}
                        placeholder="z. B. nächste Woche vormittags"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                      />
                    </Field>
                  </>
                )}
                <div className="flex flex-wrap gap-3">
                  <Button pill type="submit" variant={action === "cancel" ? "accent" : "primary"} disabled={busy}>
                    {busy ? "Wird gesendet …" : action === "cancel" ? "Ja, Termin absagen" : "Wunsch senden"}
                  </Button>
                  <Button pill variant="ghost" onClick={() => choose(null)} disabled={busy}>
                    Zurück
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
