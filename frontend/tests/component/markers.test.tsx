/** FE-CT-MARK: Markierungen (US-37) – Etikett, Auswahl und Filter */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MarkerBadge, MarkerFilter, MarkerSelect } from "@/components/lists/Markers";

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
});
