/**
 * HTTP-Client für die Backend-API.
 *
 * - Basis-URL aus NEXT_PUBLIC_API_URL (Standard: http://localhost:8000)
 * - Mitarbeiter-Token wird im localStorage gehalten und automatisch mitgesendet
 * - Fehlerantworten werden in verständliche deutsche Meldungen übersetzt
 *
 * API-Schlüssel externer Dienste kommen hier NIE vor – sie liegen nur im Backend.
 */

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

const TOKEN_KEY = "rufbot_token";
export const LOGOUT_EVENT = "rufbot:logout";
/** Wird nach jeder erfolgreichen Änderung (POST/PATCH/PUT/DELETE) ausgelöst, z. B. für die Zähler der Seitenleiste. */
export const DATA_CHANGED_EVENT = "rufbot:data-changed";

/** Anmelde-Token aus dem Browser-Speicher (null auf dem Server oder ohne Anmeldung). */
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

/** Speichert das Anmelde-Token nach dem Login. */
export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

/** Löscht das Anmelde-Token (Abmelden). */
export function clearToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
}

/** Fehler eines API-Aufrufs mit HTTP-Status und deutscher Meldung für die Anzeige. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const FIELD_LABELS: Record<string, string> = {
  customer_name: "Name",
  customer_phone: "Telefonnummer",
  name: "Name",
  phone: "Telefonnummer",
  caller_phone: "Telefonnummer",
  service_type: "Leistung",
  label: "Leistung",
  keywords: "Suchwörter",
  reason: "Grund",
  title: "Titel",
  content: "Inhalt",
  email: "E-Mail",
  password: "Passwort",
  full_name: "Name",
  opening_hours: "Öffnungszeiten",
  start: "Beginn",
  end: "Ende",
};

type ValidationIssue = { loc?: (string | number)[]; msg?: string };

/** Wandelt eine FastAPI-Fehlerantwort in einen lesbaren deutschen Text um. */
export function errorMessage(body: unknown, status: number): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return (detail as ValidationIssue[])
      .map((issue) => {
        const field = String(issue.loc?.[issue.loc.length - 1] ?? "");
        const label = FIELD_LABELS[field] ?? field;
        const msg = (issue.msg ?? "ungültig").replace(/^Value error,\s*/, "");
        return label && field !== "body" ? `${label}: ${msg}` : msg;
      })
      .join(" · ");
  }
  if (status === 0) return "Der Server ist nicht erreichbar. Läuft das Backend?";
  return `Unerwarteter Fehler (HTTP ${status}).`;
}

type ApiOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  /** Eigenes Token (z. B. Gesprächs-Token). Standard: Mitarbeiter-Token. */
  token?: string | null;
};

/** Ruft die REST-API auf. Setzt das Anmelde-Token, wandelt Fehler in `ApiError` um und meldet bei abgelaufener Anmeldung (401) ab. */
export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, token, ...init } = options;
  const headers = new Headers(init.headers);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  const usesStaffToken = token === undefined;
  const bearer = usesStaffToken ? getToken() : token;
  if (bearer) headers.set("Authorization", `Bearer ${bearer}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, errorMessage(null, 0));
  }

  const changed = response.ok && (init.method ?? "GET").toUpperCase() !== "GET";
  if (changed && typeof window !== "undefined") window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && usesStaffToken && bearer) {
      clearToken();
      window.dispatchEvent(new Event(LOGOUT_EVENT));
    }
    throw new ApiError(response.status, errorMessage(data, response.status));
  }
  return data as T;
}

/** Kurzformen von `apiFetch` für die HTTP-Methoden. */
export const api = {
  /** Lädt Daten (GET). */
  get: <T>(path: string) => apiFetch<T>(path),
  /** Legt an oder löst eine Aktion aus (POST). */
  post: <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: "POST", body: body ?? {} }),
  /** Ändert einzelne Felder (PATCH). */
  patch: <T>(path: string, body: unknown) => apiFetch<T>(path, { method: "PATCH", body }),
  /** Ersetzt einen Datensatz vollständig (PUT). */
  put: <T>(path: string, body: unknown) => apiFetch<T>(path, { method: "PUT", body }),
  /** Löscht (DELETE). */
  del: (path: string) => apiFetch<void>(path, { method: "DELETE" }),
};

/** Baut einen Query-String und lässt leere Werte weg. */
export function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/**
 * Lädt eine Datei (z. B. CSV-Export) mit dem Mitarbeiter-Token und startet den Download im Browser.
 * Ein normaler Link ginge nicht, weil das Token im Header mitgeschickt werden muss.
 */
export async function downloadFile(path: string, fallbackName: string): Promise<void> {
  const bearer = getToken();
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { headers: bearer ? { Authorization: `Bearer ${bearer}` } : {} });
  } catch {
    throw new ApiError(0, errorMessage(null, 0));
  }
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);
    throw new ApiError(response.status, errorMessage(data, response.status));
  }
  const name = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
