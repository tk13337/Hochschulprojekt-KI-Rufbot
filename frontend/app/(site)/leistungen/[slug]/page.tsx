import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ServiceDetail } from "@/components/site/ServicePages";
import { PageLoading } from "@/components/site/SiteSections";
import { SERVICE_CATALOG, findServiceDefinition } from "@/lib/services";

/** Alle Leistungen des Katalogs werden beim Build vorgerendert; Inhalte lädt die Seite aus der Wissensbasis. */
export function generateStaticParams() {
  return SERVICE_CATALOG.map((s) => ({ slug: s.slug }));
}

/** Seitentitel und Beschreibung der jeweiligen Leistung für Browser und Suchmaschinen. */
export async function generateMetadata({ params }: PageProps<"/leistungen/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: findServiceDefinition(slug)?.name ?? "Leistung" };
}

/**
 * Detailseite einer Leistung. Zugriff auf die Adressparameter innerhalb von <Suspense>:
 * der Seitenwechsel bleibt sofort (Instant Navigation).
 */
export default function Page({ params }: PageProps<"/leistungen/[slug]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ServiceDetailForParams params={params} />
    </Suspense>
  );
}

async function ServiceDetailForParams({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!findServiceDefinition(slug)) notFound();
  return <ServiceDetail slug={slug} />;
}
