"use client";

/**
 * Löschen abgearbeiteter Vorgänge – einzeln in der Zeile, per Haken ausgewählte oder alle sichtbaren auf einmal.
 * Gelöscht wird nur nach Rückfrage; das Backend lehnt nicht abgeschlossene Vorgänge ab (alles oder nichts).
 */

import { type MouseEvent, useState } from "react";

import { Button } from "@/components/ui";
import { ApiError, api } from "@/lib/api";

type Kind = "appointments" | "callbacks" | "conversations";

const NOUN: Record<Kind, [string, string]> = {
  appointments: ["Terminanfrage", "Terminanfragen"],
  callbacks: ["Rückrufwunsch", "Rückrufwünsche"],
  conversations: ["Gespräch", "Gespräche"],
};

async function deleteFinished(kind: Kind, ids: number[]): Promise<number> {
  const res = await api.post<{ deleted: number }>(`/api/${kind}/delete-finished`, { ids });
  return res.deleted;
}

/** „Erledigte löschen (n)“ für alle abgeschlossenen Vorgänge, die die Liste gerade zeigt. */
export function DeleteFinishedButton({
  kind,
  ids,
  finishedText,
  onDone,
}: {
  kind: Kind;
  ids: number[];
  /** Was als abgeschlossen gilt, für die Rückfrage, z. B. „erledigt“. */
  finishedText: string;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [one, many] = NOUN[kind];

  async function run() {
    const what = ids.length === 1 ? `1 ${one}` : `${ids.length} ${many}`;
    const ok = window.confirm(
      `Wirklich löschen?\n\n${what} (${finishedText}) aus der aktuellen Liste werden endgültig gelöscht, ` +
        "samt Verlauf. Das lässt sich nicht rückgängig machen.",
    );
    if (!ok) return;
    setBusy(true);
    try {
      await deleteFinished(kind, ids);
      onDone();
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : "Löschen fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      size="sm"
      variant="danger"
      onClick={run}
      disabled={busy || ids.length === 0}
      title={ids.length === 0 ? `Die Liste enthält keine ${many} mit Status ${finishedText}.` : undefined}
    >
      {busy ? "Wird gelöscht …" : `Erledigte löschen (${ids.length})`}
    </Button>
  );
}

/** „Ausgewählte löschen (n)“ für die per Haken markierten, abgeschlossenen Vorgänge. */
export function DeleteSelectedButton({
  kind,
  ids,
  onDone,
}: {
  kind: Kind;
  ids: number[];
  /** Wird nach erfolgreichem Löschen aufgerufen (Auswahl leeren, Liste neu laden). */
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [one, many] = NOUN[kind];

  async function run() {
    const what = ids.length === 1 ? `1 ausgewählte ${one}` : `${ids.length} ausgewählte ${many}`;
    if (!window.confirm(`Wirklich löschen?\n\n${what} werden endgültig gelöscht, samt Verlauf.`)) return;
    setBusy(true);
    try {
      await deleteFinished(kind, ids);
      onDone();
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : "Löschen fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button size="sm" variant="danger" onClick={run} disabled={busy || ids.length === 0}>
      {busy ? "Wird gelöscht …" : `Ausgewählte löschen (${ids.length})`}
    </Button>
  );
}

/** Haken zum Auswählen einer Tabellenzeile; Klicks öffnen nicht die Detailansicht der Zeile. */
export function SelectBox({
  checked,
  onChange,
  label,
  disabled = false,
  title,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Beschriftung für Screenreader, z. B. „Terminanfrage Erika Muster auswählen“. */
  label: string;
  disabled?: boolean;
  /** Hinweis beim Überfahren, z. B. warum der Haken gesperrt ist. */
  title?: string;
}) {
  return (
    <input
      type="checkbox"
      className="h-4 w-4 cursor-pointer accent-rust-700 disabled:cursor-not-allowed disabled:opacity-40"
      checked={checked}
      disabled={disabled}
      title={title}
      aria-label={label}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(e.target.checked)}
    />
  );
}

/** Kleiner „Löschen“-Knopf in einer Tabellenzeile (öffnet nicht die Detailansicht der Zeile). */
export function DeleteRowButton({
  kind,
  id,
  label,
  onDone,
}: {
  kind: Kind;
  id: number;
  /** Bezeichnung für Rückfrage und Screenreader, z. B. der Kundenname. */
  label: string;
  onDone: () => void;
}) {
  const [one] = NOUN[kind];

  async function run(e: MouseEvent) {
    e.stopPropagation();
    if (!window.confirm(`Wirklich löschen?\n\n${one} „${label}“ wird endgültig gelöscht.`)) return;
    try {
      await deleteFinished(kind, [id]);
      onDone();
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : "Löschen fehlgeschlagen.");
    }
  }

  return (
    <Button size="sm" variant="ghost" onClick={run} aria-label={`${one} ${label} löschen`}>
      Löschen
    </Button>
  );
}
