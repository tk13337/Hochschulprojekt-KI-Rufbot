/**
 * FE-CT-07 / FE-CT-08: Lebenszyklus eines Gesprächs (Regressionstests für DEF-012).
 *
 * Der Mock bildet das Verhalten des echten ElevenLabs-SDK nach (geprüft in
 * node_modules/@elevenlabs/react): Nach endSession() ist die Verbindung sofort verworfen,
 * und sendContextualUpdate() wirft "No active conversation". onDisconnect kommt später.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const contextUpdates: string[] = [];
/** Simuliert, dass ElevenLabs den nächsten Gesprächsstart ablehnt (DEF-013). */
const startFailure: { next: unknown } = { next: null };
/** Simuliert, dass der Bot nach der Verabschiedung selbst auflegt (System-Tool end_call). */
const agentHangsUp = { enabled: false };

vi.mock("@elevenlabs/react", async () => {
  const React = await import("react");
  type Options = { onConnect?: () => void; onDisconnect?: (details?: unknown) => void };
  return {
    ConversationProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    useConversation: (options: Options) => {
      const [status, setStatus] = React.useState<"disconnected" | "connected">("disconnected");
      const [speaking, setSpeaking] = React.useState(false);
      const optionsRef = React.useRef(options);
      const active = React.useRef(false);
      React.useEffect(() => {
        optionsRef.current = options;
      });
      // Wie im SDK: jedes Rendering liefert ein neues Objekt
      return {
        status,
        isSpeaking: speaking,
        isMuted: false,
        startSession: () => {
          if (startFailure.next) {
            // wie ElevenLabs bei Code 3000: Abbruch beim Aufbau, onConnect kommt nie
            const details = startFailure.next;
            startFailure.next = null;
            setTimeout(() => optionsRef.current.onDisconnect?.(details), 0);
            return;
          }
          active.current = true;
          setStatus("connected");
          optionsRef.current.onConnect?.();
          // Bot beginnt zu sprechen -> weiteres Rendering während des Gesprächs
          setTimeout(() => setSpeaking(true), 0);
          if (agentHangsUp.enabled) {
            // wie das SDK bei end_call: Status "disconnected", dann onDisconnect mit reason "agent"
            setTimeout(() => {
              active.current = false;
              setStatus("disconnected");
              optionsRef.current.onDisconnect?.({ reason: "agent", context: { type: "end_call" } });
            }, 30);
          }
        },
        endSession: () => {
          active.current = false;
          setStatus("disconnected");
          setTimeout(() => optionsRef.current.onDisconnect?.(), 20);
        },
        setMuted: () => {},
        sendContextualUpdate: (text: string) => {
          if (!active.current) throw new Error("No active conversation. Call startSession() first.");
          contextUpdates.push(text);
        },
      };
    },
  };
});

import { VoiceDemo } from "@/components/voice/VoiceDemo";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function stubBackend() {
  const fetchMock = vi.fn((url: string) => {
    if (url.endsWith("/api/voice/status"))
      return Promise.resolve(jsonResponse({ provider: "elevenlabs", configured: true }));
    if (url.endsWith("/api/voice/session"))
      return Promise.resolve(
        jsonResponse(
          {
            conversation_id: 9,
            voice_token: "vt",
            provider: "elevenlabs",
            credentials: { conversation_token: "ct" },
            context: "Heute ist Dienstag.",
          },
          201,
        ),
      );
    if (url.endsWith("/api/voice/tools")) return Promise.resolve(jsonResponse([{ name: "search_knowledge" }]));
    return Promise.resolve(jsonResponse({ status: "beendet" }));
  });
  vi.stubGlobal("fetch", fetchMock);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }) },
  });
  return fetchMock;
}

async function startConversation() {
  const button = await screen.findByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  return screen.findByRole("button", { name: "Gespräch beenden" });
}

afterEach(() => {
  vi.unstubAllGlobals();
  contextUpdates.length = 0;
});

describe("Gesprächs-Lebenszyklus", () => {
  it("FE-CT-07: 'Gespräch beenden' bringt die Seite nicht zum Absturz und meldet das Ende", async () => {
    const fetchMock = stubBackend();
    render(<VoiceDemo />);
    const stop = await startConversation();

    await userEvent.click(stop);

    // Seite ist weiterhin bedienbar: Start-Button wieder da, Hinweis auf beendetes Gespräch
    expect(await screen.findByText(/Gespräch beendet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" })).toBeInTheDocument();
    const endCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith("/api/voice/session/end"));
    expect(endCalls).toHaveLength(1);
  });

  it("FE-CT-09: Ablehnung durch ElevenLabs (Code 3000) wird erklärt, Seite bleibt startbereit", async () => {
    const fetchMock = stubBackend();
    startFailure.next = {
      reason: "error",
      message: "Connection closed",
      closeCode: 3000,
      closeReason: "The AI agent you are trying to reach is not available.",
    };
    render(<VoiceDemo />);
    const button = await screen.findByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);

    expect(await screen.findByText(/Sprach-KI ist gerade nicht verfügbar/)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" })).toBeEnabled(),
    );
    // Angelegtes Gespräch wird im Backend sauber abgeschlossen
    expect(fetchMock.mock.calls.filter(([u]) => String(u).endsWith("/api/voice/session/end"))).toHaveLength(1);
  });

  it("FE-CT-10: Bot legt nach der Verabschiedung selbst auf -> normales Ende ohne Fehlermeldung", async () => {
    const fetchMock = stubBackend();
    agentHangsUp.enabled = true;
    try {
      render(<VoiceDemo />);
      const button = await screen.findByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" });
      await waitFor(() => expect(button).toBeEnabled());
      await userEvent.click(button);

      expect(await screen.findByText(/Gespräch beendet/)).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(); // keine Fehlermeldung
      expect(screen.getByRole("button", { name: "Jetzt mit unserem Rufbot sprechen" })).toBeEnabled();
      expect(fetchMock.mock.calls.filter(([u]) => String(u).endsWith("/api/voice/session/end"))).toHaveLength(1);
    } finally {
      agentHangsUp.enabled = false;
    }
  });

  it("FE-CT-08: Datums-Kontext wird genau einmal pro Gespräch an den Bot gesendet", async () => {
    stubBackend();
    render(<VoiceDemo />);
    await startConversation();
    await screen.findByText("Bot spricht"); // weiteres Rendering während des Gesprächs
    await waitFor(() => expect(contextUpdates).toEqual(["Heute ist Dienstag."]));
  });
});
