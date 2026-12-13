/** FE-CT-MARK: Markierungen (US-37) – Etikett, Auswahl, Filter und Seite „Markierungen“ */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import MarkersPage from "@/app/dashboard/markierungen/page";
import { CLOSED_MARKER_HINT, MarkerBadge, MarkerFilter, MarkerSelect } from "@/components/lists/Markers";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("m=rueckfrage_kunde"),
}));

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("Markierungen", () => {
  it("FE-CT-MARK-01: Etikett zeigt die deutsche Bezeichnung, ohne Markierung nichts", () => {
    const { container, rerender } = render(<MarkerBadge marker="wartet_auf_teile" />);
    expect(screen.getByText("Wartet auf Teile")).toBeInTheDocument();
    rerender(<MarkerBadge marker={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("FE-CT-MARK-02: Auswahl setzt eine Markierung und „Keine Markierung“ entfernt sie (null)", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<MarkerSelect value={null} onChange={onChange} label="Markierung von Rückruf 1" />);
    const select = screen.getByRole("combobox", { name: "Markierung von Rückruf 1" });
    await userEvent.selectOptions(select, "Dringend");
    expect(onChange).toHaveBeenLastCalledWith("dringend");

    rerender(<MarkerSelect value="dringend" onChange={onChange} label="Markierung von Rückruf 1" />);
    await userEvent.selectOptions(select, "Keine Markierung");
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("FE-CT-MARK-03: Filter bietet alle vier Markierungen und „Alle“", async () => {
    const onChange = vi.fn();
    render(<MarkerFilter value="" onChange={onChange} />);
    const group = screen.getByRole("group", { name: "Nach Markierung filtern" });
    expect(group.querySelectorAll("button")).toHaveLength(5);
    await userEvent.click(screen.getByRole("button", { name: /Unfall\/Versicherung/ }));
    expect(onChange).toHaveBeenCalledWith("unfall_versicherung");
  });

  it("FE-CT-MARK-04: Hinweis nur bei abgeschlossenem, markiertem Vorgang", () => {
    const props = { onChange: vi.fn(), label: "Markierung des Gesprächs" };
    const { rerender } = render(<MarkerSelect {...props} value="dringend" />);
    expect(screen.queryByText(CLOSED_MARKER_HINT)).not.toBeInTheDocument();
    rerender(<MarkerSelect {...props} value={null} closed />);
    expect(screen.queryByText(CLOSED_MARKER_HINT)).not.toBeInTheDocument();
    rerender(<MarkerSelect {...props} value="dringend" closed />);
    expect(screen.getByText(CLOSED_MARKER_HINT)).toBeInTheDocument();
  });

  it("FE-CT-MARK-05: Seite zeigt erledigte markierte Vorgänge unter „Abgeschlossen“", async () => {
    const conversation = {
      id: 7,
      started_at: "2026-12-12T10:00:00",
      caller_name: "Erika Muster",
      concern: "Reifenwechsel und Inspektion",
      summary: null,
      status: "erledigt",
      marker: "rueckfrage_kunde",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => Promise.resolve(jsonResponse(url.includes("/api/conversations") ? [conversation] : []))),
    );
    render(<MarkersPage />);

    const closed = (await screen.findByRole("heading", { name: "Abgeschlossen (1)" })).closest("section, div")!;
    expect(within(closed as HTMLElement).getByText("Gespräch: Reifenwechsel und Inspektion")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Gespräche (0)" })).toBeInTheDocument();
    expect(screen.getByText("Keine offenen Gespräche mit dieser Markierung.")).toBeInTheDocument();
  });
});
