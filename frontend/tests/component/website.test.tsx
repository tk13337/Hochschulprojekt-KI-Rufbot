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

import CompanyWebsite from "@/app/page";

const COMPANY = {
  name: "NordWerk Kfz-Service (fiktives Testunternehmen)",
  industry: "Kfz-Werkstatt",
  address: "Musterweg 12, 24937 Flensburg (fiktive Adresse)",
  phone: "0461 000000 (Testnummer)",
  email: "info@nordwerk-demo.test",
  website: "https://nordwerk-demo.test",
  description: "Freie Kfz-Meisterwerkstatt für alle Marken.",
  opening_hours: { mon: [["07:30", "17:30"]], sat: [["08:00", "12:00"]], sun: [] },
  is_demo_data: true,
};
const KNOWLEDGE = [
  { id: 1, category: "leistungen", title: "Reifenwechsel und Einlagerung", content: "Räderwechsel mit Termin garantiert." },
  { id: 2, category: "preise", title: "Preis Ölwechsel", content: "Ölwechsel ab 79 Euro." },
  { id: 3, category: "faq", title: "Ersatzwagen", content: "Ersatzwagen für 29 Euro pro Tag." },
  { id: 4, category: "kontakt", title: "Adresse und Anfahrt", content: "Kundenparkplätze vor der Werkstatt." },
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

afterEach(() => vi.unstubAllGlobals());

describe("Firmen-Webseite", () => {
  it("FE-CT-WEB-01: zeigt Leistungen, Preise, Öffnungszeiten, FAQ und Kontakt aus der Wissensbasis", async () => {
    stubApi();
    render(<CompanyWebsite />);

    expect(await screen.findByRole("heading", { name: "Reifenwechsel und Einlagerung" })).toBeInTheDocument();
    expect(screen.getByText("Ölwechsel")).toBeInTheDocument(); // "Preis " wird entfernt
    expect(screen.getByText("Ölwechsel ab 79 Euro.")).toBeInTheDocument();
    expect(screen.getByText("Ersatzwagen")).toBeInTheDocument();
    expect(screen.getByText("Kundenparkplätze vor der Werkstatt.")).toBeInTheDocument();
    expect(screen.getAllByText("08:00–12:00 Uhr").length).toBeGreaterThan(0);
    expect(screen.getAllByText("geschlossen").length).toBeGreaterThan(0);
  });

  it("FE-CT-WEB-02: fiktives Unternehmen ist deutlich gekennzeichnet, Mitarbeiter-Login nur in der Fußzeile", async () => {
    stubApi();
    render(<CompanyWebsite />);
    expect(await screen.findByText(/Fiktives Testunternehmen eines Hochschulprojekts – keine echte Werkstatt/)).toBeInTheDocument();
    expect(screen.getAllByText("NordWerk Kfz-Service").length).toBeGreaterThan(0); // Name ohne Klammerzusatz im Kopf
    expect(within(screen.getByRole("contentinfo")).getByRole("link", { name: "Mitarbeiter-Login" })).toHaveAttribute(
      "href",
      "/login",
    );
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
    expect(await screen.findByText(/Unser KI-Assistent ist gerade nicht erreichbar/)).toBeInTheDocument();
    expect(screen.queryByText(/ELEVENLABS|SETUP_VOICE_AGENT/)).not.toBeInTheDocument();
  });
});
