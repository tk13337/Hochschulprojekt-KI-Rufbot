"use client";

/**
 * Direktbuchung durch die KI (US-26, US-39): feste Routineleistungen und eigene Leistungen der Werkstatt
 * zum An- und Abhaken. Eigene Leistungen werden hier ergänzt oder entfernt; gespeichert wird alles
 * zusammen mit „Einstellungen speichern“. Ob eine Leistung erkannt wird und ob Problem-Wörter
 * (Bremse, Unfall …) sie ausschließen, prüft das Backend (`routine_services`, Schema `company`).
 */

import { useId, useState } from "react";

import { Alert, Button, Field, inputClass } from "@/components/ui";
import type { CustomRoutineService } from "@/lib/types";

export type DirectBookingValue = {
  auto_confirm_services: string[];
  custom_routine_services: CustomRoutineService[];
};

/** Kommagetrennte Suchwörter -> bereinigte Liste ohne Doppelte. */
export function parseKeywords(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(",")) {
    const word = raw.trim().replace(/\s+/g, " ");
    if (word && !out.some((w) => w.toLowerCase() === word.toLowerCase())) out.push(word);
  }
  return out;
}

/** Karte „Direktbuchung durch die KI“: feste und eigene Leistungen an- und abhaken, eigene ergänzen. */
export function DirectBookingServices({
  value,
  choices,
  onChange,
}: {
  value: DirectBookingValue;
  /** Feste Leistungen vom Backend (Schlüssel und Anzeigename). */
  choices: { key: string; label: string }[];
  onChange: (next: DirectBookingValue) => void;
}) {
  const [label, setLabel] = useState("");
  const [keywords, setKeywords] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const custom = value.custom_routine_services;

  function toggle(key: string, on: boolean) {
    const selected = new Set(value.auto_confirm_services);
    if (on) selected.add(key);
    else selected.delete(key);
    onChange({ ...value, auto_confirm_services: [...selected] });
  }

  function add() {
    const name = label.trim().replace(/\s+/g, " ");
    if (name.length < 2) {
      setError("Bitte geben Sie einen Namen mit mindestens 2 Zeichen ein.");
      return;
    }
    const taken = [...choices.map((c) => c.label), ...custom.map((c) => c.label)];
    if (taken.some((t) => t.toLowerCase() === name.toLowerCase())) {
      setError(`Die Leistung „${name}“ gibt es schon.`);
      return;
    }
    const service: CustomRoutineService = {
      key: `eigen_${Date.now().toString(36)}`,
      label: name,
      keywords: parseKeywords(keywords),
    };
    // Neu ergänzt heißt: soll direkt buchbar sein – darum gleich angehakt
    onChange({
      custom_routine_services: [...custom, service],
      auto_confirm_services: [...value.auto_confirm_services, service.key],
    });
    setLabel("");
    setKeywords("");
    setError(null);
  }

  function remove(key: string) {
    onChange({
      custom_routine_services: custom.filter((c) => c.key !== key),
      auto_confirm_services: value.auto_confirm_services.filter((k) => k !== key),
    });
  }

  return (
    <>
      <p className="mb-3 text-sm text-ink-700">
        Bei diesen Routineleistungen bucht die KI einen Termin sofort verbindlich, wenn das gewählte Zeitfenster frei
        ist. Alle anderen Termine bleiben Anfragen, die ein Mitarbeiter bestätigt. Schildert der Anrufer ein Problem (z.
        B. Geräusch, Defekt, Unfall), entscheidet ebenfalls ein Mitarbeiter.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {choices.map(({ key, label: name }) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={value.auto_confirm_services.includes(key)}
              onChange={(e) => toggle(key, e.target.checked)}
            />
            {name}
          </label>
        ))}
        {custom.map((c) => (
          <div key={c.key} className="flex items-center gap-2 text-sm">
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <input
                type="checkbox"
                checked={value.auto_confirm_services.includes(c.key)}
                onChange={(e) => toggle(c.key, e.target.checked)}
              />
              <span className="min-w-0">
                {c.label}
                <span className="block break-words text-xs text-ink-700">
                  Eigene Leistung{c.keywords.length > 0 ? ` · auch: ${c.keywords.join(", ")}` : ""}
                </span>
              </span>
            </label>
            <Button size="sm" variant="ghost" onClick={() => remove(c.key)} aria-label={`${c.label} entfernen`}>
              Entfernen
            </Button>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-ink-100 pt-4">
        <h3 className="mb-2 text-sm font-semibold text-ink-900">Eigene Leistung hinzufügen</h3>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Name der Leistung" htmlFor={`${id}-label`}>
            <input
              id={`${id}-label`}
              className={inputClass}
              value={label}
              maxLength={60}
              placeholder="z. B. Scheibenwischer wechseln"
              onChange={(e) => setLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
            />
          </Field>
          <Field label="Weitere Suchwörter (optional, mit Komma getrennt)" htmlFor={`${id}-keywords`}>
            <input
              id={`${id}-keywords`}
              className={inputClass}
              value={keywords}
              placeholder="z. B. Wischblätter, Wischer"
              onChange={(e) => setKeywords(e.target.value)}
            />
          </Field>
          <Button variant="secondary" onClick={add}>
            Hinzufügen
          </Button>
        </div>
        <p className="mt-2 text-xs text-ink-700">
          Die KI erkennt die Leistung, wenn der Anrufer alle Wörter des Namens oder eines der Suchwörter nennt. Wird mit
          „Einstellungen speichern“ übernommen.
        </p>
        {error && (
          <div className="mt-2">
            <Alert>{error}</Alert>
          </div>
        )}
      </div>
    </>
  );
}
