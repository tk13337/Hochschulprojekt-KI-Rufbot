/**
 * Häufige Fragen der Kundinnen und Kunden.
 */

import type { Metadata } from "next";

import { FaqPage } from "@/components/site/InfoPages";

export const metadata: Metadata = { title: "Häufige Fragen" };

/** Seite „Häufige Fragen“ der Firmen-Webseite (Inhalte aus der Wissensbasis). */
export default function Page() {
  return <FaqPage />;
}
