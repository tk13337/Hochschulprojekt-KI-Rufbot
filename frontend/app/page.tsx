"use client";

import Link from "next/link";

import { Brand } from "@/components/layout/Brand";
import { VoiceDemo } from "@/components/voice/VoiceDemo";
import { useApi } from "@/hooks/useApi";
import { WEEKDAYS } from "@/lib/labels";
import type { PublicCompany } from "@/lib/types";

export default function HomePage() {
  const company = useApi<PublicCompany>("/api/public/company");

  return (
    <div className="min-h-screen">
      <header className="bg-navy-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
          <Brand light />
          <Link href="/login" className="rounded-lg border border-navy-700 px-3 py-1.5 text-sm text-white hover:bg-navy-800">
            Mitarbeiter-Login
          </Link>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-8">
          <p className="text-sm font-medium uppercase tracking-wider text-bordeaux-100">KI-Telefonassistent</p>
          <h1 className="mt-2 max-w-3xl text-3xl font-semibold text-white sm:text-4xl">
            Kein Anruf geht mehr verloren – auch wenn gerade niemand Zeit hat.
          </h1>
          <p className="mt-4 max-w-2xl text-navy-100">
            Der Rufbot beantwortet Fragen aus der Wissensbasis, nimmt Terminwünsche und Rückrufbitten auf und dokumentiert jedes
            Gespräch für Ihr Team. Probieren Sie es mit unserer Demo-Werkstatt aus.
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-10 grid max-w-6xl gap-6 px-4 pb-16 sm:px-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <VoiceDemo />
        </div>
        <aside className="space-y-6">
          <div className="rounded-2xl border border-navy-100 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-navy-900">Demo-Unternehmen</h2>
            {company.data ? (
              <div className="mt-3 space-y-2 text-sm">
                <p className="font-medium">{company.data.name}</p>
                <p className="text-navy-700">{company.data.address}</p>
                <table className="mt-3 w-full text-xs">
                  <tbody>
                    {WEEKDAYS.map(({ key, label }) => {
                      const ranges = company.data!.opening_hours[key] ?? [];
                      return (
                        <tr key={key}>
                          <td className="py-0.5 text-navy-700">{label}</td>
                          <td className="py-0.5 text-right">
                            {ranges.length ? ranges.map(([a, b]) => `${a}–${b}`).join(", ") : "geschlossen"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {company.data.is_demo_data && (
                  <p className="mt-3 rounded-lg bg-bordeaux-50 p-2 text-xs text-bordeaux-800">
                    Alle Unternehmensdaten sind frei erfunden (Testdaten eines Hochschulprojekts).
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-navy-700">{company.error ?? "Wird geladen …"}</p>
            )}
          </div>
          <div className="rounded-2xl border border-navy-100 bg-white p-6 text-sm shadow-sm">
            <h2 className="font-semibold text-navy-900">Probieren Sie zum Beispiel</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-navy-800">
              <li>„Wann haben Sie samstags geöffnet?“</li>
              <li>„Was kostet ein Reifenwechsel?“</li>
              <li>„Ich hätte gern nächste Woche einen Termin zur Inspektion.“</li>
              <li>„Können Sie mich bitte zurückrufen?“</li>
            </ul>
            <p className="mt-4 text-xs text-navy-700">
              Hinweis: Sie sprechen mit einer KI. Audio wird nicht gespeichert. Bitte keine echten personenbezogenen Daten verwenden.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
