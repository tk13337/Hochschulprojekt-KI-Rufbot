"use client";

/**
 * Gemeinsamer Rahmen aller Seiten der Firmen-Webseite: Kopfzeile mit Navigation, Fußzeile,
 * Anruf-Widget und die Daten aus Firmendaten + Wissensbasis (einmal geladen, für alle Seiten).
 *
 * Der Rahmen liegt im Layout der Seitengruppe und bleibt beim Seitenwechsel bestehen –
 * ein laufendes Gespräch mit dem KI-Assistenten bricht beim Navigieren also nicht ab.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";

import { CallWidget, PhoneIcon, openCallWidget } from "@/components/site/CallWidget";
import { IconClose, IconMenu, IconUser } from "@/components/site/illustrations";
import { pillPrimary } from "@/components/site/SiteSections";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Alert } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { WEEKDAYS } from "@/lib/labels";
import { type ServiceView, buildServices } from "@/lib/services";
import type { PublicCompany, PublicKnowledgeEntry } from "@/lib/types";

const FALLBACK_NAME = "NordWerk Kfz-Service";

export const NAV = [
  { href: "/leistungen", label: "Leistungen" },
  { href: "/kontakt", label: "Kontakt & Anfahrt" },
  { href: "/faq", label: "Häufige Fragen" },
  { href: "/termin", label: "Terminstatus" },
];

/** Entfernt einen Klammerzusatz am Ende, z. B. "NordWerk Kfz-Service (Zusatz)" -> "NordWerk Kfz-Service" */
export function displayName(name: string): string {
  return name.replace(/\s*\(.*?\)\s*$/, "");
}

export interface SiteData {
  company: PublicCompany;
  knowledge: PublicKnowledgeEntry[];
  name: string;
  services: ServiceView[];
}

const SiteContext = createContext<SiteData | null>(null);

/** Daten der Webseite; `null`, solange sie noch laden. */
export function useSite(): SiteData | null {
  return useContext(SiteContext);
}

/** Rahmen der Webseite: lädt die Firmendaten und zeigt Kopf- und Fußzeile. */
export function SiteShell({ children }: { children: ReactNode }) {
  const company = useApi<PublicCompany>("/api/public/company");
  const knowledge = useApi<PublicKnowledgeEntry[]>("/api/public/knowledge");

  const site = useMemo<SiteData | null>(() => {
    if (!company.data || !knowledge.data) return null;
    return {
      company: company.data,
      knowledge: knowledge.data,
      name: displayName(company.data.name),
      services: buildServices(knowledge.data),
    };
  }, [company.data, knowledge.data]);

  const error = company.error ?? knowledge.error;
  const name = site?.name ?? FALLBACK_NAME;

  return (
    <SiteContext.Provider value={site}>
      <div className="app-theme flex min-h-screen flex-col bg-white">
        <SiteHeader name={name} />
        <main className="flex-1 overflow-x-clip">
          {error ? (
            <div className="mx-auto max-w-lg p-10">
              <Alert title="Die Webseite konnte nicht geladen werden">{error}</Alert>
            </div>
          ) : (
            children
          )}
        </main>
        {site && <SiteFooter site={site} />}
        <CallWidget companyName={name} />
      </div>
    </SiteContext.Provider>
  );
}

