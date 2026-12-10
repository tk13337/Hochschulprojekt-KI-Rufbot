/** FE-CT-CUST: Kundenübersicht mit Kundennummer, Filterkacheln und Suche (US-32) */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import CustomersPage from "@/app/dashboard/kunden/page";
import type { CustomerOverview } from "@/lib/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

const OVERVIEW: CustomerOverview = {
  total: 2,
  with_open: 1,
  regulars: 1,
  new_customers: 2,
  customers: [
    {
      number: "K-10001",
      phone: "+49461111111",
      name: "Anna Alt",
      email: "anna@beispiel.test",
      first_contact: "2026-12-01T09:00:00",
      last_contact: "2026-12-09T10:00:00",
      appointments: 1,
      callbacks: 1,
      conversations: 0,
      open_items: 1,
      next_appointment: "2026-12-15T10:00:00",
    },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe("Kundenübersicht", () => {
  it("FE-CT-CUST-01: zeigt Kennzahlen, Kundennummer und verlinkt die Kundenhistorie", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(OVERVIEW)));
    render(<CustomersPage />);

    expect(await screen.findByText("K-10001")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anna Alt" })).toHaveAttribute(
      "href",
      "/dashboard/kunde?phone=%2B49461111111",
    );
    expect(screen.getByText("1 offen")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Kunden gesamt\s*2/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("FE-CT-CUST-02: Filterkachel und Suche werden als Query-Parameter an die API übergeben", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse(OVERVIEW)));
    vi.stubGlobal("fetch", fetchMock);
    render(<CustomersPage />);
    await screen.findByText("K-10001");

    await userEvent.click(screen.getByRole("button", { name: /Stammkunden/ }));
    await waitFor(() => expect(String(fetchMock.mock.lastCall?.[0])).toContain("filter=stamm"));
    expect(screen.getByRole("button", { name: /Stammkunden/ })).toHaveAttribute("aria-pressed", "true");

    await userEvent.type(screen.getByRole("searchbox"), "K-10001");
    await waitFor(() => expect(String(fetchMock.mock.lastCall?.[0])).toContain("q=K-10001"));
  });
});
