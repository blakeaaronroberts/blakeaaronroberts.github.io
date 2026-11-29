// Browser checks for the shared tool shell and the maths (HF3, HF2), in headless Chrome against the rendered site.
//
//   quarto render
//   node tools/shared/test/browser/shell-check.mjs --site _site --out <folder for screenshots> [--only truth-table,kmap] [--widths 1280,1920]
//
// Needs `playwright` (Node). It is a developer check, not part of CI: CI's suites run under Quarto's Deno. MathJax is the pinned
// bundle from jsDelivr; pass --offline-mathjax <node_modules folder holding @mathjax/mathjax-stix2-font and mathjax, both 4.1.3> to serve it from disk instead.
// Each address is served only from its own package, so a file asked of the wrong package is a 404 here as it is on jsDelivr
// (the speech worker is in mathjax, not in the font package). A page that stays "busy", a MathJax file that fails to load
// and a speech-worker error are all failures.
// Exits non-zero if any check fails. One screenshot per page, scheme and width goes to --out.

import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const { chromium } = createRequire(path.resolve(arg("--playwright-from", "."), "x.js"))("playwright");   // resolved from this folder, or --playwright-from <folder that has node_modules/playwright>
const site = path.resolve(arg("--site", "_site")), out = path.resolve(arg("--out", "shell-shots")), mjDir = arg("--offline-mathjax", null);
const only = arg("--only", "").split(",").filter(Boolean), widths = arg("--widths", "1280,1920").split(",").map(Number);
fs.mkdirSync(out, { recursive: true });

