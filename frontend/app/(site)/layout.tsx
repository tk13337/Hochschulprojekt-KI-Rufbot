import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteShell } from "@/components/site/SiteShell";

/** Öffentliche Firmen-Webseite (fiktives Unternehmen). Das Dashboard liegt außerhalb dieser Gruppe. */
export const metadata: Metadata = {
  title: {
    default: "NordWerk Kfz-Service (Demo) – Ihre Meisterwerkstatt in Flensburg",
    template: "%s – NordWerk Kfz-Service (Demo)",
  },
  description:
    "Fiktive Kfz-Meisterwerkstatt eines Hochschulprojekts: Leistungen, Preise, Öffnungszeiten und ein KI-Telefonassistent rund um die Uhr.",
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
