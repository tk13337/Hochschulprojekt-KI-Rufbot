"use client";

/**
 * Web-Sprachdemo: echtes Echtzeit-Sprachgespräch mit dem ElevenLabs-Agenten.
 *
 * Ablauf:
 * 1. Mikrofonfreigabe anfordern
 * 2. Backend: POST /api/voice/session -> Gesprächs-ID, Gesprächs-Token, ElevenLabs-Conversation-Token
 * 3. ElevenLabs-Sitzung per WebRTC starten
 * 4. Ruft der Agent ein Client-Tool auf, wird es an das Backend weitergeleitet
 *    (POST /api/voice/tools/{name}) und das Ergebnis an den Agenten zurückgegeben
 * 5. Beim Beenden: POST /api/voice/session/end
 */

import { ConversationProvider, useConversation } from "@elevenlabs/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Alert, Badge, Button } from "@/components/ui";
import { API_BASE, ApiError, apiFetch } from "@/lib/api";
import { type DisconnectInfo, describeDisconnect } from "@/lib/voice";
import type { VoiceSession, VoiceStatus } from "@/lib/types";

type Phase = "idle" | "preparing" | "active" | "ended";
type Line = { id: number; role: "user" | "agent" | "system"; text: string };

interface ActiveSession {
  conversationId: number;
  voiceToken: string;
  context: string;
  ended: boolean;
}

const TOOL_LABELS: Record<string, string> = {
  search_knowledge: "Wissensbasis durchsucht",
  check_availability: "Freie Termine geprüft",
  create_appointment_request: "Terminanfrage gespeichert",
  reschedule_appointment_request: "Termin verschoben",
  create_callback_request: "Rückrufwunsch gespeichert",
  save_conversation_summary: "Gespräch dokumentiert",
};

interface VoiceDemoProps {
  /** Kompakte Darstellung für das Anruf-Widget auf der Firmen-Webseite (kundengerechte Texte). */
  compact?: boolean;
  /** Meldet, ob gerade ein Gespräch aufgebaut wird oder läuft (z. B. um das Widget nicht zu schließen). */
  onActiveChange?: (active: boolean) => void;
}

/** Startet und beendet das Gespräch mit der Sprach-KI und leitet deren Tool-Aufrufe an das Backend weiter. */
export function VoiceDemo(props: VoiceDemoProps) {
  return (
    <ConversationProvider>
      <VoiceDemoInner {...props} />
    </ConversationProvider>
  );
}

