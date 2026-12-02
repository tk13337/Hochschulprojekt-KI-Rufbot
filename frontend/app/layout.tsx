import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KI-Rufbot – NordWerk Kfz-Service (Demo)",
  description: "KI-Telefonassistent für mittelständische Unternehmen – Hochschulprojekt",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
