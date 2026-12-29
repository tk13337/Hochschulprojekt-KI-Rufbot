/**
 * Leistungskatalog der Firmen-Webseite.
 *
 * Die Inhalte stammen vollständig aus der Wissensbasis. Der Katalog legt nur fest, welche Einträge
 * zu welcher Leistung gehören (über den Anfang des Titels, z. B. „Inspektion“, „Preis Inspektion“,
 * „Inspektion: Ablauf und Dauer“), unter welcher Adresse die Leistung erscheint und welche
 * Illustration sie bekommt. Ändern Mitarbeiter einen Eintrag im Dashboard, ändert sich die Webseite mit.
 */

import type { KnowledgeCategory, PublicKnowledgeEntry } from "./types";

export type IllustrationKind =
  | "inspektion"
  | "reifen"
  | "hu"
  | "klima"
  | "oel"
  | "bremsen"
  | "batterie"
  | "holbring"
  | "unfall"
  | "elektro"
  | "allgemein";

export interface ServiceDefinition {
  slug: string;
  name: string;
  kind: IllustrationKind;
  /** Titelanfänge der zugehörigen Wissenseinträge (ohne „Preis “) */
  prefixes: string[];
}

export const SERVICE_CATALOG: ServiceDefinition[] = [
  { slug: "inspektion", name: "Inspektion", kind: "inspektion", prefixes: ["Inspektion"] },
  {
    slug: "reifen",
    name: "Reifenwechsel & Einlagerung",
    kind: "reifen",
    prefixes: ["Reifenwechsel", "Reifeneinlagerung"],
  },
  { slug: "hauptuntersuchung", name: "Hauptuntersuchung (HU/TÜV)", kind: "hu", prefixes: ["Hauptuntersuchung"] },
  { slug: "bremsen", name: "Bremsenservice", kind: "bremsen", prefixes: ["Bremsen"] },
  { slug: "klimaservice", name: "Klimaservice", kind: "klima", prefixes: ["Klimaservice"] },
  { slug: "oelwechsel", name: "Ölwechsel", kind: "oel", prefixes: ["Ölwechsel"] },
  { slug: "batterie", name: "Batterie-Check & -Wechsel", kind: "batterie", prefixes: ["Batterie"] },
  {
    slug: "elektro-hybrid",
    name: "Elektro- & Hybridfahrzeuge",
    kind: "elektro",
    prefixes: ["Elektro- und Hybridfahrzeuge"],
  },
  { slug: "unfallschaden", name: "Unfallschaden", kind: "unfall", prefixes: ["Unfallschaden"] },
  { slug: "hol-und-bringservice", name: "Hol- & Bringservice", kind: "holbring", prefixes: ["Hol- und Bringservice"] },
];

const SERVICE_CATEGORIES: KnowledgeCategory[] = ["leistungen", "preise", "leistungsdetails", "faq"];

export interface ServiceSection {
  id: number;
  heading: string;
  content: string;
}

export interface ServiceView extends ServiceDefinition {
  /** Hauptbeschreibung (Kategorie „Leistungen“, sonst der allgemeine FAQ-Eintrag) */
  description: PublicKnowledgeEntry | null;
  prices: PublicKnowledgeEntry[];
  /** Ablauf, Dauer, Mitbringen … – Überschrift ohne den Leistungsnamen */
  sections: ServiceSection[];
  teaser: string;
  priceFrom: string | null;
  /** IDs aller Einträge, die zu dieser Leistung gehören */
  entryIds: number[];
}

function baseTitle(title: string): string {
  return title.replace(/^Preis\s+/, "");
}

function belongsTo(entry: PublicKnowledgeEntry, def: ServiceDefinition): boolean {
  if (!SERVICE_CATEGORIES.includes(entry.category)) return false;
  const title = baseTitle(entry.title);
  return def.prefixes.some((p) => title.startsWith(p));
}

/** Erster Satz eines Textes (für Teaser auf Kacheln). */
export function firstSentence(text: string): string {
  const match = text.match(/^.*?[.!?](?=\s|$)/);
  return (match ? match[0] : text).trim();
}

/** „Kleine Inspektion ab 149 Euro …“ -> „ab 149 €“, „… 145 Euro.“ -> „145 €“ */
export function extractPriceFrom(text: string): string | null {
  const match = text.match(/(ab\s+)?(\d+(?:,\d+)?)\s*Euro/i);
  if (!match) return null;
  return `${match[1] ? "ab " : ""}${match[2]} €`;
}

function sectionHeading(title: string, def: ServiceDefinition): string {
  const colon = title.indexOf(":");
  if (colon > 0 && def.prefixes.some((p) => title.startsWith(p))) return title.slice(colon + 1).trim();
  return title;
}

function buildService(def: ServiceDefinition, entries: PublicKnowledgeEntry[]): ServiceView | null {
  const own = entries.filter((e) => belongsTo(e, def));
  if (own.length === 0) return null;
  const description =
    own.find((e) => e.category === "leistungen") ??
    own.find((e) => e.category === "faq" && !e.title.includes(":")) ??
    null;
  const prices = own.filter((e) => e.category === "preise");
  const sections = own
    .filter((e) => e !== description && e.category !== "preise")
    .map((e) => ({ id: e.id, heading: sectionHeading(e.title, def), content: e.content }));
  const teaserSource = description?.content ?? sections[0]?.content ?? "";
  return {
    ...def,
    description,
    prices,
    sections,
    teaser: firstSentence(teaserSource),
    priceFrom: prices.length ? extractPriceFrom(prices[0].content) : null,
    entryIds: own.map((e) => e.id),
  };
}

/** Alle Leistungen des Katalogs, zu denen es (aktive) Einträge in der Wissensbasis gibt. */
export function buildServices(entries: PublicKnowledgeEntry[]): ServiceView[] {
  return SERVICE_CATALOG.map((def) => buildService(def, entries)).filter((s): s is ServiceView => s !== null);
}

/** Foto einer Leistung (KI-generiert, public/services/<slug>.webp – siehe README dort). */
export function servicePhoto(slug: string): string {
  return `/services/${slug}.webp`;
}

/** Leistung aus dem Katalog zu einer Adresse (`slug`), sonst undefined. */
export function findServiceDefinition(slug: string): ServiceDefinition | undefined {
  return SERVICE_CATALOG.find((s) => s.slug === slug);
}

/** Einträge, die keiner Katalog-Leistung zugeordnet sind (z. B. neue Leistungen aus dem Dashboard, FAQ). */
export function unassignedEntries(
  entries: PublicKnowledgeEntry[],
  services: ServiceView[],
  categories: KnowledgeCategory[],
): PublicKnowledgeEntry[] {
  const used = new Set(services.flatMap((s) => s.entryIds));
  return entries.filter((e) => categories.includes(e.category) && !used.has(e.id));
}
