/** FE-UT-LBL: Frontend-Regeln stimmen mit dem Backend überein */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { APPOINTMENT_STATUS, APPOINTMENT_TRANSITIONS } from "@/lib/labels";

describe("Terminstatus", () => {
  it("FE-UT-LBL-01: erlaubte Statuswechsel sind identisch mit backend/app/services/appointment_service.py", () => {
    const source = readFileSync(
      path.resolve(__dirname, "../../../backend/app/services/appointment_service.py"),
      "utf-8",
    );
    const backend: Record<string, string[]> = {};
    for (const match of source.matchAll(/S\.(\w+): frozenset\(\{?([^)]*?)\}?\)/g)) {
      const targets = [...match[2].matchAll(/S\.(\w+)/g)].map((m) => m[1].toLowerCase());
      backend[match[1].toLowerCase()] = targets.sort();
    }
    const frontend = Object.fromEntries(Object.entries(APPOINTMENT_TRANSITIONS).map(([k, v]) => [k, [...v].sort()]));
    expect(frontend).toEqual(backend);
  });

  it("FE-UT-LBL-02: kein direkter Wechsel von 'offen' zu 'bestätigt'", () => {
    expect(APPOINTMENT_TRANSITIONS.offen).not.toContain("bestaetigt");
  });

  it("FE-UT-LBL-03: jeder Status hat ein deutsches Label", () => {
    expect(Object.values(APPOINTMENT_STATUS).map((s) => s.label)).toEqual([
      "Offen",
      "Vorgeschlagen",
      "Bestätigt",
      "Abgelehnt",
      "Erledigt",
      "Vom Kunden abgesagt",
    ]);
  });
});
