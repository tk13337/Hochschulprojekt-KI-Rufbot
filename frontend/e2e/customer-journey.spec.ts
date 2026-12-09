/**
 * E2E-01 bis E2E-04: Hauptablauf über Webseite, Dashboard und Terminstatus-Seite.
 *
 * Die Terminanfrage selbst entsteht im Echtbetrieb im Gespräch mit der Sprach-KI.
 * Das lässt sich nicht automatisiert sprechen – sie wird hier deshalb über dieselbe
 * API angelegt, die auch der Bot nutzt. Alles Weitere läuft über die Oberfläche.
 */
import { type APIRequestContext, type Page, expect, request, test } from "@playwright/test";

const API = process.env.E2E_API_URL!;
const EMAIL = process.env.E2E_ADMIN_EMAIL!;
const PASSWORD = process.env.E2E_ADMIN_PASSWORD!;

const CUSTOMER = { name: "Erika E2E", phone: "0461 5550123" };

async function apiAsStaff(): Promise<APIRequestContext> {
  const anon = await request.newContext({ baseURL: API });
  const res = await anon.post("/api/auth/login", { data: { email: EMAIL, password: PASSWORD } });
  expect(res.ok()).toBeTruthy();
  const { access_token } = await res.json();
  await anon.dispose();
  return request.newContext({ baseURL: API, extraHTTPHeaders: { Authorization: `Bearer ${access_token}` } });
}

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("E-Mail").fill(EMAIL);
  await page.getByLabel("Passwort").fill(PASSWORD);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page.getByRole("heading", { name: "Übersicht" })).toBeVisible();
}

test.describe.configure({ mode: "serial" });

let referenceCode = "";

test("E2E-01: Webseite – alle Seiten erreichbar, Gespräch erst nach KI-Hinweis", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  for (const [path, heading] of [
    ["/", /Ihr Auto in/],
    ["/leistungen", /Was wir für Ihr Fahrzeug tun/],
    ["/leistungen/inspektion", /Inspektion/],
    ["/kontakt", /So erreichen Sie uns/],
    ["/faq", /.+/],
    ["/termin", /Wie steht es um meinen Termin/],
    ["/impressum", /Impressum/],
    ["/datenschutz", /Datenschutz/],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(heading);
  }

  await page.goto("/");
  await page.getByRole("button", { name: "Mit unserem KI-Telefonassistenten sprechen" }).click();
  const widget = page.getByRole("dialog", { name: /Anruf beim KI-Assistenten/ });
  await expect(widget.getByText("künstlichen Intelligenz")).toBeVisible();
  await expect(widget.getByRole("button", { name: "Anruf starten" })).toHaveCount(0);
  await widget.getByRole("button", { name: "Verstanden – Gespräch vorbereiten" }).click();
  await expect(widget.getByRole("button", { name: "Anruf starten" })).toBeVisible();

  expect(errors).toEqual([]);
});

test("E2E-02: Mitarbeiter schlägt Zeitfenster vor und bestätigt den Termin", async ({ page }) => {
  const api = await apiAsStaff();
  const created = await api.post("/api/appointments", {
    data: { customer_name: CUSTOMER.name, customer_phone: CUSTOMER.phone, service_type: "Inspektion" },
  });
  expect(created.status()).toBe(201);
  referenceCode = (await created.json()).reference_code;
  expect(referenceCode).toMatch(/^NW-\d+$/);
  await api.dispose();

  await login(page);
  await page.getByRole("link", { name: /Terminanfragen/ }).first().click();
  await page.getByRole("row", { name: new RegExp(CUSTOMER.name) }).click();

  const detail = page.getByRole("dialog", { name: /Terminanfrage #/ });
  await expect(detail).toBeVisible();
  await detail.getByRole("heading", { name: "Zeitfenster vorschlagen" }).waitFor();
  // erstes freies Zeitfenster aus dem Kalender übernehmen
  await detail.locator("div.flex-wrap.gap-2 button").first().click();
  await expect(detail.getByText("Vorgeschlagen").first()).toBeVisible();

  await detail.getByRole("button", { name: "Termin bestätigen" }).click();
  const confirm = page.getByRole("dialog").last();
  await confirm.getByRole("button", { name: /^Termin bestätigen/ }).last().click();
  await expect(detail.getByText("Bestätigt").first()).toBeVisible();
});

test("E2E-03: Kunde sieht den Status und wünscht einen anderen Termin", async ({ page }) => {
  await page.goto(`/termin?vorgang=${referenceCode}`);
  await expect(page.getByLabel("Vorgangsnummer")).toHaveValue(referenceCode);
  await page.getByLabel("Telefonnummer").fill(CUSTOMER.phone);
  await page.getByRole("button", { name: "Status prüfen" }).click();
  await expect(page.getByText("Bestätigt").first()).toBeVisible();

  await page.getByRole("button", { name: "Anderen Termin wünschen" }).click();
  await page.getByLabel("Wunschzeitraum").fill("lieber nachmittags");
  await page.getByRole("button", { name: "Wunsch senden" }).click();
  await expect(page.getByRole("button", { name: "Änderungswunsch anpassen" })).toBeVisible();

  // Mitarbeiter sieht den Wunsch im Dashboard
  await login(page);
  await page.goto("/dashboard/termine");
  await expect(page.getByRole("row", { name: new RegExp(CUSTOMER.name) }).getByText("Änderungswunsch")).toBeVisible();
});

test("E2E-04: Kunde sagt den Termin ab – Dashboard zeigt die Absage", async ({ page }) => {
  await page.goto(`/termin?vorgang=${referenceCode}`);
  await page.getByLabel("Telefonnummer").fill(CUSTOMER.phone);
  await page.getByRole("button", { name: "Status prüfen" }).click();
  await page.getByRole("button", { name: "Termin absagen" }).click();
  await page.getByRole("button", { name: "Ja, Termin absagen" }).click();
  await expect(page.getByText("Vom Kunden abgesagt").first()).toBeVisible();

  await login(page);
  await page.goto("/dashboard/termine");
  await expect(page.getByRole("row", { name: new RegExp(CUSTOMER.name) }).getByText("Vom Kunden abgesagt")).toBeVisible();
});
