/** FE-UT-SVC: Leistungskatalog – Zuordnung der Wissenseinträge zu Leistungsseiten */
import { describe, expect, it } from "vitest";

import { SERVICE_CATALOG, buildServices, extractPriceFrom, firstSentence, unassignedEntries } from "@/lib/services";
import type { PublicKnowledgeEntry } from "@/lib/types";

const E = (
  id: number,
  category: PublicKnowledgeEntry["category"],
  title: string,
  content: string,
): PublicKnowledgeEntry => ({
  id,
  category,
  title,
  content,
});

const KNOWLEDGE = [
  E(1, "leistungen", "Inspektion nach Herstellervorgaben", "Inspektionen für alle Marken. Mit Stempel."),
  E(2, "preise", "Preis Inspektion", "Kleine Inspektion ab 149 Euro, große ab 289 Euro."),
  E(3, "leistungsdetails", "Inspektion: Ablauf und Dauer", "2 bis 4 Stunden."),
  E(4, "faq", "Elektro- und Hybridfahrzeuge", "Wir warten Hybrid- und Elektrofahrzeuge."),
  E(5, "leistungsdetails", "Elektro- und Hybridfahrzeuge: Was wir machen", "Inspektion, Bremsen, Reifen."),
  E(6, "faq", "Ersatzwagen", "29 Euro pro Tag."),
  E(7, "leistungen", "Scheibenreparatur", "Steinschläge reparieren wir."),
];

describe("Leistungskatalog", () => {
  it("FE-UT-SVC-01: Beschreibung, Preis und Details einer Leistung werden gebündelt", () => {
    const [inspektion] = buildServices(KNOWLEDGE);
    expect(inspektion.slug).toBe("inspektion");
    expect(inspektion.description?.id).toBe(1);
    expect(inspektion.prices.map((p) => p.id)).toEqual([2]);
    expect(inspektion.sections).toEqual([{ id: 3, heading: "Ablauf und Dauer", content: "2 bis 4 Stunden." }]);
    expect(inspektion.teaser).toBe("Inspektionen für alle Marken.");
    expect(inspektion.priceFrom).toBe("ab 149 €");
  });

  it("FE-UT-SVC-02: Leistung ohne Eintrag in „Leistungen“ nutzt den FAQ-Eintrag als Beschreibung", () => {
    const elektro = buildServices(KNOWLEDGE).find((s) => s.slug === "elektro-hybrid");
    expect(elektro?.description?.id).toBe(4);
    expect(elektro?.sections.map((s) => s.heading)).toEqual(["Was wir machen"]);
  });

  it("FE-UT-SVC-03: Leistungen ohne Einträge (z. B. im Dashboard deaktiviert) erscheinen nicht", () => {
    expect(buildServices(KNOWLEDGE).map((s) => s.slug)).toEqual(["inspektion", "elektro-hybrid"]);
    expect(buildServices([])).toEqual([]);
  });

  it("FE-UT-SVC-04: nicht zugeordnete Einträge bleiben für FAQ und „Weitere Leistungen“ erhalten", () => {
    const services = buildServices(KNOWLEDGE);
    expect(unassignedEntries(KNOWLEDGE, services, ["faq"]).map((e) => e.id)).toEqual([6]);
    expect(unassignedEntries(KNOWLEDGE, services, ["leistungen"]).map((e) => e.id)).toEqual([7]);
  });

  it("FE-UT-SVC-05: Preis- und Teaser-Hilfen", () => {
    expect(extractPriceFrom("Hauptuntersuchung inklusive AU 145 Euro.")).toBe("145 €");
    expect(extractPriceFrom("Der Test ist kostenlos. Wechsel ab 149 Euro.")).toBe("ab 149 €");
    expect(extractPriceFrom("Preis auf Anfrage")).toBeNull();
    expect(firstSentence("Erster Satz. Zweiter Satz.")).toBe("Erster Satz.");
    expect(firstSentence("Ohne Punkt")).toBe("Ohne Punkt");
  });

  it("FE-UT-SVC-06: Adressen der Leistungsseiten sind eindeutig", () => {
    const slugs = SERVICE_CATALOG.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((slug) => expect(slug).toMatch(/^[a-z0-9-]+$/));
  });
});
