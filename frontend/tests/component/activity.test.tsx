/** FE-CT-ACT: „Erledigt“ nur durch Admin zurücknehmbar und Admin-Seite „Aktivitäten“ (US-41) */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import ActivityPage from "@/app/dashboard/aktivitaeten/page";
import CallbacksPage from "@/app/dashboard/rueckrufe/page";
import type { ActivityOverview, Callback, User } from "@/lib/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => vi.unstubAllGlobals());

const user = (role: User["role"]): User => ({
  id: 1,
  email: "x@example.test",
  full_name: role === "admin" ? "Anna Admin" : "Max Mitarbeiter",
  role,
  is_active: true,
  created_at: "2026-12-01T08:00:00",
});

const callback = (id: number, status: Callback["status"]): Callback => ({
  id,
  conversation_id: null,
  name: `Kunde ${id}`,
  phone: "0461 1234",
  customer_number: null,
  reason: "Rückfrage",
  preferred_time: null,
  staff_note: null,
  status,
  marker: null,
  created_at: "2026-12-12T09:00:00",
  updated_at: "2026-12-12T09:00:00",
});

/** fetch-Attrappe: `/api/auth/me` liefert `me`, alle anderen Pfade die Antwort aus `routes` (erster passender Teil). */
function stubFetch(me: User, routes: Record<string, unknown>) {
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>((url) => {
    const body = url.includes("/api/auth/me") ? me : Object.entries(routes).find(([part]) => url.includes(part))?.[1];
    return Promise.resolve(
      new Response(JSON.stringify(body ?? []), { headers: { "Content-Type": "application/json" } }),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const OVERVIEW: ActivityOverview = {
  items: [
    {
      id: 2,
      message: "Status geändert: Bestätigt",
      actor: "Max Mitarbeiter",
      created_at: "2026-12-12T10:00:00",
      entity_type: "appointment",
      entity_id: 7,
      entity_label: "Tina Termin – Inspektion",
    },
    {
      id: 1,
      message: "Status geändert: Erledigt",
      actor: "KI-Assistent",
      created_at: "2026-12-12T09:00:00",
      entity_type: "callback",
      entity_id: 3,
      entity_label: null,
    },
  ],
  actors: ["KI-Assistent", "Max Mitarbeiter"],
  truncated: false,
};

describe("Aktivitäten und Wiederöffnen", () => {
  it("FE-CT-ACT-01: Mitarbeiter sieht bei erledigtem Rückruf keine Statusauswahl, bei offenem schon", async () => {
    stubFetch(user("staff"), { "/api/callbacks": [callback(1, "erledigt"), callback(2, "offen")] });
    render(<CallbacksPage />);

    expect(await screen.findByText("Wieder öffnen nur durch Administrator")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Status von Rückruf 1" })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Status von Rückruf 2" })).toBeInTheDocument();
  });

  it("FE-CT-ACT-02: Admin kann einen erledigten Rückruf wieder öffnen", async () => {
    const fetchMock = stubFetch(user("admin"), { "/api/callbacks": [callback(1, "erledigt")] });
    render(<CallbacksPage />);

    const select = await screen.findByRole("combobox", { name: "Status von Rückruf 1" });
    await userEvent.selectOptions(select, "offen");
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === "PATCH");
    expect(patch?.[0]).toContain("/api/callbacks/1");
    expect(JSON.parse(String(patch?.[1]?.body))).toEqual({ status: "offen" });
  });

  it("FE-CT-ACT-03: Seite listet wer was wann, verlinkt den Vorgang und filtert nach Person", async () => {
    const fetchMock = stubFetch(user("admin"), { "/api/activity": OVERVIEW });
    render(<ActivityPage />);

    const row = (await screen.findByText("Status geändert: Bestätigt")).closest("tr")!;
    expect(within(row).getByText("Max Mitarbeiter")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Tina Termin – Inspektion" })).toHaveAttribute(
      "href",
      "/dashboard/termine?open=7",
    );
    expect(screen.getByText("gelöscht")).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Person"), "Max Mitarbeiter");
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("actor=Max+Mitarbeiter"))).toBe(true);
  });

  it("FE-CT-ACT-04: Mitarbeiter sieht statt der Liste einen Hinweis und lädt keine Aktivitäten", async () => {
    const fetchMock = stubFetch(user("staff"), { "/api/activity": OVERVIEW });
    render(<ActivityPage />);

    expect(await screen.findByText(/nur für Administratoren/)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/activity"))).toBe(false);
  });
});
