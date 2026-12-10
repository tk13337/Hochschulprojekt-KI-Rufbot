/**
 * Impressum mit Hinweis auf das Hochschulprojekt.
 */

import type { Metadata } from "next";

import { ImprintPage } from "@/components/site/LegalPages";

export const metadata: Metadata = { title: "Impressum" };

/** Seite „Impressum“ der Firmen-Webseite. */
export default function Page() {
  return <ImprintPage />;
}
