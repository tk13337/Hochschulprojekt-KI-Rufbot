"use client";

/**
 * Abschnitte der Firmen-Webseite. Alle Inhalte kommen aus den Firmendaten und der
 * Wissensbasis (öffentliche API) – Webseite und KI-Assistent nennen dadurch immer
 * dieselben Öffnungszeiten, Leistungen und Preise.
 */

import Link from "next/link";

import { PhoneIcon, openCallWidget } from "@/components/site/CallWidget";
import { WEEKDAYS } from "@/lib/labels";
import type { PublicCompany, PublicKnowledgeEntry } from "@/lib/types";

const NAV = [
  { href: "#leistungen", label: "Leistungen" },
  { href: "#preise", label: "Preise" },
  { href: "#kontakt", label: "Öffnungszeiten & Kontakt" },
  { href: "#faq", label: "Häufige Fragen" },
  { href: "#terminstatus", label: "Terminstatus" },
];

/** "NordWerk Kfz-Service (fiktives Testunternehmen)" -> "NordWerk Kfz-Service" */
export function displayName(name: string): string {
  return name.replace(/\s*\(.*?\)\s*$/, "");
}

function SectionTitle({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="mb-8 max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-wider text-bordeaux-700">{eyebrow}</p>
      <h2 className="mt-1 text-2xl font-semibold text-navy-900 sm:text-3xl">{title}</h2>
      {intro && <p className="mt-2 text-navy-700">{intro}</p>}
    </div>
  );
}

export function DemoBanner() {
  return (
    <div className="bg-bordeaux-700 px-4 py-1.5 text-center text-xs text-white">
      Fiktives Testunternehmen eines Hochschulprojekts – keine echte Werkstatt, alle Angaben sind erfunden.
    </div>
  );
}

export function SiteHeader({ name }: { name: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <a href="#top" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-sm font-bold text-white">NW</span>
          <span className="text-base font-semibold text-navy-900">{name}</span>
        </a>
        <nav aria-label="Hauptnavigation" className="hidden items-center gap-6 text-sm text-navy-800 md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="hover:text-bordeaux-700">
              {n.label}
            </a>
          ))}
        </nav>
        <button
          type="button"
          onClick={openCallWidget}
          className="rounded-lg bg-bordeaux-700 px-4 py-2 text-sm font-medium text-white hover:bg-bordeaux-600"
        >
          Termin anfragen
        </button>
      </div>
    </header>
  );
}

