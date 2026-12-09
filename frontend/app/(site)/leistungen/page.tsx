/**
 * Übersicht der Leistungen und Preise.
 */

import type { Metadata } from "next";

import { ServicesOverview } from "@/components/site/ServicePages";

export const metadata: Metadata = { title: "Leistungen & Preise" };

export default function Page() {
  return <ServicesOverview />;
}
