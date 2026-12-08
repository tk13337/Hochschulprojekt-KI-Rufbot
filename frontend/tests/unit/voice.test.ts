/** FE-UT-VOICE: Verständliche Meldungen bei Abbruch der Sprachverbindung (DEF-013) */
import { describe, expect, it } from "vitest";

import { describeDisconnect } from "@/lib/voice";

describe("describeDisconnect", () => {
  it("FE-UT-VOICE-01: reguläres Ende durch Nutzer oder Bot -> keine Fehlermeldung", () => {
    expect(describeDisconnect({ reason: "user" })).toBeNull();
    expect(describeDisconnect({ reason: "agent", closeCode: 1000 })).toBeNull();
    expect(describeDisconnect(undefined)).toBeNull();
  });

  it("FE-UT-VOICE-02: ElevenLabs-Code 3000 -> Hinweis auf nicht verfügbaren Agenten/Guthaben", () => {
    const msg = describeDisconnect({
      reason: "error",
      message: "Connection closed",
      closeCode: 3000,
      closeReason: "The AI agent you are trying to reach is not available.",
    });
    expect(msg).toMatch(/nicht verfügbar/);
    expect(msg).toMatch(/guthaben/i);
  });

  it("FE-UT-VOICE-03: Code 3000 auch, wenn das SDK ihn als 'agent' meldet", () => {
    expect(describeDisconnect({ reason: "agent", closeCode: 3000 })).toMatch(/nicht verfügbar/);
  });

  it("FE-UT-VOICE-04: sonstiger Fehler -> Grund wird angezeigt", () => {
    expect(describeDisconnect({ reason: "error", message: "Netzwerkfehler" })).toBe(
      "Die Verbindung zur Sprach-KI wurde unterbrochen: Netzwerkfehler",
    );
  });
});
