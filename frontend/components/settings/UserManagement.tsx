"use client";

/**
 * Benutzerverwaltung (nur Administratoren): anlegen, Rolle ändern, Passwort zurücksetzen,
 * aktivieren/deaktivieren, löschen.
 *
 * - Formulare tragen `autoComplete="off"` / `"new-password"`, damit der Browser nicht die
 *   gespeicherte Anmeldung des Admins einträgt.
 * - Schutzregeln (nicht selbst aussperren, letzter Admin bleibt) prüft das Backend; dessen
 *   Fehlermeldung wird angezeigt.
 */

import { type FormEvent, useState } from "react";

import { Alert, Badge, Button, Card, Field, Loading, Modal, Table, inputClass } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { ApiError, api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { User, UserRole } from "@/lib/types";

const ROLE_LABELS: Record<UserRole, string> = { admin: "Administrator", staff: "Mitarbeiter" };
const MIN_PASSWORD = 10;

/** Fehlermeldung für die Anzeige: Text des Backends oder ein allgemeiner Hinweis. */
export function message(err: unknown): string {
  return err instanceof ApiError ? err.message : "Unerwarteter Fehler.";
}

/** Passwort + Wiederholung; gibt eine Fehlermeldung zurück oder null. */
export function checkPassword(password: string, repeat: string): string | null {
  if (password.length < MIN_PASSWORD) return `Das Passwort muss mindestens ${MIN_PASSWORD} Zeichen lang sein.`;
  if (password !== repeat) return "Die beiden Passwörter stimmen nicht überein.";
  return null;
}

/** Eingabefelder für Passwort und Wiederholung. */
export function PasswordFields({
  password,
  repeat,
  onChange,
  label = "Passwort",
  idPrefix = "user",
}: {
  password: string;
  repeat: string;
  onChange: (password: string, repeat: string) => void;
  label?: string;
  idPrefix?: string;
}) {
  const [visible, setVisible] = useState(false);
  const type = visible ? "text" : "password";
  return (
    <>
      <Field label={`${label} (mind. ${MIN_PASSWORD} Zeichen)`} htmlFor={`${idPrefix}-password`}>
        <input
          id={`${idPrefix}-password`}
          type={type}
          required
          minLength={MIN_PASSWORD}
          autoComplete="new-password"
          className={inputClass}
          value={password}
          onChange={(e) => onChange(e.target.value, repeat)}
        />
      </Field>
      <Field label={`${label} wiederholen`} htmlFor={`${idPrefix}-password-repeat`}>
        <input
          id={`${idPrefix}-password-repeat`}
          type={type}
          required
          autoComplete="new-password"
          className={inputClass}
          value={repeat}
          onChange={(e) => onChange(password, e.target.value)}
        />
      </Field>
      <label className="flex items-center gap-2 text-xs text-navy-700">
        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
        Passwort anzeigen
      </label>
    </>
  );
}

function CreateUserDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (user: User) => void }) {
  const [form, setForm] = useState({ full_name: "", email: "", role: "staff" as UserRole, password: "", repeat: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = checkPassword(form.password, form.repeat);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      const user = await api.post<User>("/api/users", {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        role: form.role,
        password: form.password,
      });
      onCreated(user);
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Neuen Benutzer anlegen"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Abbrechen
          </Button>
          <Button type="submit" form="create-user" disabled={busy}>
            {busy ? "Wird angelegt …" : "Benutzer anlegen"}
          </Button>
        </>
      }
    >
      <form id="create-user" onSubmit={submit} autoComplete="off" className="space-y-4">
        <Field label="Vor- und Nachname" htmlFor="user-name">
          <input
            id="user-name"
            required
            minLength={2}
            autoComplete="off"
            className={inputClass}
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
        </Field>
        <Field label="E-Mail-Adresse (Anmeldename)" htmlFor="user-email">
          <input
            id="user-email"
            type="email"
            required
            autoComplete="off"
            className={inputClass}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field
          label="Rolle"
          htmlFor="user-role"
          hint="Administratoren können zusätzlich Einstellungen ändern und Benutzer verwalten."
        >
          <select
            id="user-role"
            className={inputClass}
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
          >
            <option value="staff">{ROLE_LABELS.staff}</option>
            <option value="admin">{ROLE_LABELS.admin}</option>
          </select>
        </Field>
        <PasswordFields
          password={form.password}
          repeat={form.repeat}
          onChange={(password, repeat) => setForm({ ...form, password, repeat })}
        />
        {error && <Alert>{error}</Alert>}
      </form>
    </Modal>
  );
}

