/**
 * Termin-Statusseite: Kunden sehen ihren Termin über Vorgangsnummer und Telefonnummer,
 * können ihn absagen oder einen anderen Termin wünschen.
 */

import type { Metadata } from "next";

import { TerminPage } from "@/components/site/InfoPages";

export const metadata: Metadata = { title: "Terminstatus" };

/** Termin-Statusseite: Kunden prüfen, ändern oder sagen ihren Termin ab (US-06, US-07). */
export default function Page() {
  return <TerminPage />;
}
