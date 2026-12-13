/** FE-CT-DB: Eigene Leistungen für die Direktbuchung in den Einstellungen (US-39) */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import {
  DirectBookingServices,
  type DirectBookingValue,
  parseKeywords,
} from "@/components/settings/DirectBookingServices";

const CHOICES = [
  { key: "reifenwechsel", label: "Reifenwechsel" },
  { key: "oelwechsel", label: "Ölwechsel" },
];

const INITIAL: DirectBookingValue = { auto_confirm_services: ["reifenwechsel"], custom_routine_services: [] };
// Zuletzt gemeldeter Stand (wie ihn die Einstellungsseite speichern würde)
let latest = INITIAL;
beforeEach(() => {
  latest = INITIAL;
});

function Harness() {
  const [value, setValue] = useState(INITIAL);
  return (
    <DirectBookingServices
      value={value}
      choices={CHOICES}
      onChange={(next) => {
        latest = next;
        setValue(next);
      }}
    />
  );
}

describe("Direktbuchung: eigene Leistungen", () => {
  it("FE-CT-DB-01: Neue Leistung erscheint angehakt in der Liste und lässt sich abwählen", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText("Name der Leistung"), "Scheibenwischer wechseln");
    await userEvent.type(screen.getByLabelText(/Weitere Suchwörter/), "Wischblätter, wischblätter , Wischer");
    await userEvent.click(screen.getByRole("button", { name: "Hinzufügen" }));

    const box = screen.getByRole("checkbox", { name: /Scheibenwischer wechseln/ });
    expect(box).toBeChecked();
    expect(screen.getByText(/auch: Wischblätter, Wischer/)).toBeInTheDocument();
    expect(latest.custom_routine_services[0]).toMatchObject({
      label: "Scheibenwischer wechseln",
      keywords: ["Wischblätter", "Wischer"],
    });
    expect(latest.custom_routine_services[0].key).toMatch(/^eigen_[a-z0-9]+$/);
    expect(screen.getByLabelText("Name der Leistung")).toHaveValue("");

    await userEvent.click(box);
    expect(latest.auto_confirm_services).toEqual(["reifenwechsel"]);
  });

  it("FE-CT-DB-02: Doppelter Name wird abgelehnt, Entfernen nimmt die Leistung auch aus der Auswahl", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText("Name der Leistung"), "reifenwechsel{Enter}");
    expect(screen.getByText("Die Leistung „reifenwechsel“ gibt es schon.")).toBeInTheDocument();
    expect(latest.custom_routine_services).toEqual([]);

    await userEvent.clear(screen.getByLabelText("Name der Leistung"));
    await userEvent.type(screen.getByLabelText("Name der Leistung"), "Fahrzeugwäsche{Enter}");
    expect(latest.auto_confirm_services).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Fahrzeugwäsche entfernen" }));
    expect(latest).toEqual({ auto_confirm_services: ["reifenwechsel"], custom_routine_services: [] });
  });

  it("FE-CT-DB-03: Suchwörter werden getrimmt, leere und doppelte entfallen", () => {
    expect(parseKeywords(" Wischer ,, wischer, Wisch  blätter ")).toEqual(["Wischer", "Wisch blätter"]);
  });
});
