/** FE-CT-NOTIF / FE-CT-STATUS: Benachrichtigungsdialog, Protokoll und Termin-Statusseite */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NotificationLog } from "@/components/appointments/NotificationLog";
import { NotifyDialog } from "@/components/appointments/NotifyDialog";
import { StatusCheck } from "@/components/site/StatusCheck";
import type { AppointmentNotification } from "@/lib/types";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

const PREVIEW = {
  available: true,
  channel: "email",
  recipient: "kunde@beispiel.test",
  subject: "Terminbestätigung NW-48213: Inspektion",
  body: "Guten Tag Erika Test,\n\nwir bestätigen Ihren Termin.",
  mode: "demo",
  reason: null,
};

describe("NotifyDialog", () => {
  it("FE-CT-NOTIF-01: zeigt Vorschau, Empfänger und Demo-Hinweis; Bestätigen sendet notify=true", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(PREVIEW)));
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<NotifyDialog appointmentId={1} target="bestaetigt" onCancel={vi.fn()} onConfirm={onConfirm} />);

    expect(await screen.findByText("Terminbestätigung NW-48213: Inspektion")).toBeInTheDocument();
    expect(screen.getByText("kunde@beispiel.test")).toBeInTheDocument();
    expect(screen.getByText(/Demo-Modus/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Termin bestätigen und Kunden benachrichtigen" }));
    expect(onConfirm).toHaveBeenCalledWith(true);
  });

  it("FE-CT-NOTIF-02: Häkchen entfernen -> Bestätigen ohne Benachrichtigung", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(PREVIEW)));
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<NotifyDialog appointmentId={1} target="bestaetigt" onCancel={vi.fn()} onConfirm={onConfirm} />);
    await userEvent.click(await screen.findByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Termin bestätigen" }));
    expect(onConfirm).toHaveBeenCalledWith(false);
  });

  it("FE-CT-NOTIF-03: ohne E-Mail-Adresse Hinweis auf telefonische Information, kein Häkchen", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ ...PREVIEW, available: false, recipient: null, reason: "Keine E-Mail-Adresse hinterlegt – bitte den Kunden telefonisch informieren." }),
      ),
    );
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<NotifyDialog appointmentId={1} target="abgelehnt" onCancel={vi.fn()} onConfirm={onConfirm} />);
    expect(await screen.findByText(/telefonisch informieren/)).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Anfrage ablehnen" }));
    expect(onConfirm).toHaveBeenCalledWith(false);
  });
});

describe("NotificationLog", () => {
  it("FE-CT-NOTIF-04: zeigt Status und Fehlergrund jeder Benachrichtigung", () => {
    const items: AppointmentNotification[] = [
      { id: 1, event: "termin_bestaetigt", channel: "email", recipient: "a@b.test", subject: "S1", body: "B1", status: "gesendet", provider: "brevo", error: null, created_at: "2026-12-08T10:00:00" },
      { id: 2, event: "termin_abgelehnt", channel: "email", recipient: "a@b.test", subject: "S2", body: "B2", status: "fehlgeschlagen", provider: "brevo", error: "Key not found", created_at: "2026-12-08T11:00:00" },
    ];
    render(<NotificationLog items={items} />);
    expect(screen.getByText("gesendet")).toBeInTheDocument();
    expect(screen.getByText("fehlgeschlagen")).toBeInTheDocument();
    expect(screen.getByText("Fehler: Key not found")).toBeInTheDocument();
  });
});

describe("StatusCheck", () => {
  async function fill() {
    await userEvent.type(screen.getByLabelText("Vorgangsnummer"), "NW-48213");
    await userEvent.type(screen.getByLabelText("Telefonnummer"), "0461 123456");
    await userEvent.click(screen.getByRole("button", { name: "Status prüfen" }));
  }

  it("FE-CT-STATUS-01: zeigt Status und Termin zur Vorgangsnummer", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ reference_code: "NW-48213", service_type: "Inspektion", status: "bestaetigt", status_text: "Ihr Termin ist verbindlich bestätigt.", slot: "Dienstag, 15.12.2026, 09:30–10:30 Uhr" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<StatusCheck />);
    await fill();
    expect(await screen.findByText("Ihr Termin ist verbindlich bestätigt.")).toBeInTheDocument();
    expect(screen.getByText("Bestätigt")).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body)).toEqual({ reference_code: "NW-48213", phone: "0461 123456" });
  });

  it("FE-CT-STATUS-02: unbekannte Kombination -> verständliche Meldung", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ detail: "Keine Terminanfrage gefunden. Bitte Vorgangsnummer und Telefonnummer prüfen." }, 404)),
    );
    render(<StatusCheck />);
    await fill();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Keine Terminanfrage gefunden"));
  });
});
