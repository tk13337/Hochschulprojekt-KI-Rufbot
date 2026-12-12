"use client";

/**
 * Wiederverwendbare Bausteine der Firmen-Webseite (Seitenkopf, Leistungskarten, Aufruf zum Anruf …).
 * Alle Inhalte kommen aus Firmendaten und Wissensbasis – Webseite und KI-Assistent nennen
 * dadurch immer dieselben Öffnungszeiten, Leistungen und Preise.
 */

import Link from "next/link";
import type { ReactNode } from "react";

import { PhoneIcon, openCallWidget } from "@/components/site/CallWidget";
import { IconArrowRight, ServiceIllustration } from "@/components/site/illustrations";
import { Loading } from "@/components/ui";
import type { ServiceView } from "@/lib/services";
import type { PublicKnowledgeEntry } from "@/lib/types";

/** Zentrierter Inhaltsbereich mit einheitlicher Breite. */
export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-4 sm:px-8 ${className}`}>{children}</div>;
}

/** Kleine Überzeile über einer Abschnittsüberschrift, mit kurzem Strich davor (wie eine Markierung). */
export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p
      className={`flex items-center gap-3 font-display text-sm font-bold uppercase tracking-[0.18em] ${light ? "text-rust-100" : "text-rust-700"}`}
    >
      <span aria-hidden="true" className="h-0.5 w-8 bg-current" />
      {children}
    </p>
  );
}

/** Abschnittsüberschrift mit Überzeile und optionalem Einleitungstext. */
export function SectionTitle({
  eyebrow,
  title,
  intro,
  center = false,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  center?: boolean;
}) {
  return (
    <div className={`mb-10 max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-none tracking-tight text-ink-900 sm:text-5xl">
        {title}
      </h2>
      {intro && <p className="mt-3 text-lg leading-relaxed text-ink-700">{intro}</p>}
    </div>
  );
}

/** Kopfbereich von Unterseiten (dunkel, mit optionaler Illustration und Brotkrumen). */
export function PageHero({
  eyebrow,
  title,
  intro,
  aside,
  breadcrumb,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  aside?: ReactNode;
  breadcrumb?: { href: string; label: string }[];
}) {
  return (
    <section className="brand-surface brand-deep relative overflow-hidden bg-ink-900 text-white">
      <HeroBackdrop />
      <Container className="relative grid items-center gap-10 py-14 lg:grid-cols-5 lg:py-16">
        <div className="animate-rise lg:col-span-3">
          {breadcrumb && (
            <nav aria-label="Brotkrumen" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-ink-100">
              {breadcrumb.map((b) => (
                <span key={b.href} className="flex items-center gap-2">
                  <Link href={b.href} className="hover:text-white hover:underline">
                    {b.label}
                  </Link>
                  <span aria-hidden="true">/</span>
                </span>
              ))}
            </nav>
          )}
          <Eyebrow light>{eyebrow}</Eyebrow>
          <h1 className="mt-4 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-6xl">
            {title}
          </h1>
          {intro && <div className="mt-5 max-w-xl text-lg leading-relaxed text-ink-100">{intro}</div>}
        </div>
        {aside && <div className="animate-rise [animation-delay:120ms] lg:col-span-2">{aside}</div>}
      </Container>
    </section>
  );
}

/** Riffelblech-Struktur hinter dunklen Kopfbereichen und Warnstreifen als untere Kante. */
export function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="tread-plate absolute inset-0" />
      <div className="hazard-stripe absolute inset-x-0 bottom-0 h-2" />
    </div>
  );
}

/** Knopf, der das Gesprächsfenster der Sprach-KI öffnet. */
export function CallButton({ children = "Jetzt anrufen", large = false }: { children?: ReactNode; large?: boolean }) {
  return (
    <button
      type="button"
      onClick={openCallWidget}
      className={`brand-surface inline-flex items-center gap-2 rounded-md bg-rust-700 font-display font-bold uppercase tracking-wide text-white transition hover:bg-rust-600 ${
        large ? "px-7 py-3.5 text-lg" : "px-5 py-2.5 text-base"
      }`}
    >
      <PhoneIcon className="h-5 w-5" /> {children}
    </button>
  );
}

/** Karte einer Leistung mit Bild, Kurztext und Link zur Detailseite. */
export function ServiceCard({ service }: { service: ServiceView }) {
  return (
    <Link
      href={`/leistungen/${service.slug}`}
      className="group flex flex-col overflow-hidden rounded-md border border-ink-100 border-t-4 border-t-ink-900 bg-white transition-colors duration-200 hover:border-t-rust-700"
    >
      <div className="bg-ink-50 px-6 pt-6">
        <ServiceIllustration
          kind={service.kind}
          label={`Illustration ${service.name}`}
          className="mx-auto h-36 w-full max-w-[15rem] transition duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-2xl font-bold uppercase leading-tight text-ink-900">{service.name}</h3>
          {service.priceFrom && (
            <span className="shrink-0 rounded-sm border border-rust-700 px-2 py-0.5 text-xs font-semibold text-rust-700">
              {service.priceFrom}
            </span>
          )}
        </div>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-700">{service.teaser}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-rust-700">
          Mehr erfahren <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

/** Abschluss-Block zum KI-Assistenten: dunkle Fläche mit Warnstreifen-Kante. */
export function CtaBand({ title, text }: { title: string; text: string }) {
  return (
    <section className="py-16">
      <Container>
        <div className="brand-surface brand-deep relative overflow-hidden rounded-md bg-ink-900 px-6 pb-14 pt-12 text-white sm:px-12">
          <div aria-hidden="true" className="tread-plate absolute inset-0" />
          <div aria-hidden="true" className="hazard-stripe absolute inset-x-0 bottom-0 h-3" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-bold uppercase leading-none sm:text-4xl">{title}</h2>
              <p className="mt-3 text-ink-100">{text}</p>
            </div>
            <button
              type="button"
              onClick={openCallWidget}
              className="inline-flex items-center gap-2 rounded-md bg-rust-700 px-7 py-3.5 font-display text-lg font-bold uppercase tracking-wide text-white transition hover:bg-rust-600"
            >
              <PhoneIcon className="h-5 w-5" /> KI-Assistent anrufen
            </button>
          </div>
        </div>
      </Container>
    </section>
  );
}

/** Aufklappbare Liste von Wissenseinträgen. */
export function FaqList({ entries }: { entries: PublicKnowledgeEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <div className="divide-y divide-ink-100 overflow-hidden rounded-md border border-ink-100 bg-white">
      {entries.map((e) => (
        <details key={e.id} className="group px-6 py-5 open:bg-ink-50/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-semibold text-ink-900">
            {e.title}
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-50 text-rust-700 transition-transform group-open:rotate-45"
              aria-hidden="true"
            >
              +
            </span>
          </summary>
          <p className="mt-3 max-w-2xl leading-relaxed text-ink-800">{e.content}</p>
        </details>
      ))}
    </div>
  );
}

/** Ladeanzeige für öffentliche Seiten. */
export function PageLoading() {
  return (
    <div className="py-24">
      <Loading text="Seite wird geladen …" />
    </div>
  );
}
