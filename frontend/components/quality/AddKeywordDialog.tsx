"use client";

/**
 * Wissenslücke schließen (US-40): Die Frage eines Anrufers wird als Suchwort an einen bestehenden
 * Wissenseintrag gehängt. Danach findet die Suche des Bots den Eintrag auch für diese Frage.
 */

import { useState } from "react";

import { Alert, Button, EmptyState, Field, Loading, Modal, inputClass } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { ApiError, api, query } from "@/lib/api";
import type { KnowledgeEntry } from "@/lib/types";

/** Hängt `question` an die Suchwörter an (ohne Doppelte, Groß-/Kleinschreibung egal). */
export function appendKeyword(keywords: string, question: string): string {
  const word = question.trim().replace(/\s+/g, " ");
  const existing = keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  if (existing.some((k) => k.toLowerCase() === word.toLowerCase())) return existing.join(", ");
  return [...existing, word].join(", ");
}

/** Dialog: Eintrag wählen, an den die Frage als Suchwort angehängt wird. */
export function AddKeywordDialog({
  question,
  onClose,
  onDone,
}: {
  question: string;
  onClose: () => void;
  onDone: (entry: KnowledgeEntry) => void;
}) {
  const [filter, setFilter] = useState("");
  const entries = useApi<KnowledgeEntry[]>(`/api/knowledge${query({ q: filter })}`);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  async function add(entry: KnowledgeEntry) {
    setError(null);
    setBusy(entry.id);
    try {
      const keywords = appendKeyword(entry.keywords ?? "", question);
      onDone(await api.patch<KnowledgeEntry>(`/api/knowledge/${entry.id}`, { keywords }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
      setBusy(null);
    }
  }

  return (
    <Modal title="Als Suchwort ergänzen" onClose={onClose} wide>
      <p className="mb-3 text-sm text-ink-700">
        Die Frage „{question}“ wird als Suchwort an den gewählten Eintrag gehängt. Danach findet der Bot diesen Eintrag
        auch für diese Frage. Wählen Sie nur einen Eintrag, der die Frage wirklich beantwortet.
      </p>
      <Field label="Einträge filtern" htmlFor="kw-filter">
        <input
          id="kw-filter"
          className={inputClass}
          value={filter}
          placeholder="z. B. Ersatzwagen"
          onChange={(e) => setFilter(e.target.value)}
        />
      </Field>
      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
      <div className="mt-3 max-h-80 overflow-y-auto">
        {entries.loading && !entries.data && <Loading />}
        {entries.error && <Alert>{entries.error}</Alert>}
        {entries.data && entries.data.length === 0 && <EmptyState>Kein Eintrag gefunden.</EmptyState>}
        {entries.data && entries.data.length > 0 && (
          <ul className="divide-y divide-ink-100">
            {entries.data.map((e) => (
              <li key={e.id} className="flex items-start gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink-900">{e.title}</span>
                  <span className="block truncate text-xs text-ink-700">{e.content}</span>
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy !== null}
                  onClick={() => add(e)}
                  aria-label={`Frage an „${e.title}“ anhängen`}
                >
                  {busy === e.id ? "Wird gespeichert …" : "Hier ergänzen"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
