/** FE-UT-LBL: Frontend-Regeln stimmen mit dem Backend überein */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { APPOINTMENT_STATUS, APPOINTMENT_TRANSITIONS, MARKER_LABELS } from "@/lib/labels";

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

describe("Markierungen", () => {
  it("FE-UT-LBL-04: Werte und Bezeichnungen stimmen mit dem Backend überein (enums.py, labels.py)", () => {
    const read = (file: string) => readFileSync(path.resolve(__dirname, `../../../backend/app/${file}`), "utf-8");
    const enumBlock = read("models/enums.py").split("class Marker(StrEnum):")[1].split("\nclass ")[0];
    const values = Object.fromEntries([...enumBlock.matchAll(/(\w+) = "(\w+)"/g)].map((m) => [m[1], m[2]]));
    const labelBlock = read("services/labels.py").split("MARKER = {")[1].split("}")[0];
    const backend = Object.fromEntries(
      [...labelBlock.matchAll(/Marker\.(\w+): "([^"]+)"/g)].map((m) => [values[m[1]], m[2]]),
    );
    const frontend = Object.fromEntries(Object.entries(MARKER_LABELS).map(([k, v]) => [k, v.label]));
    expect(frontend).toEqual(backend);
    expect(Object.keys(frontend)).toEqual(Object.values(values)); // gleiche Reihenfolge wie im Backend
  });
});
