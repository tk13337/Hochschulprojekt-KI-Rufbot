"use client";

/**
 * Anmeldung für Mitarbeitende; leitet nach Erfolg ins Dashboard weiter.
 */

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { Brand } from "@/components/layout/Brand";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Alert, Button, Field, inputClass } from "@/components/ui";
import { ApiError, apiFetch, setToken } from "@/lib/api";
import type { TokenResponse } from "@/lib/types";

/** Anmeldeformular; zeigt Fehlermeldungen des Backends verständlich an. */
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<TokenResponse>("/api/auth/login", {
        method: "POST",
        body: { email, password },
        token: null,
      });
      setToken(res.access_token);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Anmeldung fehlgeschlagen.");
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-900 px-4 font-ui">
      {/* Werkstatt bei Nacht, stark abgedunkelt (KI-generiertes Foto, public/scenes) */}
      <div aria-hidden="true" className="absolute inset-0">
        <Image src="/scenes/login.webp" alt="" fill priority sizes="100vw" className="ken-burns object-cover" />
        <div className="photo-tone" />
        <div className="absolute inset-0 bg-ink-950/40" />
      </div>
      <ThemeToggle className="absolute right-4 top-4 text-ink-100 hover:bg-white/10" />
      <div className="app-theme relative w-full max-w-sm rounded-sm border border-white/10 bg-white/80 p-8 backdrop-blur-2xl motion-safe:animate-rise">
        <span aria-hidden="true" className="hazard-stripe absolute inset-x-8 top-0 h-0.5 rounded-full" />
        <Brand />
        <h1 className="mt-6 text-xl font-semibold text-ink-900">Mitarbeiter-Anmeldung</h1>
        <p className="mt-1 text-sm text-ink-700">Zugang zum Dashboard für Gespräche, Termine und Rückrufe.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="E-Mail" htmlFor="email">
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Passwort" htmlFor="password">
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Anmeldung läuft …" : "Anmelden"}
          </Button>
        </form>
        <Link href="/" className="mt-6 block text-center text-xs text-ink-700 hover:underline">
          Zurück zur Webseite
        </Link>
      </div>
    </div>
  );
}
