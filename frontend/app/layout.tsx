/**
 * Wurzel-Layout der gesamten Anwendung: Schriftarten, Grund-Metadaten und globale Styles.
 */

import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";

import { THEME_INIT_SCRIPT } from "@/lib/theme";

import "./globals.css";

// Überschriften-Schrift (wird beim Build eingebunden und selbst ausgeliefert – keine Anfrage an Google im Browser)
const display = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
// Arbeitsschrift des Mitarbeiterbereichs: gut lesbar in kleinen Größen, Ziffern gleich breit (Tabellen, Zahlen)
const ui = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "KI-Rufbot – NordWerk Kfz-Service",
  description: "KI-Telefonassistent für mittelständische Unternehmen",
};

/** HTML-Grundgerüst; setzt das Farbschema vor dem ersten Zeichnen, damit der Dunkelmodus nicht flackert. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: das Skript setzt data-theme vor React (Hell-/Dunkelmodus, siehe lib/theme.ts)
    <html lang="de" className={`h-full antialiased ${display.variable} ${ui.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
