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

test("E2E-02: Mitarbeiter schlägt Zeitfenster vor, ändert es und bestätigt den Termin", async ({ page }) => {
  const api = await apiAsStaff();
  const created = await api.post("/api/appointments", {
    data: { customer_name: CUSTOMER.name, customer_phone: CUSTOMER.phone, service_type: "Inspektion" },
  });
  expect(created.status()).toBe(201);
  referenceCode = (await created.json()).reference_code;
  expect(referenceCode).toMatch(/^NW-\d+$/);
  await api.dispose();

  await login(page);
  await page
    .getByRole("link", { name: /Terminanfragen/ })
    .first()
    .click();
  await page.getByRole("row", { name: new RegExp(CUSTOMER.name) }).click();

  const detail = page.getByRole("dialog", { name: /Terminanfrage #/ });
  await expect(detail).toBeVisible();
  await detail.getByRole("heading", { name: "Zeitfenster vorschlagen" }).waitFor();
  // erstes freies Zeitfenster aus dem Kalender übernehmen
  await detail.locator("div.flex-wrap.gap-2 button").first().click();
  await expect(detail.getByText("Vorgeschlagen").first()).toBeVisible();

  // Gegenvorschlag: Knopf unten springt zur Terminauswahl, ein anderes Zeitfenster wird reserviert
  const slotLine = detail.locator("p").filter({ hasText: /^Zeitfenster: / });
  const firstSlot = await slotLine.textContent();
  await detail.getByRole("button", { name: "Anderen Termin vorschlagen" }).click();
  await expect(detail.getByRole("heading", { name: "Zeitfenster ändern" })).toBeInViewport();
  await detail.locator("div.flex-wrap.gap-2 button").nth(1).click();
  await expect(detail.getByText(/Zeitfenster reserviert/)).toBeVisible();
  await expect(slotLine).not.toHaveText(firstSlot ?? "");

  await detail.getByRole("button", { name: "Termin bestätigen" }).click();
  const confirm = page.getByRole("dialog").last();
  await confirm
    .getByRole("button", { name: /^Termin bestätigen/ })
    .last()
    .click();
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
  await expect(
    page.getByRole("row", { name: new RegExp(CUSTOMER.name) }).getByText("Vom Kunden abgesagt"),
  ).toBeVisible();
});

test("E2E-05: Statistik zeigt die Auswertung des Zeitraums", async ({ page }) => {
  // Drei dokumentierte Gespräche (wie vom Bot angelegt) für die Diagramme
  const api = await apiAsStaff();
  for (const category of ["terminwunsch", "allgemeine_frage", "allgemeine_frage"]) {
    expect((await api.post("/api/conversations", { data: { category } })).status()).toBe(201);
  }
  await api.dispose();

  await login(page);
  await page.getByRole("link", { name: "Statistik" }).click();
  await expect(page.getByRole("heading", { name: "Statistik", level: 1 })).toBeVisible();
  // Die Terminanfrage aus E2E-02 (vom Kunden abgesagt) taucht in der Auswertung auf
  const funnel = page.locator("section").filter({ has: page.getByRole("heading", { name: "Terminanfragen" }) });
  await expect(funnel.getByText("Vom Kunden abgesagt").first()).toBeVisible();
  await expect(page.getByText("Inspektion").first()).toBeVisible();
  await expect(page.getByRole("img", { name: /Gespräche pro Tag/ })).toBeVisible();
  await expect(page.getByText(/^Spitze \d+$/)).toBeVisible();
  await expect(page.getByText(/^Stoßzeit \d+:00–\d+:00 Uhr$/)).toBeVisible();
  await expect(page.getByRole("meter", { name: "Anteil bestätigter Terminanfragen" })).toBeVisible();
  await page.getByRole("button", { name: "7 Tage" }).click();
  await expect(page.getByRole("button", { name: "7 Tage" })).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(0, 0);
  await page.waitForTimeout(500); // Farbüberblendung der Buttons abwarten
  await page.screenshot({ path: "test-results/statistik.png", fullPage: true });
  // Seitenleiste auf einem typischen Laptop-Bildschirm, mit Maus über einem Menüpunkt
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("link", { name: "Gespräche" }).first().hover();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "test-results/sidebar.png" });
});

