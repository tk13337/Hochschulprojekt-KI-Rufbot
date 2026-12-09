"use client";

/**
 * „Mein Konto“: zeigt Name, E-Mail und Rolle der angemeldeten Person und lässt sie ihr
 * eigenes Passwort ändern. Zur Bestätigung ist das aktuelle Passwort nötig (prüft das Backend).
 */

import { type FormEvent, useState } from "react";

import {
  checkPassword,
  message,
  PasswordFields,
} from "@/components/settings/UserManagement";
import { Alert, Button, Card, Field, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

const EMPTY = { current: "", password: "", repeat: "" };

export function OwnAccount({ user }: { user: User }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setDone(false);
    const problem = checkPassword(form.password, form.repeat);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      await api.post("/api/auth/password", {
        current_password: form.current,
        new_password: form.password,
      });
      setForm(EMPTY);
      setDone(true);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Mein Konto">
      <dl className="mb-5 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-navy-700">Name</dt>
        <dd className="font-medium text-navy-900">{user.full_name}</dd>
        <dt className="text-navy-700">Anmeldename</dt>
        <dd className="text-navy-900">{user.email}</dd>
        <dt className="text-navy-700">Rolle</dt>
        <dd className="text-navy-900">
          {user.role === "admin" ? "Administrator" : "Mitarbeiter"}
        </dd>
      </dl>
      <form
        onSubmit={submit}
        autoComplete="off"
        className="space-y-4 border-t border-navy-100 pt-4"
      >
        <p className="text-sm font-medium text-navy-900">Passwort ändern</p>
        <Field label="Aktuelles Passwort" htmlFor="own-current-password">
          <input
            id="own-current-password"
            type="password"
            required
            autoComplete="current-password"
            className={inputClass}
            value={form.current}
            onChange={(e) => setForm({ ...form, current: e.target.value })}
          />
        </Field>
        <PasswordFields
          label="Neues Passwort"
          idPrefix="own"
          password={form.password}
          repeat={form.repeat}
          onChange={(password, repeat) =>
            setForm({ ...form, password, repeat })
          }
        />
        {error && <Alert>{error}</Alert>}
        {done && (
          <Alert tone="success">
            Ihr Passwort wurde geändert. Beim nächsten Anmelden gilt das neue
            Passwort.
          </Alert>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Wird gespeichert …" : "Passwort ändern"}
        </Button>
      </form>
    </Card>
  );
}
