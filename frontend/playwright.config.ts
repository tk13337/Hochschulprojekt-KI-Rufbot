/**
 * End-to-End-Tests (Playwright): `npm run e2e`
 *
 * Startet ein eigenes Backend (frische Testdatenbank, keine echten E-Mails) und einen
 * Produktions-Build des Frontends auf eigenen Ports – lokale Daten bleiben unberührt.
 * Browser: installiertes Microsoft Edge (kein zusätzlicher Download nötig).
 */
import { randomBytes } from "node:crypto";

import { defineConfig } from "@playwright/test";

const BACKEND_PORT = "8100";
const FRONTEND_PORT = "3100";
const FRONTEND_URL = `http://localhost:${FRONTEND_PORT}`;

// Zugangsdaten nur für diesen Testlauf – zufällig erzeugt, nirgends gespeichert.
// (Workers erben die Umgebung des Hauptprozesses, daher nur einmal erzeugen.)
process.env.E2E_ADMIN_EMAIL ??= "e2e-admin@nordwerk-demo.test";
process.env.E2E_ADMIN_PASSWORD ??= `E2e-${randomBytes(12).toString("hex")}`;
process.env.E2E_API_URL ??= `http://localhost:${BACKEND_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: FRONTEND_URL,
    channel: "msedge",
    locale: "de-DE",
    timezoneId: "Europe/Berlin",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node e2e/start-backend.mjs",
      url: `http://localhost:${BACKEND_PORT}/api/health`,
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        E2E_BACKEND_PORT: BACKEND_PORT,
        ADMIN_EMAIL: process.env.E2E_ADMIN_EMAIL,
        ADMIN_PASSWORD: process.env.E2E_ADMIN_PASSWORD,
        CORS_ORIGINS: FRONTEND_URL,
        PUBLIC_SITE_URL: FRONTEND_URL,
      },
    },
    {
      command: `npx next build && npx next start -p ${FRONTEND_PORT}`,
      url: FRONTEND_URL,
      timeout: 300_000,
      reuseExistingServer: false,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_PUBLIC_API_URL: `http://localhost:${BACKEND_PORT}`,
      },
    },
  ],
});