function VoiceDemoInner({ compact = false, onActiveChange }: VoiceDemoProps) {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const session = useRef<ActiveSession | null>(null);
  /** Sitzung, die gerade verbunden ist – die Trennmeldung des SDK betrifft nur diese (DEF-012). */
  const connectedSession = useRef<ActiveSession | null>(null);
  /** Datums-Kontext wurde in diesem Gespräch bereits gesendet (DEF-012). */
  const contextSent = useRef(false);
  const lineId = useRef(0);

  const addLine = useCallback((role: Line["role"], text: string) => {
    lineId.current += 1;
    const id = lineId.current;
    setLines((prev) => [...prev, { id, role, text }]);
  }, []);

  const linesRef = useRef<Line[]>([]);
  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  /**
   * Meldet dem Backend das Gesprächsende (genau einmal).
   * `keepalive` sorgt dafür, dass die Meldung auch beim Schließen der Seite noch gesendet wird (DEF-010).
   */
  const finishBackendSession = useCallback((s: ActiveSession | null) => {
    if (!s || s.ended) return;
    s.ended = true;
    const transcript = linesRef.current
      .filter((l) => l.role !== "system")
      .map((l) => `${l.role === "agent" ? "Bot" : "Anrufer"}: ${l.text}`)
      .join("\n");
    void fetch(`${API_BASE}/api/voice/session/end`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.voiceToken}` },
      body: JSON.stringify({ transcript: transcript.slice(0, 50_000) }),
    }).catch(() => {
      // Nicht kritisch: Das Backend schließt nicht gemeldete Gespräche nach 15 Minuten selbst.
    });
  }, []);

  // Seite wird geschlossen oder neu geladen, während ein Gespräch läuft
  useEffect(() => {
    const onPageHide = () => finishBackendSession(session.current);
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [finishBackendSession]);

  /** Schließt das verbundene Gespräch genau einmal ab (per Button, durch den Bot oder bei Verbindungsabbruch). */
  const markEnded = useCallback(() => {
    const s = connectedSession.current;
    if (!s) return; // bereits abgeschlossen
    connectedSession.current = null;
    finishBackendSession(s);
    setPhase("ended");
    addLine("system", "Gespräch beendet.");
  }, [addLine, finishBackendSession]);

  const conversation = useConversation({
    onConnect: () => {
      connectedSession.current = session.current;
      setPhase("active");
      addLine("system", "Verbunden – sprechen Sie jetzt.");
    },
    onDisconnect: (details?: DisconnectInfo) => {
      // Grund verständlich anzeigen, z. B. wenn ElevenLabs den Start ablehnt (DEF-013)
      const reason = describeDisconnect(details);
      if (reason) setError(reason);
      if (connectedSession.current) {
        markEnded();
      } else {
        // Abbruch schon beim Verbindungsaufbau: Gespräch abschließen, Seite wieder startbereit machen
        finishBackendSession(session.current);
        setPhase((prev) => (prev === "preparing" ? "idle" : prev));
      }
    },
    onError: (message: string) => setError(`Verbindungsfehler: ${message}`),
    onMessage: ({ message, source }) => addLine(source === "ai" ? "agent" : "user", message),
  });

  useEffect(() => {
    apiFetch<VoiceStatus>("/api/voice/status", { token: null })
      .then(setVoiceStatus)
      .catch(() => setVoiceStatus({ provider: "unbekannt", configured: false }));
  }, []);

  // Kontext (heutiges Datum) genau einmal senden, sobald die Verbindung steht.
  // Das SDK wirft, wenn das Gespräch (noch) nicht verfügbar ist – das darf die Seite nie abstürzen lassen (DEF-012).
  useEffect(() => {
    if (conversation.status !== "connected" || contextSent.current || !session.current) return;
    try {
      conversation.sendContextualUpdate(session.current.context);
      contextSent.current = true;
    } catch {
      // Verbindung noch nicht vollständig bereit: beim nächsten Rendering erneut versuchen
    }
  }, [conversation]);

  async function runTool(name: string, params: unknown): Promise<string> {
    const s = session.current;
    if (!s) return JSON.stringify({ success: false, message: "Keine aktive Sitzung." });
    try {
      const result = await apiFetch<Record<string, unknown>>(`/api/voice/tools/${name}`, {
        method: "POST",
        body: params ?? {},
        token: s.voiceToken,
      });
      addLine("system", `${TOOL_LABELS[name] ?? name}${result.success === false ? " – Rückfrage nötig" : ""}`);
      return JSON.stringify(result);
    } catch (err) {
      addLine("system", `Systemfehler bei „${TOOL_LABELS[name] ?? name}“`);
      return JSON.stringify({
        success: false,
        error: "backend_unavailable",
        message: `Das System ist gerade nicht erreichbar (${err instanceof ApiError ? err.message : "Fehler"}). Biete einen Rückruf an.`,
      });
    }
  }

  async function start() {
    setError(null);
    setLines([]);
    setPhase("preparing");
    try {
      // 1. Mikrofon
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        throw new Error("Der Mikrofonzugriff wurde verweigert. Bitte erlauben Sie das Mikrofon in Ihrem Browser.");
      }
      // 2. Sitzung + Tool-Liste vom Backend
      const [created, tools] = await Promise.all([
        apiFetch<VoiceSession>("/api/voice/session", { method: "POST", token: null }),
        apiFetch<{ name: string }[]>("/api/voice/tools", { token: null }),
      ]);
      const token = created.credentials.conversation_token;
      if (!token) throw new Error("Das Backend hat kein Gesprächs-Token geliefert.");
      session.current = {
        conversationId: created.conversation_id,
        voiceToken: created.voice_token,
        context: created.context,
        ended: false,
      };
      setConversationId(created.conversation_id);
      contextSent.current = false;
      // 3. Client-Tools: jedes Backend-Tool wird 1:1 weitergeleitet
      const clientTools = Object.fromEntries(tools.map((t) => [t.name, (params: unknown) => runTool(t.name, params)]));
      conversation.startSession({ conversationToken: token, connectionType: "webrtc", clientTools });
    } catch (err) {
      setPhase("idle");
      setError(err instanceof Error ? err.message : "Das Gespräch konnte nicht gestartet werden.");
    }
  }

  function stop() {
    // Erst unseren Zustand sauber abschließen, dann das SDK beenden (dessen Fehler dürfen nichts mehr kaputt machen)
    markEnded();
    try {
      conversation.endSession();
    } catch (err) {
      console.warn("Beenden der Sprachverbindung fehlgeschlagen:", err);
    }
  }

  function toggleMute() {
    try {
      conversation.setMuted(!conversation.isMuted);
    } catch (err) {
      console.warn("Mikrofon konnte nicht umgeschaltet werden:", err);
    }
  }

  const unavailable = voiceStatus !== null && !voiceStatus.configured;
  const connected = conversation.status === "connected";
  const callActive = phase === "preparing" || connected;

  const onActiveChangeRef = useRef(onActiveChange);
  useEffect(() => {
    onActiveChangeRef.current = onActiveChange;
  });
  useEffect(() => {
    onActiveChangeRef.current?.(callActive);
  }, [callActive]);

  return (
    <div className={compact ? "" : "rounded-2xl border border-navy-100 bg-white p-6 shadow-lg sm:p-8"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!compact && <h2 className="text-lg font-semibold text-navy-900">Sprachgespräch</h2>}
        <div className="flex flex-wrap gap-2" aria-live="polite">
          <Badge
            tone={
              connected ? "success" : conversation.status === "connecting" || phase === "preparing" ? "info" : "neutral"
            }
          >
            Verbindung:{" "}
            {connected
              ? "verbunden"
              : conversation.status === "connecting" || phase === "preparing"
                ? "wird aufgebaut …"
                : "getrennt"}
          </Badge>
          {connected && (
            <Badge tone={conversation.isSpeaking ? "accent" : "info"}>
              {conversation.isSpeaking ? "Bot spricht" : "Bot hört zu"}
            </Badge>
          )}
          {connected && conversation.isMuted && <Badge tone="warning">Mikrofon stumm</Badge>}
        </div>
      </div>

      {unavailable && (
        <div className="mt-4">
          <Alert tone="warning" title="Sprach-KI derzeit nicht verfügbar">
            {compact ? (
              "Unser KI-Assistent ist gerade nicht erreichbar. Bitte versuchen Sie es später erneut."
            ) : (
              <>
                Für dieses System sind noch keine ElevenLabs-Zugangsdaten hinterlegt (Anbieter: {voiceStatus?.provider}
                ). Das Dashboard ist trotzdem voll nutzbar. Einrichtung: docs/SETUP_VOICE_AGENT.md
              </>
            )}
          </Alert>
        </div>
      )}
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className={`${compact ? "mt-4" : "mt-6"} flex flex-wrap gap-3`}>
        {!connected ? (
          <Button
            size={compact ? "md" : "lg"}
            variant="accent"
            onClick={start}
            disabled={unavailable || phase === "preparing" || voiceStatus === null}
            className={compact ? "w-full" : undefined}
          >
            {phase === "preparing"
              ? "Verbindung wird aufgebaut …"
              : compact
                ? "Anruf starten"
                : "Jetzt mit unserem Rufbot sprechen"}
          </Button>
        ) : (
          <>
            <Button size={compact ? "md" : "lg"} variant="primary" onClick={stop}>
              {compact ? "Auflegen" : "Gespräch beenden"}
            </Button>
            <Button size={compact ? "md" : "lg"} variant="secondary" onClick={toggleMute}>
              {conversation.isMuted ? "Mikrofon einschalten" : "Mikrofon stummschalten"}
            </Button>
          </>
        )}
      </div>

      <div
        className={`${compact ? "mt-4 h-56" : "mt-6 h-72"} overflow-y-auto rounded-xl bg-navy-50 p-4 text-sm`}
        aria-live="polite"
        aria-label="Gesprächsverlauf"
      >
        {lines.length === 0 ? (
          <p className="text-navy-700">
            {phase === "ended"
              ? compact
                ? "Vielen Dank für Ihren Anruf!"
                : "Gespräch beendet. Die Dokumentation finden Mitarbeiter im Dashboard."
              : compact
                ? "Sie sprechen mit unserem KI-Assistenten. Er beantwortet Fragen und nimmt Termin- und Rückrufwünsche auf. Ihr Browser fragt beim Start nach dem Mikrofon."
                : "Der Gesprächsverlauf erscheint hier. Ihr Browser fragt beim Start nach dem Mikrofon."}
          </p>
        ) : (
          <ul className="space-y-2">
            {lines.map((l) =>
              l.role === "system" ? (
                <li key={l.id} className="text-center text-xs text-navy-700">
                  — {l.text} —
                </li>
              ) : (
                <li key={l.id} className={l.role === "agent" ? "pr-10" : "pl-10 text-right"}>
                  <span
                    className={`inline-block rounded-2xl px-3 py-2 ${
                      l.role === "agent" ? "bg-white text-navy-950 shadow-sm" : "bg-navy-900 text-white"
                    }`}
                  >
                    {l.text}
                  </span>
                </li>
              ),
            )}
          </ul>
        )}
      </div>
      {phase === "ended" && (
        <p className="mt-3 text-xs text-navy-700">
          Gesprächsnummer #{conversationId}. Termine sind erst nach Bestätigung durch einen Mitarbeiter verbindlich.
        </p>
      )}
    </div>
  );
}
