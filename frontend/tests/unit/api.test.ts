/** FE-UT-API: Fehlermeldungen, Query-Strings und Token-Behandlung des API-Clients */
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, apiFetch, clearToken, errorMessage, query, setToken } from "@/lib/api";

describe("errorMessage", () => {
  it("FE-UT-API-01: übernimmt deutsche Fachfehler des Backends", () => {
    expect(errorMessage({ detail: "Das Zeitfenster ist bereits belegt." }, 409)).toBe(
      "Das Zeitfenster ist bereits belegt.",
    );
  });

  it("FE-UT-API-02: übersetzt Validierungsfehler mit Feldnamen", () => {
    const body = {
      detail: [
        {
          loc: ["body", "customer_phone"],
          msg: "Value error, Die Telefonnummer ist zu kurz – vermutlich unvollständig.",
        },
      ],
    };
    expect(errorMessage(body, 422)).toBe("Telefonnummer: Die Telefonnummer ist zu kurz – vermutlich unvollständig.");
  });

  it("FE-UT-API-03: Server nicht erreichbar", () => {
    expect(errorMessage(null, 0)).toMatch(/nicht erreichbar/);
  });
});

describe("query", () => {
  it("FE-UT-API-04: lässt leere Parameter weg", () => {
    expect(query({ status: "offen", q: "", category: undefined })).toBe("?status=offen");
    expect(query({})).toBe("");
  });
});

describe("apiFetch", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearToken();
  });

  it("FE-UT-API-05: sendet Mitarbeiter-Token und wirft ApiError mit Meldung", async () => {
    setToken("abc");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ detail: "Nur für Administratoren." }), { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch("/api/users")).rejects.toEqual(new ApiError(403, "Nur für Administratoren."));
    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer abc");
  });

  it("FE-UT-API-06: 401 meldet ab (Token wird entfernt)", async () => {
    setToken("abgelaufen");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: "x" }), { status: 401 })));
    const onLogout = vi.fn();
    window.addEventListener("rufbot:logout", onLogout);
    await expect(apiFetch("/api/auth/me")).rejects.toBeInstanceOf(ApiError);
    expect(window.localStorage.getItem("rufbot_token")).toBeNull();
    expect(onLogout).toHaveBeenCalled();
  });

  it("FE-UT-API-07: eigenes Gesprächs-Token ersetzt das Mitarbeiter-Token", async () => {
    setToken("mitarbeiter");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await apiFetch("/api/voice/tools/search_knowledge", { method: "POST", body: { query: "x" }, token: "gespraech" });
    expect((fetchMock.mock.calls[0][1].headers as Headers).get("Authorization")).toBe("Bearer gespraech");
  });
});
