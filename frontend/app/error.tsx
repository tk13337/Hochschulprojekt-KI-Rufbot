"use client"; // Fehlergrenzen müssen Client-Komponenten sein

import Link from "next/link";
import { useEffect } from "react";

import { Brand } from "@/components/layout/Brand";
import { Button } from "@/components/ui";

/**
 * Auffangseite für unerwartete Fehler (Next.js 16: Props `error` und `retry`).
 * Statt einer leeren Seite sieht der Nutzer eine verständliche Meldung und kann weitermachen.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <Brand />
        <h1 className="mt-6 text-xl font-semibold text-navy-900">Da ist etwas schiefgelaufen</h1>
        <p className="mt-2 text-sm text-navy-700">
          Die Seite ist auf einen unerwarteten Fehler gestoßen. Ihre bereits gespeicherten Gespräche, Termine und Rückrufe
          sind davon nicht betroffen.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => retry()}>Erneut versuchen</Button>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Seite neu laden
          </Button>
          <Link href="/" className="self-center text-sm text-navy-700 hover:underline">
            Zur Startseite
          </Link>
        </div>
      </div>
    </div>
  );
}