/** Logo der Werkstatt mit Firmennamen. */
export function Logo({ name, light = false }: { name: string; light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex h-10 w-10 items-center justify-center border font-display text-lg ${light ? "border-white/60 text-white" : "border-ink-900 text-ink-900"}`}
      >
        NW
      </span>
      <span className="leading-tight">
        <span
          className={`block font-display text-xl font-extrabold uppercase leading-none ${light ? "text-white" : "text-ink-900"}`}
        >
          {name.replace(/ Kfz-Service$/, "")}
        </span>
        <span
          className={`block whitespace-nowrap text-[11px] uppercase tracking-[0.14em] max-[359px]:tracking-[0.04em] ${light ? "text-ink-100" : "text-ink-700"}`}
        >
          Kfz-Service · Flensburg
        </span>
      </span>
    </span>
  );
}

function isActive(pathname: string | null, href: string): boolean {
  return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
}

/** `true`, sobald die Seite weiter als `px` Pixel nach unten gescrollt ist. */
function useScrolledPast(px: number): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const update = () => setPast(window.scrollY > px);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [px]);
  return past;
}

/** Kopfzeile der Webseite mit Navigation, Menü fürs Handy und Login. */
export function SiteHeader({ name }: { name: string }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrolledPast(80);
  // Auf der Startseite liegt die Kopfzeile durchsichtig über dem Foto, bis man scrollt
  const overlay = pathname === "/" && !scrolled && !menuOpen;

  return (
    <header
      className={`top-0 z-40 border-b-2 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        pathname === "/" ? "fixed inset-x-0" : "sticky"
      } ${overlay ? "brand-surface brand-deep border-transparent bg-linear-to-b from-black/55 to-transparent" : "border-ink-900 bg-white"}`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link href="/" aria-label={`${name} – Startseite`} onClick={() => setMenuOpen(false)}>
          <Logo name={name} light={overlay} />
        </Link>
        <nav aria-label="Hauptnavigation" className="hidden items-center gap-1 text-sm lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(pathname, n.href) ? "page" : undefined}
              className={`whitespace-nowrap rounded-[2px] px-2 py-2 text-[13px] font-medium xl:px-3 xl:text-sm transition-colors ${
                isActive(pathname, n.href)
                  ? "bg-ink-50 text-rust-700"
                  : overlay
                    ? "text-white/90 hover:bg-white/10 hover:text-white"
                    : "text-ink-800 hover:bg-ink-50 hover:text-ink-900"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle
            className={`rounded-full ${overlay ? "text-white hover:bg-white/10" : "text-ink-800 hover:bg-ink-50"}`}
          />
          <Link
            href="/login"
            aria-label="Mitarbeiter-Login"
            title="Mitarbeiter-Login"
            className={`hidden items-center gap-2 whitespace-nowrap rounded-[2px] border px-3 py-2.5 text-sm font-semibold transition-colors sm:flex xl:px-4 ${
              overlay ? "border-white/40 text-white hover:bg-white/10" : "border-ink-100 text-ink-900 hover:bg-ink-50"
            }`}
          >
            <IconUser className="h-4 w-4" />
            <span className="sm:inline lg:hidden xl:inline">Mitarbeiter-Login</span>
          </Link>
          <button
            type="button"
            onClick={openCallWidget}
            className={`${pillPrimary} whitespace-nowrap px-4 py-2.5 text-[11px] tracking-[0.1em] hover:tracking-[0.1em] max-sm:hidden xl:px-5 xl:text-xs xl:tracking-[0.18em] xl:hover:tracking-[0.18em]`}
          >
            <PhoneIcon className="h-4 w-4" /> Termin anfragen
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Menü schließen" : "Menü öffnen"}
            className={`rounded-full p-2 lg:hidden ${overlay ? "text-white hover:bg-white/10" : "text-ink-900 hover:bg-ink-50"}`}
          >
            {menuOpen ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile Navigation"
          className="border-t border-ink-100 bg-white px-4 pb-4 lg:hidden"
        >
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setMenuOpen(false)}
              className={`block rounded-[2px] px-4 py-3 font-medium ${
                isActive(pathname, n.href) ? "bg-ink-50 text-rust-700" : "text-ink-900"
              }`}
            >
              {n.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              openCallWidget();
            }}
            className={`${pillPrimary} mt-2 flex w-full px-5 py-3.5 text-base tracking-wide`}
          >
            <PhoneIcon className="h-4 w-4" /> Jetzt anrufen
          </button>
          <Link
            href="/login"
            onClick={() => setMenuOpen(false)}
            className="mt-2 block rounded-[2px] border border-ink-100 px-5 py-3.5 text-center font-semibold text-ink-900"
          >
            Mitarbeiter-Login
          </Link>
        </nav>
      )}
    </header>
  );
}

/** Tabelle der Öffnungszeiten je Wochentag. */
export function OpeningHoursTable({ hours, dark = false }: { hours: PublicCompany["opening_hours"]; dark?: boolean }) {
  return (
    <table className="w-full text-sm">
      <tbody>
        {WEEKDAYS.map(({ key, label }) => {
          const ranges = hours[key] ?? [];
          return (
            <tr key={key} className={dark ? "" : "border-b border-ink-100 last:border-0"}>
              <td className={`py-1.5 ${dark ? "text-ink-100" : "text-ink-700"}`}>{label}</td>
              <td
                className={`py-1.5 text-right font-medium ${ranges.length ? "" : dark ? "text-ink-100/70" : "text-ink-700/70"}`}
              >
                {ranges.length ? ranges.map(([a, b]) => `${a}–${b} Uhr`).join(", ") : "geschlossen"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function SiteFooter({ site }: { site: SiteData }) {
  const { company, name } = site;
  return (
    <footer className="brand-surface brand-deep relative bg-ink-950 text-sm text-ink-100">
      <div aria-hidden="true" className="hazard-stripe h-2" />
      {/* pb-28: Platz für den schwebenden Hörer-Button, damit er keine Links verdeckt */}
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-10 pt-14 sm:px-8 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo name={name} light />
          <p className="mt-4 leading-relaxed">{company.description}</p>
        </div>
        <div>
          <p className="font-display text-lg font-bold uppercase tracking-wide text-white">Kontakt</p>
          <p className="mt-3">{company.address}</p>
          <p className="mt-1">{company.phone}</p>
          <p className="mt-1">{company.email}</p>
        </div>
        <div>
          <p className="font-display text-lg font-bold uppercase tracking-wide text-white">Öffnungszeiten</p>
          <div className="mt-2">
            <OpeningHoursTable hours={company.opening_hours} dark />
          </div>
        </div>
        <div>
          <p className="font-display text-lg font-bold uppercase tracking-wide text-white">Seiten</p>
          <ul className="mt-3 space-y-2">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-white">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pb-28 pt-6 text-xs sm:px-8">
          <p>© {company.name} · Freie Kfz-Meisterwerkstatt in Flensburg</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/impressum" className="hover:text-white">
              Impressum
            </Link>
            <Link href="/datenschutz" className="hover:text-white">
              Datenschutz
            </Link>
            <Link href="/login" className="rounded-[2px] border border-ink-700 px-4 py-1.5 hover:bg-ink-800">
              Mitarbeiter-Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
