import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteShell } from "@/components/site/SiteShell";

/** Öffentliche Firmen-Webseite. Das Dashboard liegt außerhalb dieser Gruppe. */
export const metadata: Metadata = {
  title: {
    default: "NordWerk Kfz-Service – Ihre Meisterwerkstatt in Flensburg",
    template: "%s – NordWerk Kfz-Service",
  },
  description:
    "Freie Kfz-Meisterwerkstatt in Flensburg: Leistungen, Preise, Öffnungszeiten und ein KI-Telefonassistent rund um die Uhr.",
};

/** Rahmen aller öffentlichen Seiten: Kopfzeile, Fußzeile und Knopf zum Gespräch mit der Sprach-KI. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
