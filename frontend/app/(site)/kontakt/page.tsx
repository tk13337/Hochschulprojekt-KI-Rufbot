/**
 * Kontakt, Anfahrt und Öffnungszeiten (aus den Firmendaten).
 */

import type { Metadata } from "next";

import { ContactPage } from "@/components/site/InfoPages";

export const metadata: Metadata = { title: "Kontakt & Anfahrt" };

/** Seite „Kontakt“ der Firmen-Webseite mit Adresse und Öffnungszeiten. */
export default function Page() {
  return <ContactPage />;
}
