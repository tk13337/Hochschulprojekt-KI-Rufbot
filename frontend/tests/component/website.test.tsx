/** FE-CT-WEB: Firmen-Webseite und Anruf-Widget */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// Sprachverbindung im Test ersetzen (keine echte WebRTC-Verbindung)
vi.mock("@elevenlabs/react", () => ({
  ConversationProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useConversation: () => ({
    status: "disconnected",
    isSpeaking: false,
    isMuted: false,
    startSession: vi.fn(),
    endSession: vi.fn(),
    setMuted: vi.fn(),
    sendContextualUpdate: vi.fn(),
  }),
}));

// App-Router-Hooks im Test ersetzen
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), prefetch: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => router }));

import { HomePage } from "@/components/site/HomePage";
import { ContactPage, FaqPage } from "@/components/site/InfoPages";
import { ServiceDetail, ServicesOverview } from "@/components/site/ServicePages";
import { SiteShell } from "@/components/site/SiteShell";

function CompanyWebsite({ page = <HomePage /> }: { page?: React.ReactElement }) {
  return <SiteShell>{page}</SiteShell>;
}

const COMPANY = {
  name: "NordWerk Kfz-Service",
  industry: "Kfz-Werkstatt",
  address: "Musterweg 12, 24937 Flensburg",
  phone: "0461 000000",
  email: "info@nordwerk-demo.test",
  website: "https://nordwerk-demo.test",
  description: "Freie Kfz-Meisterwerkstatt für alle Marken.",
  opening_hours: { mon: [["07:30", "17:30"]], sat: [["08:00", "12:00"]], sun: [] },
  is_demo_data: false,
};
const KNOWLEDGE = [
  {
    id: 1,
    category: "leistungen",
    title: "Reifenwechsel und Einlagerung",
    content: "Räderwechsel mit Termin garantiert.",
  },
  { id: 2, category: "preise", title: "Preis Ölwechsel", content: "Ölwechsel ab 79 Euro." },
  { id: 3, category: "faq", title: "Ersatzwagen", content: "Ersatzwagen für 29 Euro pro Tag." },
  { id: 4, category: "kontakt", title: "Adresse und Anfahrt", content: "Kundenparkplätze vor der Werkstatt." },
  { id: 5, category: "leistungsdetails", title: "Reifenwechsel: Ablauf und Dauer", content: "Etwa 30 bis 45 Minuten." },
  { id: 6, category: "preise", title: "Preis Reifenwechsel", content: "Räderwechsel 39 Euro, Einlagerung 30 Euro." },
  {
    id: 7,
    category: "leistungsdetails",
    title: "Gewährleistung auf Reparaturen",
    content: "Es gilt die gesetzliche Gewährleistung.",
  },
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function stubApi(voiceConfigured = true) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      if (url.endsWith("/api/public/company")) return Promise.resolve(jsonResponse(COMPANY));
      if (url.endsWith("/api/public/knowledge")) return Promise.resolve(jsonResponse(KNOWLEDGE));
      if (url.endsWith("/api/voice/status"))
        return Promise.resolve(jsonResponse({ provider: "elevenlabs", configured: voiceConfigured }));
      return Promise.resolve(jsonResponse({}, 404));
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  router.replace.mockClear();
});

