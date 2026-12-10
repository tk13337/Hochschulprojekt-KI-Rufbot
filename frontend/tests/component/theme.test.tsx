/** FE-CT-THEME: Hell-/Dunkelmodus des Mitarbeiterbereichs (US-31) */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { THEME_INIT_SCRIPT, THEME_KEY } from "@/lib/theme";

afterEach(() => {
  document.documentElement.removeAttribute("data-theme");
  window.localStorage.clear();
});

describe("Dunkelmodus", () => {
  it("FE-CT-THEME-01: Schalter wechselt den Modus und merkt sich die Wahl", async () => {
    document.documentElement.setAttribute("data-theme", "light");
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Dunkler Modus" });
    expect(button).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(button);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(button).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(button);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("light");
  });

  it("FE-CT-THEME-02: Start-Skript übernimmt die gespeicherte Wahl vor dem ersten Zeichnen", () => {
    window.localStorage.setItem(THEME_KEY, "dark");
    new Function(THEME_INIT_SCRIPT)();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
