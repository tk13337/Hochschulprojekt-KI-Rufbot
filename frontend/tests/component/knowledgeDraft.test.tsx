/** FE-CT-KB-DRAFT: Wissenslücke als neuer Eintrag – Formular mit der Frage vorausgefüllt (US-40) */
import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import KnowledgePage from "@/app/dashboard/wissensbasis/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("neu=Habt ihr einen Leihwagen?"),
}));

afterEach(() => vi.unstubAllGlobals());

it("FE-CT-KB-01: ?neu=<Frage> öffnet einen neuen Eintrag mit Frage als Titel und Suchwort", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(new Response("[]", { headers: { "Content-Type": "application/json" } }))),
  );
  render(<KnowledgePage />);

  const dialog = await screen.findByRole("dialog", { name: "Neuer Eintrag" });
  expect(dialog).toHaveTextContent("Ein Anrufer hat gefragt: „Habt ihr einen Leihwagen?“");
  expect(screen.getAllByDisplayValue("Habt ihr einen Leihwagen?")).toHaveLength(2); // Titel und Suchwörter
});
