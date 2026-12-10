// Druckt die von build_reports.py erzeugten HTML-Berichte als PDF (Microsoft Edge über Playwright).
// Aufruf im Repository-Ordner: node scripts/pdf/render_pdf.mjs
// Die Diagramme rendert Mermaid im Browser; dafür wird die Bibliothek einmal von jsDelivr geladen.
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(resolve(root, "frontend", "package.json"));
const { chromium } = require("playwright");

const manifest = JSON.parse(readFileSync(resolve(root, "build", "abgabe", "manifest.json"), "utf-8"));
const outDir = resolve(root, "abgabe");
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "msedge" });
let failed = false;
try {
  for (const { html, pdf } of manifest) {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(html).href, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__MERMAID_DONE__ === true, null, { timeout: 60_000 });
    const error = await page.evaluate(() => window.__MERMAID_ERROR__);
    if (error) {
      console.error(`${pdf}: Diagrammfehler – ${error}`);
      failed = true;
    }
    await page.pdf({
      path: resolve(outDir, pdf),
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate:
        '<div style="width:100%;font-size:8pt;color:#5b5f66;padding:0 20mm 0 22mm;display:flex;justify-content:space-between">' +
        '<span class="title"></span><span>Seite <span class="pageNumber"></span> von <span class="totalPages"></span></span></div>',
    });
    console.log(`abgabe/${pdf}`);
    await page.close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
