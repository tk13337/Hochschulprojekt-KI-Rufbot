/** FE-CT-QA: Qualitätsprüfung im Gespräch und Seite „KI-Qualität“ (US-33), Wissenslücken schließen (US-40) */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import QualityPage from "@/app/dashboard/qualitaet/page";
import { appendKeyword } from "@/components/quality/AddKeywordDialog";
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
        {
          query: "Verkauft ihr Gebrauchtwagen?",
          count: 2,
          last_asked: "2026-12-10T10:00:00",
          conversation_id: 7,
          answered_now: false,
        },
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
    expect(screen.getByRole("link", { name: "Eintrag anlegen" })).toHaveAttribute(
      "href",
      "/dashboard/wissensbasis?neu=Verkauft%20ihr%20Gebrauchtwagen%3F",
    );
  });

  it("FE-CT-QA-04: Wissenslücke als Suchwort an einen Eintrag hängen, danach „Wird jetzt beantwortet“", async () => {
    let answered = false;
    const gap = { query: "Leihauto Preis", count: 1, last_asked: "2026-12-12T10:00:00", conversation_id: 3 };
    const overview = () => ({
      days: 30,
      evaluated: 1,
      good: 0,
      to_check: 1,
      handover: 0,
      checks: [],
      knowledge_gaps: [{ ...gap, answered_now: answered }],
      flagged: [],
    });
    const entry = {
      id: 5,
      category: "faq",
      title: "Ersatzwagen",
      content: "Ab 25 Euro am Tag.",
      keywords: "leihwagen",
    };
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      const json = (body: unknown) =>
        Promise.resolve(new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } }));
      if (init?.method === "PATCH") {
        answered = true;
        return json({ ...entry, keywords: JSON.parse(String(init.body)).keywords });
      }
      return json(url.includes("/api/knowledge") ? [entry] : overview());
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<QualityPage />);

    await userEvent.click(await screen.findByRole("button", { name: "Als Suchwort ergänzen" }));
    await userEvent.click(await screen.findByRole("button", { name: "Frage an „Ersatzwagen“ anhängen" }));

    expect(await screen.findByText("Wird jetzt beantwortet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Als Suchwort ergänzen" })).not.toBeInTheDocument();
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === "PATCH")!;
    expect(patch[0]).toContain("/api/knowledge/5");
    expect(JSON.parse(String(patch[1]!.body))).toEqual({ keywords: "leihwagen, Leihauto Preis" });
  });

  it("FE-CT-QA-05: Suchwort wird ohne Doppelte angehängt", () => {
    expect(appendKeyword("leihwagen, ersatzwagen", "  Leihauto   Preis ")).toBe(
      "leihwagen, ersatzwagen, Leihauto Preis",
    );
    expect(appendKeyword("leihwagen, Leihauto Preis", "leihauto preis")).toBe("leihwagen, Leihauto Preis");
    expect(appendKeyword("", "Leihauto")).toBe("Leihauto");
  });
});
