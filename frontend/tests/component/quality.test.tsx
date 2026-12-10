/** FE-CT-QA: Qualitätsprüfung im Gespräch und Seite „KI-Qualität“ (US-33) */
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import QualityPage from "@/app/dashboard/qualitaet/page";
import { QualityChecks } from "@/components/quality/QualityChecks";
import type { QualityOverview } from "@/lib/types";

afterEach(() => vi.unstubAllGlobals());

describe("Qualitätsprüfung", () => {
  it("FE-CT-QA-01: zeigt Gesamturteil und jedes Ergebnis als Text, nicht nur als Farbe", () => {
    render(
      <QualityChecks
        quality={{
          rating: "pruefen",
          reason: null,
          checks: [
            { key: "anliegen", label: "Anliegen erkannt", result: "ok", text: "Terminwunsch: Inspektion" },
            { key: "termin", label: "Termin korrekt aufgenommen", result: "problem", text: "keine Anfrage" },
            { key: "wissen", label: "Wissensbasis ausreichend", result: "nicht_zutreffend", text: "keine Frage" },
          ],
        }}
      />,
    );
    expect(screen.getByText("Bitte prüfen")).toBeInTheDocument();
    const items = within(screen.getByRole("list", { name: "Prüfpunkte" })).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      expect.stringContaining("ErfülltAnliegen erkannt"),
      expect.stringContaining("ProblemTermin korrekt aufgenommen"),
      expect.stringContaining("EntfälltWissensbasis ausreichend"),
    ]);
  });

  it("FE-CT-QA-02: manuelles Gespräch wird nicht bewertet", () => {
    render(<QualityChecks quality={{ rating: "nicht_bewertet", reason: "Manuell erfasst.", checks: [] }} />);
    expect(screen.getByText("Manuell erfasst.")).toBeInTheDocument();
  });

  it("FE-CT-QA-03: Seite zeigt Quote, Prüfpunkte, Wissenslücken und verlinkt Gespräche", async () => {
    const data: QualityOverview = {
      days: 30,
      evaluated: 4,
      good: 3,
      to_check: 1,
      handover: 2,
      checks: [{ key: "wissen", label: "Wissensbasis ausreichend", ok: 2, hinweis: 0, problem: 1 }],
      knowledge_gaps: [
        { query: "Verkauft ihr Gebrauchtwagen?", count: 2, last_asked: "2026-12-10T10:00:00", conversation_id: 7 },
      ],
      flagged: [
        {
          conversation_id: 8,
          started_at: "2026-12-10T11:00:00",
          caller_name: "Tina Termin",
          concern: "Inspektion",
          problems: ["Termin korrekt aufgenommen"],
        },
      ],
    };
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json" } })),
    );
    render(<QualityPage />);

    expect(await screen.findByText("75 %")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Wissensbasis ausreichend: 2 erfüllt, 0 Hinweis, 1 Problem/ }),
    ).toBeVisible();
    expect(screen.getByText("„Verkauft ihr Gebrauchtwagen?“")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gespräch" })).toHaveAttribute("href", "/dashboard/gespraeche?open=7");
    expect(screen.getByRole("link", { name: "Öffnen" })).toHaveAttribute("href", "/dashboard/gespraeche?open=8");
  });
});
