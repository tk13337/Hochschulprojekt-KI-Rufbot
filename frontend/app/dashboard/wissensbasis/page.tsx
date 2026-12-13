"use client";

/**
 * Wissensbasis (US-19): Einträge anlegen, ändern, deaktivieren und löschen. Mit dem Bot-Suchtest
 * lässt sich prüfen, was die Sprach-KI zu einer Frage finden würde (`GET /api/knowledge/search`,
 * dieselbe Suche wie im Gespräch). Mit `?neu=<Frage>` (Link „Eintrag anlegen“ der Qualitätsseite, US-40)
 * öffnet sich ein neuer Eintrag mit der Frage als Titel und Suchwort.
 */

import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useCallback, useEffect, useState } from "react";

import { Alert, Badge, Button, Card, EmptyState, Field, Loading, Modal, PageHeader, inputClass } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { ApiError, api, query } from "@/lib/api";
import { KNOWLEDGE_CATEGORY_LABELS } from "@/lib/labels";
import type { KnowledgeCategory, KnowledgeEntry, KnowledgeHit } from "@/lib/types";

/** Seite „Wissensbasis“ (Aufbau siehe Kopfkommentar). */
export default function KnowledgePage() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const list = useApi<KnowledgeEntry[]>(`/api/knowledge${query({ q, category })}`);
  const [editing, setEditing] = useState<KnowledgeEntry | "new" | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const router = useRouter();
  const openDraft = useCallback((question: string) => {
    setDraft(question);
    setEditing("new");
  }, []);

  function close() {
    setEditing(null);
    if (draft !== null) {
      setDraft(null);
      router.replace("/dashboard/wissensbasis");
    }
  }

  return (
    <>
      <PageHeader
        title="Wissensbasis"
        description="Nur diese Informationen darf der Sprachagent verwenden. Fehlt etwas, sagt der Bot das offen und bietet einen Rückruf an."
        actions={<Button onClick={() => setEditing("new")}>Neuer Eintrag</Button>}
      />
      <BotSearchTester />
      <Card className="mt-6">
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <input
            className={inputClass}
            placeholder="Einträge durchsuchen …"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Einträge durchsuchen"
          />
          <select
            className={inputClass}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Kategorie"
          >
            <option value="">Alle Kategorien</option>
            {Object.entries(KNOWLEDGE_CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        {list.error && <Alert>{list.error}</Alert>}
        {list.loading && <Loading />}
        {list.data && list.data.length === 0 && <EmptyState>Keine Einträge gefunden.</EmptyState>}
        {list.data && list.data.length > 0 && (
          <ul className="divide-y divide-ink-100">
            {list.data.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink-900">{entry.title}</span>
                    <Badge tone="info">{KNOWLEDGE_CATEGORY_LABELS[entry.category]}</Badge>
                    {!entry.is_active && <Badge tone="danger">inaktiv – Bot nutzt ihn nicht</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-ink-800">{entry.content}</p>
                  {entry.keywords && <p className="mt-1 text-xs text-slate-500">Suchbegriffe: {entry.keywords}</p>}
                </div>
                <Button size="sm" variant="secondary" onClick={() => setEditing(entry)}>
                  Bearbeiten
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {editing && (
        <EntryForm
          existing={editing === "new" ? undefined : editing}
          draft={editing === "new" ? (draft ?? undefined) : undefined}
          onClose={close}
          onSaved={() => {
            close();
            void list.reload();
          }}
        />
      )}
      <Suspense fallback={null}>
        <DraftFromUrl onDraft={openDraft} />
      </Suspense>
    </>
  );
}

/** Zeigt, was der Sprachagent zu einer Frage finden würde (gleiche Suche wie im Gespräch). */
function BotSearchTester() {
  const [question, setQuestion] = useState("");
  const [hits, setHits] = useState<KnowledgeHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function test(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      setHits(await api.get<KnowledgeHit[]>(`/api/knowledge/search${query({ q: question })}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <Card title="Bot-Suche testen">
      <form onSubmit={test} className="flex flex-wrap gap-2">
        <input
          className={`${inputClass} flex-1`}
          placeholder='Frage wie ein Anrufer, z. B. „Was kostet ein Ölwechsel?"'
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          aria-label="Testfrage"
        />
        <Button type="submit" disabled={!question.trim()}>
          Suchen
        </Button>
      </form>
      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
      {hits && (
        <div className="mt-3 text-sm">
          {hits.length === 0 ? (
            <Alert tone="warning">
              Kein Treffer – der Bot würde sagen, dass er dazu keine Information hat, und einen Rückruf anbieten.
            </Alert>
          ) : (
            <ol className="list-decimal space-y-1 pl-5">
              {hits.map((h) => (
                <li key={h.entry.id}>
                  <span className="font-medium">{h.entry.title}</span>{" "}
                  <span className="text-xs text-ink-700">(Relevanz {h.score})</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Card>
  );
}

/** Liest `?neu=<Frage>`; braucht in Next.js 16 eine Suspense-Grenze (siehe `OpenFromUrl`). */
function DraftFromUrl({ onDraft }: { onDraft: (question: string) => void }) {
  const question = useSearchParams().get("neu")?.trim();
  useEffect(() => {
    if (question) onDraft(question.slice(0, 200));
  }, [question, onDraft]);
  return null;
}

function EntryForm({
  existing,
  draft,
  onClose,
  onSaved,
}: {
  existing?: KnowledgeEntry;
  /** Frage eines Anrufers, zu der der Bot nichts fand: Titel und Suchwort vorausgefüllt. */
  draft?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    category: existing?.category ?? ("faq" as KnowledgeCategory),
    title: existing?.title ?? draft ?? "",
    content: existing?.content ?? "",
    keywords: existing?.keywords ?? draft ?? "",
    is_active: existing?.is_active ?? true,
  });
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      if (existing) await api.patch(`/api/knowledge/${existing.id}`, form);
      else await api.post("/api/knowledge", form);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  async function remove() {
    if (!existing || !window.confirm(`Eintrag „${existing.title}“ löschen?`)) return;
    try {
      await api.del(`/api/knowledge/${existing.id}`);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Fehler");
    }
  }

  return (
    <Modal
      title={existing ? "Eintrag bearbeiten" : "Neuer Eintrag"}
      onClose={onClose}
      footer={
        <>
          {existing && (
            <Button variant="danger" onClick={remove}>
              Löschen
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="kb-form">
            Speichern
          </Button>
        </>
      }
    >
      <form id="kb-form" onSubmit={submit} className="space-y-3">
        {draft && !existing && (
          <Alert tone="info">
            Ein Anrufer hat gefragt: „{draft}“. Der Bot fand dazu nichts. Formulieren Sie einen kurzen Titel und tragen
            Sie die Antwort ein – die Frage bleibt als Suchwort stehen.
          </Alert>
        )}
        <Field label="Kategorie">
          <select
            className={inputClass}
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as KnowledgeCategory })}
          >
            {Object.entries(KNOWLEDGE_CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Titel *">
          <input
            required
            minLength={2}
            className={inputClass}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        <Field label="Inhalt *" hint="So formulieren, wie der Bot es am Telefon sagen soll.">
          <textarea
            required
            minLength={2}
            rows={4}
            className={inputClass}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
          />
        </Field>
        <Field label="Suchbegriffe" hint="Kommagetrennt: Synonyme und typische Formulierungen von Anrufern.">
          <input
            className={inputClass}
            value={form.keywords}
            onChange={(e) => setForm({ ...form, keywords: e.target.value })}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />
          Aktiv (der Bot darf diesen Eintrag verwenden)
        </label>
        {error && <Alert>{error}</Alert>}
      </form>
    </Modal>
  );
}
