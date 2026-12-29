// Shared parts of the browser tests: a static server for the rendered site, the installed Chrome, and one way to open a tool page.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm", ".xml": "application/xml" };

/** The 19 tool pages: [id, address under tools/]. Left out: figure-editor and figure-editor-beta (they redirect to the Workbench) and specimen (a style sheet, not a tool). */
export const PAGES = [
  "workbench", "schematic-editor", "timing-diagram", "simulator", "block-diagram", "fsm-editor", "interface-definition", "requirements",
  "doc-generator", "slides", "md-to-latex", "logic/truth-table", "logic/kmap", "logic/solver", "logic/analyze", "logic/number-systems",
  "logic/function-lab", "logic/adder-delay", "logic/setup-hold",
].map((p) => [p.replace("logic/", ""), `tools/${p}/`]);

export function serve(site) {
  const root = path.resolve(site);
  if (!fs.existsSync(path.join(root, "tools/workbench/index.html"))) throw new Error(`no rendered site at ${root}: run quarto render first`);
  const server = http.createServer((req, res) => {
    let f = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] ?? "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ base: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } })));
}

/** The Chrome already on this machine; Playwright downloads nothing. */
export const chrome = () => chromium.launch({ channel: "chrome", headless: true });

/** Open a page in its own fresh context (empty storage). `page.errors` collects uncaught errors. */
export async function open(browser, url, { scheme = "light", width = 1280, height = 800, settle = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, reducedMotion: "reduce", acceptDownloads: true });
  await context.addInitScript((s) => { try { if (!localStorage.getItem("quarto-color-scheme")) localStorage.setItem("quarto-color-scheme", s === "dark" ? "alternate" : "default"); } catch { /* storage may be blocked */ } }, scheme);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message.slice(0, 160)));
  page.on("dialog", (d) => d.accept().catch(() => {}));
  await page.goto(url, { waitUntil: "load" });
  if (settle) await ready(page);
  return page;
}

/** Wait for the tool, then leave the start chooser (its example) and the tour, as a visitor would. */
export async function ready(page, { tour = false } = {}) {
  await page.waitForSelector(".fe-toolbar, .fe, main button, main input", { state: "attached", timeout: 20000 });
  const address = new URL(page.url());
  if (/\/(workbench|schematic-editor)\//.test(address.pathname)) {
    await page.waitForFunction(() => !document.querySelector(".fe-skeleton") && !!document.querySelector("svg.fe-canvas"), null, { timeout: 20000 });
    // The chooser opens a moment after the editor, on a first visit only.
    if (!address.search) await page.waitForFunction(() => document.querySelector(".fe-start")?.open === true, null, { timeout: 5000 }).catch(() => {});
  }
  await page.waitForTimeout(1200);
  if (await page.evaluate(() => !!document.querySelector(".fe-start")?.open)) {
    await page.click(".fe-start [data-start=example]");
    await page.waitForFunction(() => document.querySelector(".fe-start")?.open !== true);
    await page.waitForTimeout(700);
  }
  if (tour) return;
  await page.evaluate(() => document.querySelector(".fe-tour:not([hidden]) [data-tour=skip]")?.click());
  await page.waitForTimeout(500);
}

export const tab = async (page, key) => {
  if (!(await page.locator(`.fe-tabs [data-tab="${key}"]`).isVisible())) for (const wb of ["circuits", "systems"]) {
    await page.click(`[data-wb="${wb}"]`); await page.waitForTimeout(500);
    if (await page.locator(`.fe-tabs [data-tab="${key}"]`).isVisible()) break;
  }
  await page.click(`.fe-tabs [data-tab="${key}"]`);
  await page.waitForTimeout(1200);
};