test("E2E-06: Admin legt Mitarbeiter und Admin an, beide können sich anmelden", async ({ page }) => {
  const users = [
    { name: "Mia Mitarbeiterin", email: "mia.e2e@nordwerk-demo.test", role: "Mitarbeiter", expectRole: "Mitarbeiter" },
    { name: "Alex Admin", email: "alex.e2e@nordwerk-demo.test", role: "Administrator", expectRole: "Administrator" },
  ];
  const password = "Neu-Passwort-123";

  await login(page);
  await page.goto("/dashboard/einstellungen");
  const card = page.locator("section").filter({ has: page.getByRole("heading", { name: "Benutzer" }) });
  await expect(card).toBeVisible();

  for (const u of users) {
    await card.getByRole("button", { name: "Neuer Benutzer" }).click();
    const dialog = page.getByRole("dialog", { name: "Neuen Benutzer anlegen" });
    await dialog.getByLabel("Vor- und Nachname").fill(u.name);
    await dialog.getByLabel(/E-Mail-Adresse/).fill(u.email);
    await dialog.getByLabel("Rolle").selectOption({ label: u.role });
    await dialog.getByLabel(/^Passwort \(mind/).fill(password);
    await dialog.getByLabel("Passwort wiederholen").fill(password);
    await dialog.getByRole("button", { name: "Benutzer anlegen" }).click();
    await expect(card.getByRole("status")).toContainText(`${u.name} wurde als ${u.expectRole} angelegt`);
    await expect(card.getByRole("row", { name: new RegExp(u.email) })).toBeVisible();
  }

  // Abweichende Wiederholung wird abgefangen, bevor etwas gesendet wird
  await card.getByRole("button", { name: "Neuer Benutzer" }).click();
  const dialog = page.getByRole("dialog", { name: "Neuen Benutzer anlegen" });
  await dialog.getByLabel("Vor- und Nachname").fill("Tippfehler Test");
  await dialog.getByLabel(/E-Mail-Adresse/).fill("tippfehler.e2e@nordwerk-demo.test");
  await dialog.getByLabel(/^Passwort \(mind/).fill(password);
  await dialog.getByLabel("Passwort wiederholen").fill(`${password}x`);
  await dialog.getByRole("button", { name: "Benutzer anlegen" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Die beiden Passwörter stimmen nicht überein.");
  await page.screenshot({ path: "test-results/benutzer-dialog.png" });
  await dialog.getByRole("button", { name: "Abbrechen" }).click();

  // Eigene Admin-Rolle lässt sich nicht entziehen: für sich selbst gibt es keine Rollenauswahl
  await expect(card.getByRole("combobox", { name: /Rolle von Administrator/ })).toHaveCount(0);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: "test-results/benutzer.png", fullPage: true });

  for (const u of users) {
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    await page.goto("/login");
    await page.getByLabel("E-Mail").fill(u.email);
    await page.getByLabel("Passwort").fill(password);
    await page.getByRole("button", { name: "Anmelden" }).click();
    await expect(page.getByRole("heading", { name: "Übersicht" })).toBeVisible();
    await expect(page.getByText(u.expectRole, { exact: true })).toBeVisible();
  }
});

test("E2E-07: Mitarbeiterin ändert ihr eigenes Passwort", async ({ page }) => {
  const email = "mia.e2e@nordwerk-demo.test";
  const oldPw = "Neu-Passwort-123";
  const newPw = "Mias-Eigenes-PW-9";

  async function signIn(password: string) {
    await page.goto("/login");
    await page.getByLabel("E-Mail").fill(email);
    await page.getByLabel("Passwort").fill(password);
    await page.getByRole("button", { name: "Anmelden" }).click();
  }

  await signIn(oldPw);
  await expect(page.getByRole("heading", { name: "Übersicht" })).toBeVisible();
  await page.goto("/dashboard/einstellungen");
  const card = page.locator("section").filter({ has: page.getByRole("heading", { name: "Mein Konto" }) });
  await expect(card).toContainText(email);
  // Mitarbeiter sehen keine Benutzerverwaltung
  await expect(page.getByRole("heading", { name: "Benutzer", exact: true })).toHaveCount(0);

  await card.getByLabel("Aktuelles Passwort").fill("falsches-passwort");
  await card.getByLabel(/^Neues Passwort \(mind/).fill(newPw);
  await card.getByLabel("Neues Passwort wiederholen").fill(newPw);
  await card.getByRole("button", { name: "Passwort ändern" }).click();
  await expect(card.getByRole("alert")).toHaveText("Das aktuelle Passwort ist falsch.");

  await card.getByLabel("Aktuelles Passwort").fill(oldPw);
  await card.getByRole("button", { name: "Passwort ändern" }).click();
  await expect(card.getByRole("status")).toContainText("Ihr Passwort wurde geändert");
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/mein-konto.png" });

  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await signIn(oldPw);
  await expect(page.getByText("E-Mail oder Passwort ist falsch.")).toBeVisible();
  await signIn(newPw);
  await expect(page.getByRole("heading", { name: "Übersicht" })).toBeVisible();
});

test("E2E-08: CSV-Export lädt eine Excel-taugliche Datei herunter", async ({ page }) => {
  await login(page);
  await page.goto("/dashboard/termine");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "CSV-Export" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^terminanfragen-\d{4}-\d{2}-\d{2}\.csv$/);
  const text = await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString("utf-8"));
  expect(text.startsWith("﻿Vorgangsnummer;Eingang;Status")).toBe(true);
  expect(text).toContain("Vom Kunden abgesagt");
});

test("E2E-09: Dashboard auf dem Handy – Menü, Seiten und Tab-Zähler", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Eine offene Anfrage, damit der Zähler im Tab-Titel erscheint
  const api = await apiAsStaff();
  expect(
    (
      await api.post("/api/callbacks", { data: { name: "Handy Test", phone: "0461 555", reason: "Rückfrage" } })
    ).status(),
  ).toBe(201);
  await api.dispose();

  const noSideScroll = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  await login(page);
  await expect(page).toHaveTitle(/^\(\d+\) /);
  await noSideScroll();
  await page.screenshot({ path: "test-results/mobil-uebersicht.png", fullPage: true });
  await page.getByRole("button", { name: "Menü öffnen" }).click();
  await expect(page.getByRole("link", { name: "Einstellungen" })).toBeVisible();
  await page.screenshot({ path: "test-results/mobil-menue.png" });
  await page.getByRole("link", { name: "Rückrufwünsche" }).click();
  await expect(page.getByRole("heading", { name: "Rückrufwünsche", level: 1 })).toBeVisible();
  await noSideScroll();
  await page.waitForTimeout(700); // Einblend-Animation des Titels abwarten
  await page.screenshot({ path: "test-results/mobil-rueckrufe.png", fullPage: true });
  await page.goto("/dashboard/statistik");
  await expect(page.getByRole("heading", { name: "Statistik", level: 1 })).toBeVisible();
  await page.screenshot({ path: "test-results/mobil-statistik.png", fullPage: true });
  await noSideScroll();
  await page.goto("/dashboard/einstellungen");
  await expect(page.getByRole("heading", { name: "Mein Konto" })).toBeVisible();
  await noSideScroll();
});

