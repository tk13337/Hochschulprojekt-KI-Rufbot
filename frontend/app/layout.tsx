import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";

// Überschriften-Schrift (wird beim Build eingebunden und selbst ausgeliefert – keine Anfrage an Google im Browser)
const display = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "KI-Rufbot – NordWerk Kfz-Service (Demo)",
  description: "KI-Telefonassistent für mittelständische Unternehmen – Hochschulprojekt",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`h-full antialiased ${display.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
