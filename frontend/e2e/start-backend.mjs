/**
 * Startet ein isoliertes Backend für die End-to-End-Tests:
 * frische SQLite-Datenbank, Migrationen, Seed, keine echten E-Mails, keine Sprach-KI.
 * Zugangsdaten und Ports kommen aus der Umgebung (playwright.config.ts).
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const backendDir = path.resolve(import.meta.dirname, "../../backend");
const dataDir = path.resolve(import.meta.dirname, ".data");
const python = [".venv/Scripts/python.exe", ".venv/bin/python"]
  .map((p) => path.join(backendDir, p))
  .find((p) => existsSync(p));
if (!python) throw new Error("Python-Umgebung des Backends nicht gefunden (backend/.venv).");

rmSync(dataDir, { recursive: true, force: true });
mkdirSync(dataDir, { recursive: true });

const env = {
  ...process.env,
  DATABASE_URL: `sqlite:///${path.join(dataDir, "e2e.db").replaceAll("\\", "/")}`,
  ENVIRONMENT: "development",
  LOGIN_RATE_LIMIT: "1000", // viele Anmeldungen von localhost in den E2E-Tests
  BREVO_API_KEY: "", // Demo-Modus: Benachrichtigungen werden nur simuliert
  ELEVENLABS_API_KEY: "",
  ELEVENLABS_AGENT_ID: "",
  OPENAI_API_KEY: "",
};

for (const args of [
  ["-m", "alembic", "upgrade", "head"],
  ["-m", "app.seed"],
]) {
  const res = spawnSync(python, args, { cwd: backendDir, env, stdio: "inherit" });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

const port = process.env.E2E_BACKEND_PORT;
const server = spawn(python, ["-m", "uvicorn", "app.main:app", "--port", port], {
  cwd: backendDir,
  env,
  stdio: "inherit",
});
const stop = () => server.kill();
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
server.on("exit", (code) => process.exit(code ?? 0));
