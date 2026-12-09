/**
 * Häufige Fragen der Kundinnen und Kunden.
 */

import type { Metadata } from "next";

import { FaqPage } from "@/components/site/InfoPages";

export const metadata: Metadata = { title: "Häufige Fragen" };

export default function Page() {
  return <FaqPage />;
}
