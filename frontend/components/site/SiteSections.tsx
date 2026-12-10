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

/** Kleine Überzeile über einer Abschnittsüberschrift. */
export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={`text-xs font-bold uppercase tracking-[0.16em] ${light ? "text-bordeaux-100" : "text-bordeaux-700"}`}>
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
      <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">{title}</h2>
      {intro && <p className="mt-3 text-lg leading-relaxed text-navy-700">{intro}</p>}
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
    <section className="brand-surface brand-deep relative overflow-hidden bg-navy-900 text-white">
      <HeroBackdrop />
      <Container className="relative grid items-center gap-10 py-14 lg:grid-cols-5 lg:py-16">
        <div className="animate-rise lg:col-span-3">
          {breadcrumb && (
            <nav aria-label="Brotkrumen" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-navy-100">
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
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            {title}
          </h1>
          {intro && <div className="mt-5 max-w-xl text-lg leading-relaxed text-navy-100">{intro}</div>}
        </div>
        {aside && <div className="animate-rise [animation-delay:120ms] lg:col-span-2">{aside}</div>}
      </Container>
    </section>
  );
}

/** Dezentes Raster + Farbverläufe hinter dunklen Kopfbereichen. */
export function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-bordeaux-700/30 blur-3xl" />
      <div className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-navy-700/60 blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:48px_48px]" />
    </div>
  );
}

/** Knopf, der das Gesprächsfenster der Sprach-KI öffnet. */
export function CallButton({ children = "Jetzt anrufen", large = false }: { children?: ReactNode; large?: boolean }) {
  return (
    <button
      type="button"
      onClick={openCallWidget}
      className={`brand-surface inline-flex items-center gap-2 rounded-full bg-bordeaux-700 font-semibold text-white shadow-lg shadow-bordeaux-700/25 transition hover:-translate-y-0.5 hover:bg-bordeaux-600 ${
        large ? "px-7 py-3.5 text-base" : "px-5 py-2.5 text-sm"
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
      className="group flex flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-navy-900/10"
    >
      <div className="bg-gradient-to-br from-navy-50 to-white px-6 pt-6">
        <ServiceIllustration
          kind={service.kind}
          label={`Illustration ${service.name}`}
          className="mx-auto h-36 w-full max-w-[15rem] transition duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-navy-900">{service.name}</h3>
          {service.priceFrom && (
            <span className="shrink-0 rounded-full bg-bordeaux-50 px-2.5 py-1 text-xs font-semibold text-bordeaux-700">
              {service.priceFrom}
            </span>
          )}
        </div>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-700">{service.teaser}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-bordeaux-700">
          Mehr erfahren <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

/** Auffälliger Abschluss-Block: zum KI-Assistenten. */
export function CtaBand({ title, text }: { title: string; text: string }) {
  return (
    <section className="py-16">
      <Container>
        <div className="brand-surface relative overflow-hidden rounded-3xl bg-bordeaux-700 px-6 py-12 text-white sm:px-12">
          <div aria-hidden="true" className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
          <div aria-hidden="true" className="absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-bordeaux-800/60" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
              <p className="mt-2 text-bordeaux-100">{text}</p>
            </div>
            <button
              type="button"
              onClick={openCallWidget}
              className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-semibold text-bordeaux-700 shadow-lg transition hover:-translate-y-0.5"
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
    <div className="divide-y divide-navy-100 overflow-hidden rounded-2xl border border-navy-100 bg-white">
      {entries.map((e) => (
        <details key={e.id} className="group px-6 py-5 open:bg-navy-50/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-semibold text-navy-900">
            {e.title}
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-50 text-bordeaux-700 transition-transform group-open:rotate-45"
              aria-hidden="true"
            >
              +
            </span>
          </summary>
          <p className="mt-3 max-w-2xl leading-relaxed text-navy-800">{e.content}</p>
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
