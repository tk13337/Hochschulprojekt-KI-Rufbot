"use client";

/**
 * Wiederverwendbare Bausteine der Firmen-Webseite (Seitenkopf, Leistungskarten, Aufruf zum Anruf …).
 * Alle Inhalte kommen aus Firmendaten und Wissensbasis – Webseite und KI-Assistent nennen
 * dadurch immer dieselben Öffnungszeiten, Leistungen und Preise.
 */

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { PhoneIcon, openCallWidget } from "@/components/site/CallWidget";
import { IconArrowRight } from "@/components/site/illustrations";
import { Reveal } from "@/components/site/motion";
import { Loading } from "@/components/ui";
import { type ServiceView, servicePhoto } from "@/lib/services";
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
    <Reveal className={`mb-10 max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-none tracking-tight text-ink-900 sm:text-5xl">
        {title}
      </h2>
      {intro && <p className="mt-3 text-lg leading-relaxed text-ink-700">{intro}</p>}
    </Reveal>
  );
}

/** Kopfbereich von Unterseiten (dunkel, mit Werkstattfoto im Hintergrund, optionaler Illustration und Brotkrumen). */
export function PageHero({
  eyebrow,
  title,
  intro,
  aside,
  breadcrumb,
  image = "/scenes/handwerk.webp",
}: {
  image?: string;
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  aside?: ReactNode;
  breadcrumb?: { href: string; label: string }[];
}) {
  return (
    <section className="brand-surface brand-deep relative overflow-hidden bg-ink-900 text-white">
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <Image src={image} alt="" fill priority sizes="100vw" className="ken-burns object-cover opacity-60" />
        <div aria-hidden="true" className="photo-tone" />
        <div className="absolute inset-0 bg-linear-to-r from-ink-900 via-ink-900/70 to-ink-900/15" />
      </div>
      <HeroBackdrop />
      <Container className="relative grid items-center gap-10 py-16 lg:grid-cols-5 lg:py-24">
        <div className="min-w-0 animate-rise lg:col-span-3">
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
          <h1 className="mt-4 font-display text-4xl uppercase leading-[0.95] sm:text-6xl">{title}</h1>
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

/**
 * Einheitliche Knöpfe der Webseite: schmale, eckige Flächen in gesperrten Großbuchstaben.
 * `pillPrimary` gefüllt in Sand/Bronze, `pillGlass` als feine helle Linie für Fotos und dunkle Flächen,
 * `pillOutline` als feine Linie auf normalen Flächen. Größe über `pillLarge` bzw. `pillSmall`.
 * (Die Namen stammen aus dem früheren runden Design.)
 */
// magnetic: der Knopf folgt dem Zeiger ein Stück (components/site/fx.tsx); Optik in globals.css (.btn-*)
const PILL =
  "group/pill inline-flex items-center justify-center gap-3 rounded-none font-sans font-semibold uppercase tracking-[0.18em]";
export const pillPrimary = `${PILL} btn-solid`;
export const pillGlass = `${PILL} btn-line-light`;
export const pillOutline = `${PILL} btn-line`;
export const pillLarge = "px-8 py-4 text-sm";
export const pillSmall = "px-6 py-3 text-xs";

/** Symbol am Anfang eines Knopfs, durch eine feine Linie vom Text getrennt. */
export function PillIcon({ children }: { children: ReactNode }) {
  return (
    <span className="-my-1 flex shrink-0 items-center border-r border-current/30 pr-3 [&_svg]:h-4 [&_svg]:w-4">
      {children}
    </span>
  );
}

/** Knopf, der das Gesprächsfenster der Sprach-KI öffnet. */
export function CallButton({ children = "Jetzt anrufen", large = false }: { children?: ReactNode; large?: boolean }) {
  return (
    <button type="button" onClick={openCallWidget} className={`${pillPrimary} ${large ? pillLarge : pillSmall}`}>
      <PillIcon>
        <PhoneIcon className="h-5 w-5" />
      </PillIcon>
      {children}
    </button>
  );
}

/** Karte einer Leistung mit Bild, Kurztext und Link zur Detailseite; hebt sich beim Darüberfahren an. */
export function ServiceCard({ service }: { service: ServiceView }) {
  return (
    <Link
      href={`/leistungen/${service.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-sm border border-ink-100 bg-white hover:-translate-y-1.5 hover:border-rust-700/40 motion-reduce:hover:translate-y-0"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-ink-950">
        <Image
          src={servicePhoto(service.slug)}
          alt={`Foto ${service.name}`}
          fill
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition duration-700 ease-out group-hover:scale-110 motion-reduce:group-hover:scale-100"
        />
        <div aria-hidden="true" className="photo-tone transition-opacity duration-700 group-hover:opacity-40" />
        {/* Abdunklung unten und Neonlicht beim Darüberfahren */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_100%,rgb(34_211_238/0.45),transparent_65%)] opacity-0 mix-blend-screen transition-opacity duration-500 group-hover:opacity-100"
        />
        {service.priceFrom && (
          <span className="brand-surface absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-rust-700 shadow-md shadow-black/20 backdrop-blur">
            {service.priceFrom}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-7">
        <h3 className="font-display text-2xl font-bold uppercase leading-tight tracking-tight text-ink-900">
          {service.name}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-700">{service.teaser}</p>
        <span className="mt-6 inline-flex items-center gap-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-ink-900">
          <span className="flex h-10 w-10 items-center justify-center rounded-full hover-accent-fill border border-ink-100 text-rust-700 transition duration-300">
            <IconArrowRight className="h-4 w-4 transition duration-300 group-hover:translate-x-0.5" />
          </span>
          Mehr erfahren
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
        <div className="brand-surface brand-deep relative overflow-hidden rounded-sm bg-ink-900 px-6 pb-14 pt-12 text-white sm:px-12">
          <div aria-hidden="true" className="tread-plate absolute inset-0" />
          <div aria-hidden="true" className="hazard-stripe absolute inset-x-0 bottom-0 h-3" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-bold uppercase leading-none sm:text-4xl">{title}</h2>
              <p className="mt-3 text-ink-100">{text}</p>
            </div>
            <CallButton large>KI-Assistent anrufen</CallButton>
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
    <div className="divide-y divide-ink-100 overflow-hidden rounded-sm border border-ink-100 bg-white">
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
