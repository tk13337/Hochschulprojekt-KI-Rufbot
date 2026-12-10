/**
 * Datenschutzerklärung (inkl. Hinweisen zur Sprach-KI und zur Löschfrist).
 */

import type { Metadata } from "next";

import { PrivacyPage } from "@/components/site/LegalPages";

export const metadata: Metadata = { title: "Datenschutz" };

/** Seite „Datenschutz“ der Firmen-Webseite. */
export default function Page() {
  return <PrivacyPage />;
}