export function Hero({ company }: { company: PublicCompany }) {
  return (
    <section id="top" className="bg-navy-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-8 lg:grid-cols-5 lg:py-20">
        <div className="lg:col-span-3">
          <p className="text-sm font-medium uppercase tracking-wider text-bordeaux-100">{company.industry} in Flensburg</p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">Ihre freie Meisterwerkstatt für alle Marken</h1>
          <p className="mt-5 max-w-xl text-lg text-navy-100">{company.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={openCallWidget}
              className="flex items-center gap-2 rounded-lg bg-bordeaux-700 px-5 py-3 font-medium hover:bg-bordeaux-600"
            >
              <PhoneIcon className="h-5 w-5" /> Jetzt anrufen
            </button>
            <a href="#leistungen" className="rounded-lg border border-navy-700 px-5 py-3 font-medium hover:bg-navy-800">
              Leistungen ansehen
            </a>
          </div>
        </div>
        <div className="rounded-2xl bg-navy-800 p-6 lg:col-span-2">
          <p className="text-sm font-semibold">Wir sind für Sie da</p>
          <OpeningHoursTable hours={company.opening_hours} dark />
          <p className="mt-4 border-t border-navy-700 pt-4 text-sm text-navy-100">
            Außerhalb der Öffnungszeiten oder wenn alle Leitungen belegt sind, nimmt unser KI-Assistent Ihre Fragen,
            Terminwünsche und Rückrufbitten entgegen.
          </p>
        </div>
      </div>
    </section>
  );
}

export function OpeningHoursTable({ hours, dark = false }: { hours: PublicCompany["opening_hours"]; dark?: boolean }) {
  return (
    <table className="mt-3 w-full text-sm">
      <tbody>
        {WEEKDAYS.map(({ key, label }) => {
          const ranges = hours[key] ?? [];
          return (
            <tr key={key}>
              <td className={`py-1 ${dark ? "text-navy-100" : "text-navy-700"}`}>{label}</td>
              <td className="py-1 text-right font-medium">
                {ranges.length ? ranges.map(([a, b]) => `${a}–${b} Uhr`).join(", ") : "geschlossen"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function Services({ entries }: { entries: PublicKnowledgeEntry[] }) {
  return (
    <section id="leistungen" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-8">
      <SectionTitle eyebrow="Leistungen" title="Was wir für Ihr Fahrzeug tun" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((e) => (
          <article key={e.id} className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-navy-900">{e.title}</h3>
            <p className="mt-2 text-sm text-navy-800">{e.content}</p>
          </article>
        ))}
      </div>
      <button type="button" onClick={openCallWidget} className="mt-8 text-sm font-medium text-bordeaux-700 hover:underline">
        Termin für eine Leistung anfragen →
      </button>
    </section>
  );
}

export function Prices({ entries }: { entries: PublicKnowledgeEntry[] }) {
  return (
    <section id="preise" className="scroll-mt-20 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
        <SectionTitle
          eyebrow="Preise"
          title="Transparente Preise"
          intro="Der genaue Preis hängt von Ihrem Fahrzeug ab. Einen Kostenvoranschlag erstellen wir kostenlos."
        />
        <ul className="divide-y divide-navy-100 rounded-xl border border-navy-100">
          {entries.map((e) => (
            <li key={e.id} className="grid gap-1 px-5 py-4 sm:grid-cols-3">
              <span className="font-medium text-navy-900">{e.title.replace(/^Preis\s+/, "")}</span>
              <span className="text-sm text-navy-800 sm:col-span-2">{e.content}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">Beispielpreise eines fiktiven Unternehmens.</p>
      </div>
    </section>
  );
}

export function Contact({ company, entries }: { company: PublicCompany; entries: PublicKnowledgeEntry[] }) {
  return (
    <section id="kontakt" className="mx-auto grid max-w-6xl scroll-mt-20 gap-8 px-4 py-16 sm:px-8 lg:grid-cols-2">
      <div>
        <SectionTitle eyebrow="Öffnungszeiten" title="Wann Sie uns erreichen" />
        <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <OpeningHoursTable hours={company.opening_hours} />
          <p className="mt-4 text-sm text-navy-700">Der KI-Assistent ist zusätzlich rund um die Uhr erreichbar.</p>
        </div>
      </div>
      <div>
        <SectionTitle eyebrow="Kontakt" title="So finden Sie uns" />
        <div className="space-y-3 rounded-xl border border-navy-100 bg-white p-6 text-sm shadow-sm">
          <p>
            <span className="text-navy-700">Adresse: </span>
            {company.address}
          </p>
          <p>
            <span className="text-navy-700">Telefon: </span>
            {company.phone}
          </p>
          <p>
            <span className="text-navy-700">E-Mail: </span>
            {company.email}
          </p>
          {entries.map((e) => (
            <p key={e.id} className="border-t border-navy-100 pt-3 text-navy-800">
              <span className="font-medium text-navy-900">{e.title}: </span>
              {e.content}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq({ entries }: { entries: PublicKnowledgeEntry[] }) {
  return (
    <section id="faq" className="scroll-mt-20 bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <SectionTitle eyebrow="Häufige Fragen" title="Gut zu wissen" />
        <div className="divide-y divide-navy-100 rounded-xl border border-navy-100">
          {entries.map((e) => (
            <details key={e.id} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-navy-900">
                {e.title}
                <span className="text-bordeaux-700 transition-transform group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="mt-2 text-sm text-navy-800">{e.content}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter({ company }: { company: PublicCompany }) {
  return (
    <footer className="bg-navy-950 text-sm text-navy-100">
      {/* pb-28: Platz für den schwebenden Hörer-Button, damit er den Login-Link nicht verdeckt */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pb-28 pt-8 sm:px-8">
        <div>
          <p className="font-medium text-white">{company.name}</p>
          <p>{company.address}</p>
          <p className="mt-2 text-xs">Software-Projekt, Hochschule Flensburg, WS 2026/27 – Demonstration des KI-Rufbots.</p>
        </div>
        <Link href="/login" className="rounded-lg border border-navy-700 px-3 py-1.5 text-xs hover:bg-navy-800">
          Mitarbeiter-Login
        </Link>
      </div>
    </footer>
  );
}