test("E2E-10: Suche findet den Kunden, Kundenhistorie öffnet den Vorgang", async ({ page }) => {
  // Zweiter Kontakt desselben Kunden (gleiche Nummer, andere Schreibweise)
  const api = await apiAsStaff();
  expect(
    (
      await api.post("/api/callbacks", {
        data: { name: CUSTOMER.name, phone: "+49 461 555 0123", reason: "Frage zur Rechnung" },
      })
    ).status(),
  ).toBe(201);
  await api.dispose();

  await login(page);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("Erika");
  const results = page.getByRole("listbox", { name: "Suchergebnisse" });
  await expect(results.getByRole("option", { name: /Erika E2E.*Kontakte/ })).toBeVisible();
  await page.screenshot({ path: "test-results/suche.png" });
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/dashboard\/kunde\?phone=/);
  await expect(page.getByRole("heading", { name: CUSTOMER.name, level: 1 })).toBeVisible();
  await expect(page.getByText("Frage zur Rechnung")).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({ path: "test-results/kundenhistorie.png", fullPage: true });

  // Eintrag aus der Zeitleiste öffnet die Terminanfrage direkt
  const timeline = page.locator("section").filter({ has: page.getByRole("heading", { name: "Verlauf" }) });
  await timeline
    .getByRole("link", { name: /Terminanfrage/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/dashboard\/termine\?open=\d+/);
  await expect(page.getByRole("dialog")).toContainText(CUSTOMER.name);
});

