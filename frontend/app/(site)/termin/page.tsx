import type { Metadata } from "next";

import { TerminPage } from "@/components/site/InfoPages";

export const metadata: Metadata = { title: "Terminstatus" };

export default function Page() {
  return <TerminPage />;
}
