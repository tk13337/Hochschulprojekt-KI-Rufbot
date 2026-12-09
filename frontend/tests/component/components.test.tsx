/** FE-CT: Komponententests (Rendering + Interaktion) */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Modal } from "@/components/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";

// Die echte ElevenLabs-Verbindung (WebRTC) wird im Test ersetzt.
const startSession = vi.fn();
vi.mock("@elevenlabs/react", () => ({
  ConversationProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useConversation: () => ({
    status: "disconnected",
    isSpeaking: false,
    isMuted: false,
    startSession,
    endSession: vi.fn(),
    setMuted: vi.fn(),
    sendContextualUpdate: vi.fn(),
  }),
}));

import { VoiceDemo } from "@/components/voice/VoiceDemo";

afterEach(() => {
  vi.unstubAllGlobals();
  startSession.mockReset();
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("StatusBadge", () => {
  it("FE-CT-01: zeigt deutsche Statusbezeichnungen", () => {
    render(
      <>
        <StatusBadge kind="appointment" status="bestaetigt" />
        <StatusBadge kind="callback" status="in_bearbeitung" />
        <StatusBadge kind="conversation" status="erledigt" />
      </>,
    );
    expect(screen.getByText("Bestätigt")).toBeInTheDocument();
    expect(screen.getByText("In Bearbeitung")).toBeInTheDocument();
    expect(screen.getByText("Erledigt")).toBeInTheDocument();
  });
});

describe("Modal", () => {
  it("FE-CT-02: schließt per Escape und Schließen-Button", async () => {
    const onClose = vi.fn();
    render(
      <Modal title="Test" onClose={onClose}>
        Inhalt
      </Modal>,
    );
    expect(screen.getByRole("dialog", { name: "Test" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Schließen" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("VoiceDemo", () => {
  it("FE-CT-03: ohne Zugangsdaten ist der Start-Button deaktiviert und klar gekennzeichnet", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ provider: "elevenlabs", configured: false })));
    render(<VoiceDemo />);
    expect(await screen.findByText("Sprach-KI derzeit nicht verfügbar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" })).toBeDisabled();
  });

  it("FE-CT-04: Start holt Sitzung + Tools vom Backend und startet WebRTC mit allen Client-Tools", async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.endsWith("/api/voice/status"))
        return Promise.resolve(jsonResponse({ provider: "elevenlabs", configured: true }));
      if (url.endsWith("/api/voice/session"))
        return Promise.resolve(
          jsonResponse(
            {
              conversation_id: 7,
              voice_token: "vt",
              provider: "elevenlabs",
              credentials: { conversation_token: "ct" },
              context: "Heute ist …",
            },
            201,
          ),
        );
      if (url.endsWith("/api/voice/tools"))
        return Promise.resolve(jsonResponse([{ name: "search_knowledge" }, { name: "create_callback_request" }]));
      return Promise.resolve(jsonResponse({}, 404));
    });
    vi.stubGlobal("fetch", fetchMock);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }) },
    });

    render(<VoiceDemo />);
    const button = await screen.findByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);

    await waitFor(() => expect(startSession).toHaveBeenCalledTimes(1));
    const options = startSession.mock.calls[0][0];
    expect(options.conversationToken).toBe("ct");
    expect(options.connectionType).toBe("webrtc");
    expect(Object.keys(options.clientTools).sort()).toEqual(["create_callback_request", "search_knowledge"]);

    // FE-CT-06 (DEF-010): Schließen der Seite meldet das Gesprächsende genau einmal (keepalive)
    window.dispatchEvent(new Event("pagehide"));
    window.dispatchEvent(new Event("pagehide"));
    const endCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/api/voice/session/end"));
    expect(endCalls).toHaveLength(1);
    const init = (endCalls[0] as unknown as [string, RequestInit])[1];
    expect(init.keepalive).toBe(true);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer vt");
  });

  it("FE-CT-05: verweigertes Mikrofon zeigt verständliche Fehlermeldung", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ provider: "elevenlabs", configured: true })));
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(new Error("NotAllowed")) },
    });
    render(<VoiceDemo />);
    const button = await screen.findByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);
    expect(await screen.findByText(/Mikrofonzugriff wurde verweigert/)).toBeInTheDocument();
    expect(startSession).not.toHaveBeenCalled();
  });
});
