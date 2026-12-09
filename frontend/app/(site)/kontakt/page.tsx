/**
 * Kontakt, Anfahrt und Öffnungszeiten (aus den Firmendaten).
 */

import type { Metadata } from "next";

import { ContactPage } from "@/components/site/InfoPages";

export const metadata: Metadata = { title: "Kontakt & Anfahrt" };

export default function Page() {
  return <ContactPage />;
}
