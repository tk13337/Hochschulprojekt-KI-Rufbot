/**
 * Termin-Statusseite: Kunden sehen ihren Termin über Vorgangsnummer und Telefonnummer,
 * können ihn absagen oder einen anderen Termin wünschen.
 */

import type { Metadata } from "next";

import { TerminPage } from "@/components/site/InfoPages";

export const metadata: Metadata = { title: "Terminstatus" };

export default function Page() {
  return <TerminPage />;
}