describe("Firmen-Webseite", () => {
  it("FE-CT-WEB-01: Startseite zeigt Leistungen mit Preis, Öffnungszeiten und Kontakt aus Firmendaten/Wissensbasis", async () => {
    stubApi();
    render(<CompanyWebsite />);

    const card = await screen.findByRole("link", { name: /Reifenwechsel & Einlagerung/ });
    expect(card).toHaveAttribute("href", "/leistungen/reifen");
    expect(within(card).getByText("39 €")).toBeInTheDocument(); // Preis aus „Preis Reifenwechsel“
    expect(within(card).getByText("Räderwechsel mit Termin garantiert.")).toBeInTheDocument();
    expect(screen.getAllByText("08:00–12:00 Uhr").length).toBeGreaterThan(0);
    expect(screen.getAllByText("geschlossen").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Musterweg 12, 24937 Flensburg").length).toBeGreaterThan(0);
  });

  it("FE-CT-WEB-02: kein Demo-Banner, Mitarbeiter-Login in Kopf- und Fußzeile", async () => {
    stubApi();
    render(<CompanyWebsite />);
    expect(await screen.findByRole("contentinfo")).toBeInTheDocument();
    expect(screen.queryByText(/Fiktives Testunternehmen|Hochschulprojekt|\(Demo\)/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "NordWerk Kfz-Service – Startseite" })).toHaveAttribute("href", "/");
    expect(
      within(await screen.findByRole("contentinfo")).getByRole("link", { name: "Mitarbeiter-Login" }),
    ).toHaveAttribute("href", "/login");
    expect(within(screen.getByRole("banner")).getByRole("link", { name: "Mitarbeiter-Login" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("FE-CT-WEB-07: Hauptnavigation führt auf die Unterseiten; Handy-Menü lässt sich öffnen", async () => {
    stubApi();
    render(<CompanyWebsite />);
    const nav = screen.getByRole("navigation", { name: "Hauptnavigation" });
    expect(within(nav).getByRole("link", { name: "Leistungen" })).toHaveAttribute("href", "/leistungen");
    expect(within(nav).getByRole("link", { name: "Terminstatus" })).toHaveAttribute("href", "/termin");
    await userEvent.click(screen.getByRole("button", { name: "Menü öffnen" }));
    expect(
      within(screen.getByRole("navigation", { name: "Mobile Navigation" })).getByRole("link", {
        name: "Kontakt & Anfahrt",
      }),
    ).toBeInTheDocument();
  });

  it("FE-CT-WEB-08: alter E-Mail-Link (/?vorgang=…) leitet auf die Terminstatus-Seite weiter", async () => {
    stubApi();
    window.history.pushState({}, "", "/?vorgang=NW-48213");
    render(<CompanyWebsite />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/termin?vorgang=NW-48213"));
    window.history.pushState({}, "", "/");
  });
});

describe("Leistungsseiten", () => {
  it("FE-CT-WEB-06: Detailseite bündelt Beschreibung, Ablauf und Preis einer Leistung", async () => {
    stubApi();
    render(<CompanyWebsite page={<ServiceDetail slug="reifen" />} />);
    expect(await screen.findByRole("heading", { level: 1, name: "Reifenwechsel & Einlagerung" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Ablauf und Dauer" })).toBeInTheDocument(); // ohne „Reifenwechsel:“
    expect(screen.getByText("Etwa 30 bis 45 Minuten.")).toBeInTheDocument();
    expect(screen.getByText("Räderwechsel 39 Euro, Einlagerung 30 Euro.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Leistungsumfang" })).toBeInTheDocument();
  });

  it("FE-CT-WEB-09: Leistungsübersicht mit Preistabelle; unbekannte Leistung zeigt Hinweis statt leerer Seite", async () => {
    stubApi();
    const { unmount } = render(<CompanyWebsite page={<ServicesOverview />} />);
    expect(await screen.findByRole("heading", { name: "Transparente Preise" })).toBeInTheDocument();
    expect(screen.getByText("Ölwechsel ab 79 Euro.")).toBeInTheDocument();
    unmount();

    stubApi();
    render(<CompanyWebsite page={<ServiceDetail slug="klimaservice" />} />);
    expect(await screen.findByText("Diese Leistung bieten wir derzeit nicht an.")).toBeInTheDocument();
  });

  it("FE-CT-WEB-10: FAQ zeigt allgemeine Einträge, aber keine Details, die schon bei einer Leistung stehen", async () => {
    stubApi();
    render(<CompanyWebsite page={<FaqPage />} />);
    expect(await screen.findByText("Ersatzwagen")).toBeInTheDocument();
    expect(screen.getByText("Gewährleistung auf Reparaturen")).toBeInTheDocument();
    expect(screen.queryByText("Reifenwechsel: Ablauf und Dauer")).not.toBeInTheDocument();
  });

  it("FE-CT-WEB-11: Kontaktseite zeigt Adresse, Anfahrtshinweise und Öffnungszeiten", async () => {
    stubApi();
    render(<CompanyWebsite page={<ContactPage />} />);
    expect(await screen.findByText(/Kundenparkplätze vor der Werkstatt/)).toBeInTheDocument();
    expect(screen.getAllByText("0461 000000").length).toBeGreaterThan(0);
  });
});

describe("Anruf-Widget", () => {
  it("FE-CT-WEB-03: Hörer-Button öffnet und schließt das Anruffenster", async () => {
    stubApi();
    render(<CompanyWebsite />);
    const phone = await screen.findByRole("button", { name: "Mit unserem KI-Telefonassistenten sprechen" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(phone);
    const dialog = await screen.findByRole("dialog", { name: /KI-Assistenten von NordWerk Kfz-Service/ });
    // Vor dem Gespräch: Hinweis auf KI und Datenverarbeitung, Start erst nach Bestätigung
    expect(within(dialog).queryByRole("button", { name: "Anruf starten" })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "Datenschutzerklärung" })).toHaveAttribute("href", "/datenschutz");
    await userEvent.click(within(dialog).getByRole("button", { name: "Verstanden – Gespräch vorbereiten" }));
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Anruf starten" })).toBeEnabled());

    await userEvent.click(within(dialog).getByRole("button", { name: "Fenster schließen" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(); // ausgeblendet, aber nicht abgebaut
    expect(document.querySelector('section[role="dialog"]')).not.toBeNull();
  });

  it("FE-CT-WEB-04: 'Termin anfragen' im Kopfbereich öffnet ebenfalls das Anruffenster", async () => {
    stubApi();
    render(<CompanyWebsite />);
    await userEvent.click(await screen.findByRole("button", { name: "Termin anfragen" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("FE-CT-WEB-05: ohne Sprach-KI kundengerechter Hinweis statt technischer Einrichtungsdetails", async () => {
    stubApi(false);
    render(<CompanyWebsite />);
    await userEvent.click(await screen.findByRole("button", { name: "Mit unserem KI-Telefonassistenten sprechen" }));
    await userEvent.click(await screen.findByRole("button", { name: "Verstanden – Gespräch vorbereiten" }));
    expect(await screen.findByText(/Unser KI-Assistent ist gerade nicht erreichbar/)).toBeInTheDocument();
    expect(screen.queryByText(/ELEVENLABS|SETUP_VOICE_AGENT/)).not.toBeInTheDocument();
  });
});
