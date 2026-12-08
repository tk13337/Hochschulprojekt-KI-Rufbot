"use client";

/**
 * Öffentliche Webseite des (fiktiven) Unternehmens NordWerk Kfz-Service.
 * Inhalte stammen live aus Firmendaten und Wissensbasis; Kunden erreichen den
 * KI-Telefonassistenten über den Hörer-Button unten rechts.
 * Der Mitarbeiterbereich (Dashboard) ist über den Login in der Fußzeile erreichbar.
 */

import { CallWidget } from "@/components/site/CallWidget";
import { StatusCheck } from "@/components/site/StatusCheck";
import {
  Contact,
  DemoBanner,
  Faq,
  Hero,
  Prices,
  Services,
  SiteFooter,
  SiteHeader,
  displayName,
} from "@/components/site/SiteSections";
import { Alert, Loading } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import type { KnowledgeCategory, PublicCompany, PublicKnowledgeEntry } from "@/lib/types";

export default function CompanyWebsite() {
  const company = useApi<PublicCompany>("/api/public/company");
  const knowledge = useApi<PublicKnowledgeEntry[]>("/api/public/knowledge");

  const byCategory = (...categories: KnowledgeCategory[]) =>
    (knowledge.data ?? []).filter((e) => categories.includes(e.category));

  if (company.error || knowledge.error) {
    return (
      <div className="mx-auto max-w-lg p-10">
        <Alert title="Die Webseite konnte nicht geladen werden">{company.error ?? knowledge.error}</Alert>
      </div>
    );
  }
  if (!company.data || !knowledge.data) return <Loading text="Webseite wird geladen …" />;

  const name = displayName(company.data.name);
  return (
    <div className="min-h-screen">
      {company.data.is_demo_data && <DemoBanner />}
      <SiteHeader name={name} />
      <main>
        <Hero company={company.data} />
        <Services entries={byCategory("leistungen")} />
        <Prices entries={byCategory("preise")} />
        <Contact company={company.data} entries={byCategory("kontakt")} />
        <Faq entries={byCategory("faq", "allgemein", "sonstiges")} />
        <StatusCheck />
      </main>
      <SiteFooter company={company.data} />
      <CallWidget companyName={name} />
    </div>
  );
}
