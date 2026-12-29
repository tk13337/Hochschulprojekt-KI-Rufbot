"use client";

/**
 * Anruf-Widget: schwebender Hörer-Button unten rechts, der ein Anruffenster mit dem
 * KI-Telefonassistenten öffnet.
 *
 * - Das Fenster wird erst beim ersten Öffnen aufgebaut und danach nur noch ein-/ausgeblendet.
 *   Ein laufendes Gespräch bricht beim Schließen des Fensters deshalb nicht ab.
 * - Andere Stellen der Seite öffnen das Widget über `openCallWidget()`.
 * - Vor dem ersten Gespräch muss der Hinweis auf KI und Datenverarbeitung bestätigt
 *   werden. Die Zustimmung gilt nur für den aktuellen Seitenbesuch (kein Speicher im
 *   Browser, siehe Datenschutzseite).
 */

import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { RETENTION_DAYS } from "@/lib/privacy";

import { VoiceDemo } from "@/components/voice/VoiceDemo";

const OPEN_EVENT = "rufbot:open-call";

/** Öffnet das Anruf-Widget (z. B. aus „Termin anfragen“-Buttons). */
export function openCallWidget(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/** Telefonsymbol für Anrufknöpfe. */
export function PhoneIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 5a2 2 0 0 1 2-2h2.3a1 1 0 0 1 .95.68l1.2 3.6a1 1 0 0 1-.5 1.2l-1.8.9a11 11 0 0 0 5.5 5.5l.9-1.8a1 1 0 0 1 1.2-.5l3.6 1.2a1 1 0 0 1 .68.95V19a2 2 0 0 1-2 2h-1C9.7 21 3 14.3 3 6V5Z"
      />
    </svg>
  );
}

/** Schwebender Knopf und Fenster für das Gespräch mit der Sprach-KI auf der Webseite. */
export function CallWidget({ companyName }: { companyName: string }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [consent, setConsent] = useState(false);
  const panelId = useId();

  useEffect(() => {
    const onOpen = () => {
      setMounted(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  function toggle() {
    setMounted(true);
    setOpen((v) => !v);
  }

  return (
    <>
      {mounted && (
        <section
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-label={`Anruf beim KI-Assistenten von ${companyName}`}
          hidden={!open}
          className={`flex fixed bottom-24 right-4 z-50 w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-sm bg-white shadow-2xl ring-1 ring-ink-100 sm:right-6`}
        >
          <header className="brand-surface brand-deep flex items-start justify-between gap-3 bg-ink-900 px-5 py-4 text-white">
            <div>
              <p className="text-sm font-semibold">KI-Assistent · {companyName}</p>
              <p className="text-xs text-ink-100">Rund um die Uhr erreichbar – auch wenn gerade niemand Zeit hat</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1.5 text-ink-100 hover:bg-ink-800"
              aria-label={callActive ? "Fenster minimieren (Gespräch läuft weiter)" : "Fenster schließen"}
            >
              ✕
            </button>
          </header>
          <div className="px-5 pb-5 pt-1">
            {consent ? (
              <>
                <VoiceDemo compact onActiveChange={setCallActive} />
                <p className="mt-3 text-[11px] leading-snug text-slate-500">
                  Sie sprechen mit einer künstlichen Intelligenz. Bitte nennen Sie keine sensiblen Daten wie Bank- oder
                  Gesundheitsdaten.
                </p>
              </>
            ) : (
              <div className="pt-4">
                <p className="font-display text-base font-bold text-ink-900">Bevor es losgeht</p>
                <ul className="mt-3 space-y-2 text-sm leading-snug text-ink-800">
                  <li>
                    • Sie sprechen mit einer <strong>künstlichen Intelligenz</strong>, nicht mit einem Menschen.
                  </li>
                  <li>• Ihre Sprache wird zur Verarbeitung an unseren Sprach-KI-Dienst übertragen.</li>
                  <li>
                    • Der Gesprächsverlauf wird als Text gespeichert und nach {RETENTION_DAYS} Tagen gelöscht. Eine
                    Audioaufnahme speichern wir nicht.
                  </li>
                  <li>• Bitte nennen Sie keine sensiblen Daten wie Bank- oder Gesundheitsdaten.</li>
                </ul>
                <p className="mt-3 text-xs text-ink-700">
                  Details in der{" "}
                  <Link href="/datenschutz" className="font-semibold text-rust-700 underline">
                    Datenschutzerklärung
                  </Link>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setConsent(true)}
                  className="btn-solid mt-4 w-full rounded-full px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.08em]"
                >
                  Verstanden – Gespräch vorbereiten
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={mounted ? panelId : undefined}
        aria-label={open ? "Anruffenster schließen" : "Mit unserem KI-Telefonassistenten sprechen"}
        className={`fixed bottom-5 right-4 z-50 flex items-center gap-2 rounded-full px-4 py-4 font-display font-bold uppercase tracking-[0.06em] hover:-translate-y-0.5 sm:right-6 sm:px-5 ${
          callActive
            ? "animate-pulse bg-emerald-600 text-white shadow-xl shadow-black/30 hover:bg-emerald-700"
            : "btn-solid"
        }`}
      >
        <PhoneIcon />
        <span className="hidden text-sm font-medium sm:inline">
          {callActive ? "Gespräch läuft" : open ? "Schließen" : "Jetzt anrufen"}
        </span>
      </button>
    </>
  );
}