test("E2E-11: Live-Hinweis bei neuem Rückrufwunsch, Verlauf zeigt wer was wann", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("link", { name: /Rückrufwünsche/ }).first()).toBeVisible();
  await page.waitForTimeout(1500); // erste Abfrage = Ausgangsstand, löst keinen Hinweis aus

  const api = await apiAsStaff();
  const res = await api.post("/api/callbacks", {
    data: { name: "Live Hinweis", phone: "0461 5550999", reason: "Bremsen quietschen" },
  });
  expect(res.status()).toBe(201);
  const cbId = (await res.json()).id;
  await api.dispose();

  // Seitenwechsel löst die nächste Abfrage aus (sonst alle 30 s)
  await page
    .getByRole("link", { name: /Gespräche/ })
    .first()
    .click();
  const toast = page.getByRole("status").filter({ hasText: "Neuer Rückrufwunsch" });
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Live Hinweis");
  await page.screenshot({ path: "test-results/live-hinweis.png" });

  await toast.getByRole("link", { name: /Öffnen/ }).click();
  await expect(page).toHaveURL(new RegExp("/dashboard/rueckrufe\\?open=" + cbId + "$"));
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Verlauf" })).toBeVisible();
  await expect(dialog).toContainText("Rückrufwunsch im Dashboard erfasst");
  await page.waitForTimeout(700);
  await page.screenshot({ path: "test-results/verlauf.png" });

  // Glocke: Einstellungen öffnen sich
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Hinweise bei neuen Anfragen einstellen" }).click();
  await expect(page.getByLabel("Ton abspielen")).toBeVisible();
});