// id, address (with a query that gives the page something to draw), the controls a person would use to redraw it
const PAGES = [
  ["figure-editor", "tools/figure-editor/"], ["schematic-editor", "tools/schematic-editor/"], ["timing-diagram", "tools/timing-diagram/"],
  ["truth-table", "tools/logic/truth-table/?expr=F%20%3D%20A%20%5E%20B%20%5E%20C"], ["kmap", "tools/logic/kmap/?expr=F%20%3D%20AB%20%2B%20CD"],
  ["solver", "tools/logic/solver/?expr=A%20%2B%20A'B&goal=sop"], ["analyze", "tools/logic/analyze/?sample=1"],
  ["number-systems", "tools/logic/number-systems/?n=-3&base=10&w=4&sys=twos"],
].filter(([id]) => !only.length || only.includes(id));
const LOGIC = new Set(["truth-table", "kmap", "solver", "analyze", "number-systems"]);

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const srv = http.createServer((req, res) => {
  let f = path.join(site, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { res.writeHead(404); res.end("not found"); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch();

async function context(scheme, width, { blockMathJax = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  await ctx.addInitScript((s) => { try { localStorage.setItem("quarto-color-scheme", s); localStorage.setItem("scheme", s); } catch { /* storage may be blocked */ } }, scheme);
  if (blockMathJax) await ctx.route("https://cdn.jsdelivr.net/**", (r) => r.abort("failed"));
  else if (mjDir) await ctx.route("https://cdn.jsdelivr.net/**", (r) => {
    const m = new URL(r.request().url()).pathname.match(/^\/npm\/(@mathjax\/mathjax-stix2-font|mathjax)@4\.1\.3\/(.*)$/), f = m && path.join(path.resolve(mjDir), m[1], m[2]);
    const headers = { "access-control-allow-origin": "*" };
    return f && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), headers: { ...headers, "content-type": TYPES[path.extname(f)] ?? "application/octet-stream" } }) : r.fulfill({ status: 404, headers, body: "not found" });
  });
  // Every MathJax request that fails, the speech worker's included (empty when the CDN is blocked on purpose).
  ctx.mathjaxFailed = [];
  if (!blockMathJax) {
    ctx.on("response", (r) => { if (/mathjax/i.test(r.url()) && r.status() >= 400) ctx.mathjaxFailed.push(`${r.status()} ${r.url()}`); });
    ctx.on("requestfailed", (r) => { if (/mathjax/i.test(r.url())) ctx.mathjaxFailed.push(`failed ${r.url()}`); });
    ctx.on("console", (m) => { if (m.type() === "error" && /speech-worker|importScripts/.test(m.text())) ctx.mathjaxFailed.push(m.text().slice(0, 160)); });
  }
  return ctx;
}

let failed = 0;
const say = (ok, msg) => { console.log(`${ok ? "PASS" : "FAIL"}  ${msg}`); if (!ok) failed++; };

// ---- in-page helpers (strings, so they run in the page) ----
const TEX_LEFT = `(() => {
  const bad = /\\\\\\(|\\\\\\)|\\\\\\[|\\\\\\]|\\\\(overline|Sigma|Pi|cdot|text|mathrm|left|right|sum|prod|bar)\\b/;
  const skip = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "OPTION", "NOSCRIPT"]);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), found = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const p = n.parentElement; if (!p || skip.has(p.tagName) || p.closest("mjx-container, mjx-assistive-mml, .ts-sr, [hidden]")) continue;
    if (bad.test(n.nodeValue)) found.push(n.nodeValue.trim().slice(0, 60));
  }
  return found;
})()`;
const SCROLLERS = `(() => {
  const root = document.querySelector(".ts-main"); if (!root) return [];
  const bad = [];
  for (const e of root.querySelectorAll("*")) {
    if (["TEXTAREA", "SELECT", "INPUT", "OPTION"].includes(e.tagName) || e.closest("svg, mjx-container")) continue;
    const s = getComputedStyle(e);
    if (/(auto|scroll)/.test(s.overflowX + s.overflowY) && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) bad.push(e.className || e.tagName);
    if (s.maxHeight !== "none" && /(auto|scroll|hidden)/.test(s.overflowY)) bad.push("max-height " + (e.className || e.tagName));
  }
  return bad;
})()`;
const CONTROLS = `(() => [...document.querySelectorAll(".fe-toolbar :is(button, select, input, a[href], summary)")].filter((e) => {
  if (e.disabled || e.type === "hidden" || e.closest("[hidden], [popover]:not(:popover-open)") || e.type === "file") return false;
  const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden";
}))()`;

async function focusReach(page) {
  await page.evaluate(() => { window.__focused = new Set(); document.addEventListener("focusin", (e) => window.__focused.add(e.target)); });
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  const n = await page.evaluate(`${CONTROLS}.length`);
  for (let i = 0; i < 160; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(`(() => { const c = ${CONTROLS}; return c.every((e) => window.__focused.has(e)); })()`)) return { reached: true, n, presses: i + 1 };
  }
  const missing = await page.evaluate(`(() => ${CONTROLS}.filter((e) => !window.__focused.has(e)).map((e) => e.getAttribute("aria-label") || e.textContent.trim().slice(0, 30) || e.className))()`);
  return { reached: false, n, missing };
}

for (const [id, url] of PAGES) {
  for (const scheme of ["light", "dark"]) for (const width of widths) {
    const label = `${id} ${scheme} ${width}px`;
    const ctx = await context(scheme, width), page = await ctx.newPage(); const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
    await page.goto(base + url, { waitUntil: "load" });
    if (LOGIC.has(id)) {
      await page.waitForFunction(() => document.querySelector(".ts-main")?.dataset.math === "idle", null, { timeout: 20000 }).catch(() => {});
      const math = await page.evaluate(() => document.querySelector(".ts-main")?.dataset.math);
      say(math === "idle", `${label}: typesetting finished (data-math="${math}")`);
    }
    else { await page.waitForTimeout(2500); await page.keyboard.press("Escape"); await page.waitForTimeout(400); }
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, `${id}-${scheme}-${width}.png`) });
    const g = await page.evaluate(() => { const h = document.querySelector("#quarto-header"), t = document.querySelector(".fe-toolbar"); return { header: h?.getBoundingClientRect().bottom, top: t?.getBoundingClientRect().top, height: t?.getBoundingClientRect().height, hscroll: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    say(g.header != null && g.top != null && g.top >= g.header - 1, `${label}: the toolbar sits under the site navbar`);
    say(g.hscroll <= 1, `${label}: the page has no sideways scroll`);
    say(errors.length === 0, `${label}: no page errors${errors.length ? ": " + errors[0] : ""}`);
    say(ctx.mathjaxFailed.length === 0, `${label}: every MathJax file loaded${ctx.mathjaxFailed.length ? " (" + ctx.mathjaxFailed[0] + ")" : ""}`);
    if (LOGIC.has(id)) {
      if (width >= 1280) say(g.height <= 52, `${label}: the toolbar is one row (${Math.round(g.height)}px)`);
      say((await page.evaluate(SCROLLERS)).length === 0, `${label}: no output scrolls inside a box`);
      const tex = await page.evaluate(TEX_LEFT), mj = await page.evaluate(() => document.querySelectorAll("mjx-container").length);
      say(tex.length === 0, `${label}: no TeX source text after typesetting${tex.length ? " (" + tex[0] + ")" : ""}`);
      say(mj > 0 || id === "analyze" || id === "truth-table" && false, `${label}: equations were typeset (${mj} MathJax containers)`);
    }
    if (width === widths[0] && scheme === "light") {
      const r = await focusReach(page);
      say(r.reached, `${id}: keyboard focus reaches all ${r.n} toolbar controls${r.reached ? ` (${r.presses} Tab presses)` : "; missed " + JSON.stringify(r.missing)}`);
    }
    await ctx.close();
  }
}

// ---- redraw paths: the maths stays typeset however the tool was redrawn ----
async function logicPage(id, scheme = "light") { const ctx = await context(scheme, 1280), page = await ctx.newPage(); await page.goto(base + PAGES.find((p) => p[0] === id)[1], { waitUntil: "load" }); await page.waitForFunction(() => document.querySelector(".ts-main")?.dataset.math === "idle", null, { timeout: 20000 }); return { ctx, page }; }
const idle = (page) => page.waitForFunction(() => document.querySelector(".ts-main")?.dataset.math === "idle");
const noTex = async (page, what) => { await idle(page); await page.waitForTimeout(150); await idle(page); const t = await page.evaluate(TEX_LEFT); say(t.length === 0, `${what}: no TeX source text${t.length ? " (" + t[0] + ")" : ""}`); };
if (!only.length || only.includes("truth-table")) {
  const { ctx, page } = await logicPage("truth-table");
  say(await page.evaluate(() => document.querySelectorAll(".tt-lists mjx-container").length) >= 2, "truth-table: the minterm and maxterm lists are typeset");
  await page.getByRole("tab", { name: "Enter rows" }).click(); await noTex(page, "truth-table after Enter rows");
  await page.locator(".tt-cell").first().click(); await noTex(page, "truth-table after a cell press");
  await ctx.close();
}
if (!only.length || only.includes("solver")) {
  const { ctx, page } = await logicPage("solver");
  await page.getByLabel("Your turn").check(); await noTex(page, "solver in Your turn");
  for (let i = 0; i < 8 && (await page.getByRole("button", { name: "Show the next line" }).count()); i++) { await page.getByRole("button", { name: "Show the next line" }).click(); await noTex(page, `solver, next line ${i + 1}`); }
  await ctx.close();
}
if (!only.length || only.includes("kmap")) {
  const { ctx, page } = await logicPage("kmap");
  await page.getByLabel("What to group").selectOption("pos"); await noTex(page, "kmap after Group the 0s");
  await page.locator(".km-cell").first().click(); await noTex(page, "kmap after a cell press");
  await ctx.close();
}
if (!only.length || only.includes("analyze")) {
  const { ctx, page } = await logicPage("analyze");
  await page.getByLabel("Expected answer").fill("S = A'B + AB'"); await noTex(page, "analyze after Check my answer");
  await ctx.close();
}

// ---- the failure path: MathJax cannot load ----
if (!only.length || only.includes("kmap")) {
  const ctx = await context("light", 1280, { blockMathJax: true }), page = await ctx.newPage();
  await page.goto(base + PAGES.find((p) => p[0] === "kmap")[1], { waitUntil: "load" });
  await page.waitForFunction(() => document.querySelector(".ts-main")?.dataset.math === "failed", null, { timeout: 20000 }).catch(() => {});
  const note = await page.evaluate(() => { const n = document.querySelector("[data-math-note]"); return n && n.getBoundingClientRect().height > 0 ? n.textContent : null; });
  say(!!note, `kmap with MathJax blocked: a visible note says so ("${(note ?? "").slice(0, 50)}…")`);
  say(await page.evaluate(() => document.querySelectorAll(".km-cell").length) > 0, "kmap with MathJax blocked: the tool still works");
  await page.screenshot({ path: path.join(out, "kmap-mathjax-blocked.png") });
  await ctx.close();
}
await browser.close(); srv.close();
console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll shell checks passed");
process.exit(failed ? 1 : 0);
