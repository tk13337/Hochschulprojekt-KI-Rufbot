/** FE-UT-FMT: Datums- und Textformatierung */
import { describe, expect, it } from "vitest";

import {
  addDays,
  formatDate,
  formatDateTime,
  formatSlot,
  formatTime,
  isoDate,
  toLocalInput,
  truncate,
} from "@/lib/format";

describe("Formatierung", () => {
  it("FE-UT-FMT-01: zeigt Backend-Zeiten unverändert (keine UTC-Verschiebung)", () => {
    expect(formatDateTime("2026-12-08T10:30:00")).toBe("08.12.2026, 10:30 Uhr");
    expect(formatDate("2026-12-08T23:59:00")).toBe("08.12.2026");
    expect(formatTime("2026-12-08T07:05:00")).toBe("07:05");
  });

  it("FE-UT-FMT-02: leere Werte werden als Strich angezeigt", () => {
    expect(formatDateTime(null)).toBe("–");
    expect(formatSlot(null, null)).toBe("–");
    expect(truncate(undefined)).toBe("–");
  });

  it("FE-UT-FMT-03: Zeitfenster", () => {
    expect(formatSlot("2026-12-08T10:30:00", "2026-12-08T11:30:00")).toBe("08.12.2026, 10:30–11:30 Uhr");
  });

  it("FE-UT-FMT-04: Werte für datetime-local und ISO-Datum", () => {
    expect(toLocalInput("2026-12-08T10:30:00")).toBe("2026-12-08T10:30");
    expect(isoDate(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(isoDate(addDays(new Date(2026, 11, 31), 1))).toBe("2027-01-01");
  });

  it("FE-UT-FMT-05: kürzt lange Texte", () => {
    expect(truncate("abcdefghij", 5)).toBe("abcd…");
    expect(truncate("kurz", 10)).toBe("kurz");
  });
});