function ResetPasswordDialog({ user, onClose, onDone }: { user: User; onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = checkPassword(password, repeat);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      await api.patch(`/api/users/${user.id}`, { password });
      onDone();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={`Neues Passwort für ${user.full_name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Abbrechen
          </Button>
          <Button type="submit" form="reset-password" disabled={busy}>
            Passwort speichern
          </Button>
        </>
      }
    >
      <form id="reset-password" onSubmit={submit} autoComplete="off" className="space-y-4">
        <p className="text-sm text-navy-700">
          Teilen Sie das neue Passwort der Person persönlich mit. Sie meldet sich damit unter „Mitarbeiter-Login“ an.
        </p>
        <PasswordFields
          password={password}
          repeat={repeat}
          onChange={(p, r) => {
            setPassword(p);
            setRepeat(r);
          }}
        />
        {error && <Alert>{error}</Alert>}
      </form>
    </Modal>
  );
}

/** Benutzerverwaltung für Admins: Konten anlegen, Rolle ändern, Passwort zurücksetzen, löschen (US-20). */
export function UserManagement({ currentUserId }: { currentUserId: number }) {
  const users = useApi<User[]>("/api/users");
  const [creating, setCreating] = useState(false);
  const [resetFor, setResetFor] = useState<User | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, success: string) {
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(success);
      await users.reload();
    } catch (err) {
      setError(message(err));
    }
  }

  function remove(u: User) {
    if (!window.confirm(`Benutzer „${u.full_name}“ (${u.email}) endgültig löschen?`)) return;
    void run(() => api.del(`/api/users/${u.id}`), `${u.full_name} wurde gelöscht.`);
  }

  return (
    <Card
      title="Benutzer"
      actions={
        <Button size="sm" onClick={() => setCreating(true)}>
          Neuer Benutzer
        </Button>
      }
    >
      {notice && (
        <div className="mb-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}
      {users.loading && <Loading />}
      {users.error && <Alert>{users.error}</Alert>}
      {users.data && (
        <Table head={["Name", "Rolle", "Status", ""]}>
          {users.data.map((u) => {
            const self = u.id === currentUserId;
            return (
              <tr key={u.id}>
                <td className="px-3 py-3">
                  <span className="font-medium text-navy-900">{u.full_name}</span>
                  {self && <span className="ml-2 text-xs text-navy-700">(Sie)</span>}
                  <div className="text-xs text-navy-700">{u.email}</div>
                  <div className="text-xs text-navy-700/70">seit {formatDate(u.created_at)}</div>
                </td>
                <td className="px-3 py-3">
                  {self ? (
                    ROLE_LABELS[u.role]
                  ) : (
                    <select
                      aria-label={`Rolle von ${u.full_name}`}
                      className={`${inputClass} !w-auto !py-1.5`}
                      value={u.role}
                      onChange={(e) =>
                        run(
                          () => api.patch(`/api/users/${u.id}`, { role: e.target.value }),
                          `${u.full_name} ist jetzt ${ROLE_LABELS[e.target.value as UserRole]}.`,
                        )
                      }
                    >
                      <option value="staff">{ROLE_LABELS.staff}</option>
                      <option value="admin">{ROLE_LABELS.admin}</option>
                    </select>
                  )}
                </td>
                <td className="px-3 py-3">
                  <Badge tone={u.is_active ? "success" : "neutral"}>{u.is_active ? "aktiv" : "deaktiviert"}</Badge>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setResetFor(u)}>
                      Passwort
                    </Button>
                    {!self && (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            run(
                              () => api.patch(`/api/users/${u.id}`, { is_active: !u.is_active }),
                              `${u.full_name} wurde ${u.is_active ? "deaktiviert" : "aktiviert"}.`,
                            )
                          }
                        >
                          {u.is_active ? "Deaktivieren" : "Aktivieren"}
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => remove(u)}>
                          Löschen
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </Table>
      )}

      {creating && (
        <CreateUserDialog
          onClose={() => setCreating(false)}
          onCreated={(u) => {
            setCreating(false);
            setError(null);
            setNotice(
              `${u.full_name} wurde als ${ROLE_LABELS[u.role]} angelegt und kann sich jetzt mit ${u.email} anmelden.`,
            );
            void users.reload();
          }}
        />
      )}
      {resetFor && (
        <ResetPasswordDialog
          user={resetFor}
          onClose={() => setResetFor(null)}
          onDone={() => {
            setNotice(`Neues Passwort für ${resetFor.full_name} gespeichert.`);
            setResetFor(null);
          }}
        />
      )}
    </Card>
  );
}