test("E2E-12: Tagesplan zeigt Termine des Tages und offene Rückrufe", async ({ page }) => {
  const day = new Date();
  day.setDate(day.getDate() + 3);
  while (day.getDay() === 0 || day.getDay() === 6) day.setDate(day.getDate() + 1);
  const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;

  const api = await apiAsStaff();
  const res = await api.post("/api/appointments", {
    data: {
      customer_name: "Plan Kunde",
      customer_phone: "0461 5550777",
      service_type: "Reifenwechsel",
      // 12:00 belegt das Seed-Skript nie (Sperrzeiten jeweils zur halben Stunde, siehe backend/app/seed.py)
      requested_start: `${iso}T12:00:00`,
    },
  });
  expect(res.status(), await res.text()).toBe(201);
  await api.dispose();

  await login(page);
  await page
    .getByRole("link", { name: /Tagesplan/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Tagesplan", level: 1 })).toBeVisible();
  await page.getByLabel("Datum").fill(iso);
  const plan = page.locator("article");
  await expect(plan.getByRole("row", { name: /12:00.*Plan Kunde.*Reifenwechsel/ })).toBeVisible();
  await expect(plan).toContainText("Offene Rückrufe");
  await expect(plan).toContainText("Live Hinweis");
  await page.screenshot({ path: "test-results/tagesplan.png", fullPage: true });

  // Druckansicht: Seitenleiste und Kopfzeile verschwinden
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header").first()).toBeHidden();
  await expect(page.getByRole("button", { name: "Drucken" })).toBeHidden();
  await page.screenshot({ path: "test-results/tagesplan-druck.png", fullPage: true });
});

test("E2E-13: Admin wählt die Leistungen, die die KI direkt verbindlich buchen darf", async ({ page }) => {
  await login(page);
  await page.goto("/dashboard/einstellungen");
  await expect(page.getByRole("heading", { name: "Direktbuchung durch die KI" })).toBeVisible();
  const tyres = page.getByRole("checkbox", { name: "Reifenwechsel" });
  const inspection = page.getByRole("checkbox", { name: "Inspektion" });
  await expect(tyres).toBeChecked(); // Standard: Reifen- und Ölwechsel
  await expect(inspection).not.toBeChecked();

  await inspection.check();
  await tyres.uncheck();
  await page.getByRole("button", { name: "Einstellungen speichern" }).click();
  await expect(page.getByText("Gespeichert.", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Inspektion" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Reifenwechsel" })).not.toBeChecked();
  await page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Direktbuchung durch die KI" }) })
    .screenshot({ path: "test-results/direktbuchung.png" });
});

test("E2E-14: Rückrufe nach Tag filtern, erledigte nach Rückfrage löschen", async ({ page }) => {
  const api = await apiAsStaff();
  const ids: number[] = [];
  for (const name of ["Aufräum Eins", "Aufräum Zwei"]) {
    const res = await api.post("/api/callbacks", { data: { name, phone: "0461 5550999", reason: "Aufräumtest" } });
    expect(res.status(), await res.text()).toBe(201);
    ids.push((await res.json()).id);
  }
  await api.patch(`/api/callbacks/${ids[0]}`, { data: { status: "erledigt" } });
  await api.dispose();

  await login(page);
  await page.goto("/dashboard/rueckrufe");
  const filter = page.getByRole("group", { name: "Nach Tag filtern" });
  await filter.getByRole("button", { name: "Heute" }).click();
  await expect(page.getByText("Aufräum Eins")).toBeVisible();
  await expect(page.getByText("Aufräum Zwei")).toBeVisible();

  // Gestern ist nichts eingegangen
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const iso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
  await page.getByLabel("Eingegangen am").fill(iso);
  await expect(page.getByText("An diesem Tag sind keine Rückrufwünsche eingegangen.")).toBeVisible();
  await filter.getByRole("button", { name: "Heute" }).click();

  // Abbrechen löscht nichts
  page.once("dialog", (d) => void d.dismiss());
  await page.getByRole("button", { name: /Erledigte löschen \(\d+\)/ }).click();
  await expect(page.getByText("Aufräum Eins")).toBeVisible();

  // Bestätigen löscht nur Erledigte
  page.once("dialog", (d) => {
    expect(d.message()).toContain("Wirklich löschen?");
    void d.accept();
  });
  await page.getByRole("button", { name: /Erledigte löschen \(\d+\)/ }).click();
  await expect(page.getByText("Aufräum Eins")).toBeHidden();
  await expect(page.getByText("Aufräum Zwei")).toBeVisible();
  await expect(page.getByRole("button", { name: "Erledigte löschen (0)" })).toBeDisabled();

  // Einzeln löschen, sobald abgearbeitet
  await page.getByLabel(`Status von Rückruf ${ids[1]}`).selectOption("erledigt");
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Rückrufwunsch Aufräum Zwei löschen" }).click();
  await expect(page.getByText("Aufräum Zwei")).toBeHidden();
  await page.screenshot({ path: "test-results/rueckrufe-aufraeumen.png", fullPage: true });
});

test("E2E-15: Termine im Tagesplan und im Kalender als erledigt abhaken", async ({ page }) => {
  const day = new Date();
  day.setDate(day.getDate() + 4);
  while (day.getDay() === 0 || day.getDay() === 6) day.setDate(day.getDate() + 1);
  const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;

  const api = await apiAsStaff();
  // 8:00 und 11:00 belegt das Seed-Skript nie (Sperrzeiten zur halben Stunde, siehe backend/app/seed.py)
  for (const [name, hour] of [
    ["Abhak Plan", "08"],
    ["Abhak Kalender", "11"],
  ]) {
    const res = await api.post("/api/appointments", {
      data: {
        customer_name: name,
        customer_phone: "0461 5550888",
        service_type: "Ölwechsel",
        requested_start: `${iso}T${hour}:00:00`,
      },
    });
    expect(res.status(), await res.text()).toBe(201);
    const { id } = await res.json();
    expect((await api.post(`/api/appointments/${id}/status`, { data: { status: "bestaetigt" } })).ok()).toBeTruthy();
  }
  await api.dispose();

  await login(page);
  await page.goto("/dashboard/tagesplan");
  await page.getByLabel("Datum").fill(iso);
  const row = page.getByRole("row", { name: /Abhak Plan/ });
  await expect(row).toContainText("Bestätigt");
  page.once("dialog", (d) => void d.accept());
  await row.getByRole("button", { name: "Termin Abhak Plan als erledigt markieren" }).click();
  await expect(row).toContainText("Erledigt");
  await expect(row.getByRole("img", { name: "erledigt" })).toBeVisible();

  await page.goto("/dashboard/kalender");
  const done = page.locator("li").filter({ hasText: "Ölwechsel – Abhak Plan" });
  await expect(done).toContainText("✓ erledigt");
  const open = page.locator("li").filter({ hasText: "Ölwechsel – Abhak Kalender" });
  await expect(open).toContainText("bestätigt");
  page.once("dialog", (d) => void d.accept());
  await open.getByRole("button", { name: /als erledigt markieren/ }).click();
  await expect(open).toContainText("✓ erledigt");
  await expect(open.getByRole("button", { name: /als erledigt markieren/ })).toHaveCount(0);
  await page.screenshot({ path: "test-results/kalender-erledigt.png", fullPage: true });
});

test("E2E-16: Terminanfragen per Haken auswählen und nur die ausgewählten löschen", async ({ page }) => {
  const api = await apiAsStaff();
  const ids: Record<string, number> = {};
  for (const name of ["Haken Eins", "Haken Zwei", "Haken Offen"]) {
    const res = await api.post("/api/appointments", {
      data: {
        customer_name: name,
        customer_phone: "0461 5550666",
        service_type: "Ölwechsel",
        preferred_period: "egal",
      },
    });
    expect(res.status(), await res.text()).toBe(201);
    ids[name] = (await res.json()).id;
  }
  for (const name of ["Haken Eins", "Haken Zwei"]) {
    const res = await api.post(`/api/appointments/${ids[name]}/status`, { data: { status: "abgelehnt" } });
    expect(res.ok(), await res.text()).toBeTruthy();
  }
  await api.dispose();

  await login(page);
  await page.goto("/dashboard/termine");
  await expect(page.getByText("Haken Offen")).toBeVisible();

  // Offene Anfragen lassen sich nicht auswählen; ohne Auswahl ist der Knopf gesperrt
  await expect(page.getByLabel("Terminanfrage Haken Offen auswählen")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Ausgewählte löschen (0)" })).toBeDisabled();

  // Haken setzen öffnet nicht die Detailansicht
  await page.getByLabel("Terminanfrage Haken Eins auswählen").check();
  await expect(page.getByRole("dialog")).toBeHidden();

  page.once("dialog", (d) => {
    expect(d.message()).toContain("1 ausgewählte Terminanfrage");
    void d.accept();
  });
  await page.getByRole("button", { name: "Ausgewählte löschen (1)" }).click();
  await expect(page.getByText("Haken Eins")).toBeHidden();
  await expect(page.getByText("Haken Zwei")).toBeVisible();
  await expect(page.getByText("Haken Offen")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ausgewählte löschen (0)" })).toBeDisabled();
  await page.screenshot({ path: "test-results/termine-auswahl.png", fullPage: true });
});
