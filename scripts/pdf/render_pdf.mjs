// Druckt die von build_reports.py erzeugten HTML-Berichte als PDF (Microsoft Edge über Playwright).
// Aufruf im Repository-Ordner: node scripts/pdf/render_pdf.mjs
// Die Diagramme rendert Mermaid im Browser; dafür wird die Bibliothek einmal von jsDelivr geladen.
import { createRequire } from "node:module";
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(resolve(root, "frontend", "package.json"));
const { chromium } = require("playwright");

const manifest = JSON.parse(readFileSync(resolve(root, "build", "abgabe", "manifest.json"), "utf-8"));
const outDir = resolve(root, "abgabe");
mkdirSync(outDir, { recursive: true });

const pdfOptions = {
  format: "A4",
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate:
    '<div style="width:100%;font-size:8pt;color:#5b5f66;padding:0 20mm 0 22mm;display:flex;justify-content:space-between">' +
    '<span class="title"></span><span>Seite <span class="pageNumber"></span> von <span class="totalPages"></span></span></div>',
};

const norm = (s) => s.replace(/\u00ad/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Seitenzahlen für das Inhaltsverzeichnis: erster Druck, Text je Seite mit pdftotext lesen, Überschriften
 * der Reihe nach ab dem Beginn des Hauptteils suchen. Ohne pdftotext bleibt das Verzeichnis ohne Seitenzahlen.
 */
async function fillPageNumbers(page) {
  const tmp = resolve(tmpdir(), `toc-${process.pid}.pdf`);
  writeFileSync(tmp, await page.pdf(pdfOptions));
  let text;
  try {
    text = execFileSync("pdftotext", ["-enc", "UTF-8", tmp, "-"], { encoding: "utf-8", maxBuffer: 64 << 20 });
  } catch {
    console.warn("pdftotext nicht gefunden – Inhaltsverzeichnis ohne Seitenzahlen");
    return;
  } finally {
    rmSync(tmp, { force: true });
  }
  const pages = text.split("\f").map(norm);
  const entries = await page.evaluate(() =>
    [...document.querySelectorAll("ol.toc li")].map((li) => ({
      target: li.querySelector(".pg").dataset.target,
      num: li.querySelector(".num").textContent,
      title: li.querySelector(".t").textContent,
    })),
  );
  let cursor = pages.findIndex((p) => p.includes("mainstart"));
  const found = {};
  for (const { target, num, title } of entries) {
    const probe = norm(`${num} ${title}`).slice(0, 40);
    // Code in Überschriften (z. B. Pfade in Klammern) liest pdftotext teils anders -> zusätzlich nur bis zur Klammer suchen
    const short = norm(`${num} ${title.split("(")[0]}`).slice(0, 40);
    for (let i = Math.max(cursor, 0); i < pages.length; i++) {
      if (pages[i].includes(probe) || pages[i].includes(short)) {
        found[target] = i + 1;
        cursor = i;
        break;
      }
    }
  }
  const missing = entries.filter((e) => !found[e.target]).map((e) => `${e.num} ${e.title}`);
  if (missing.length) console.warn(`Ohne Seitenzahl: ${missing.join("; ")}`);
  await page.evaluate((found) => {
    for (const el of document.querySelectorAll("ol.toc .pg")) el.textContent = found[el.dataset.target] ?? "";
    document.querySelector(".main-start")?.remove();
  }, found);
}

const browser = await chromium.launch({ channel: "msedge" });
let failed = false;
try {
  for (const { html, pdf, page_numbers } of manifest) {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(html).href, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__MERMAID_DONE__ === true, null, { timeout: 60_000 });
    const error = await page.evaluate(() => window.__MERMAID_ERROR__);
    if (error) {
      console.error(`${pdf}: Diagrammfehler – ${error}`);
      failed = true;
    }
    if (page_numbers) await fillPageNumbers(page);
    await page.pdf({ ...pdfOptions, path: resolve(outDir, pdf) });
    console.log(`abgabe/${pdf}`);
    await page.close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
