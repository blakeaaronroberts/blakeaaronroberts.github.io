// Headless smoke for the Block Diagram: serves the repo as static files (no quarto), mounts the editor in Chromium,
// then places a block, adds a port, connects, undoes and exports. DOM and text assertions only; no screenshots.
// Run: node tools/block-diagram/test/smoke.mjs   (needs playwright; MathJax comes from jsDelivr and may be blocked offline)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = path.resolve(new URL("../../..", import.meta.url).pathname);
const types = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html", ".json": "application/json", ".svg": "image/svg+xml" };
const PAGE = `<!doctype html><link rel="stylesheet" href="/tools/shared/shell.css"><link rel="stylesheet" href="/tools/schematic-editor/editor.css"><link rel="stylesheet" href="/tools/shared/editor-shell.css"><link rel="stylesheet" href="/tools/block-diagram/src/block-diagram.css">
<div id="app" style="width:900px;height:600px"></div>
<script type="module">import { mount } from "/tools/block-diagram/src/index.js"; window.ed = await mount(document.getElementById("app"), { storage: "smoke/" }); window.ready = true;</script>`;
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (u === "/") { r.setHeader("content-type", "text/html"); return r.end(PAGE); }
  const f = path.join(root, u);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  r.setHeader("content-type", types[path.extname(f)] ?? "application/octet-stream"); fs.createReadStream(f).pipe(r);
}).listen(0);
const port = server.address().port;
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "ok  " : "FAIL"} ${msg}`); if (!ok) failed++; };
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => window.ready, null, { timeout: 15000 });
  const status = () => page.locator(".fe-editor-status").innerText();
  const box = async () => (await page.locator("svg").first().boundingBox());
  check(await page.locator("button", { hasText: "Square" }).count() > 0, "bar has the Square button");
  await page.locator("button", { hasText: /^Square$/ }).click();
  let b = await box();
  await page.mouse.click(b.x + 200, b.y + 200);
  check(await page.locator("svg g.bd-block, svg [data-id]").count() > 0 || (await page.evaluate(() => window.ed.doc.blocks.length)) === 1, "one block placed");
  await page.locator("button", { hasText: /^Square$/ }).click();
  await page.mouse.click(b.x + 500, b.y + 200);
  check((await page.evaluate(() => window.ed.doc.blocks.length)) === 2, "two blocks");
  // add a port on each block's edge
  const ports = async () => page.evaluate(() => window.ed.doc.blocks.map((x) => x.ports.length));
  await page.locator("button", { hasText: /^Add port$/ }).click();
  const geo = await page.evaluate(() => window.ed.doc.blocks.map((x) => ({ x: x.x, y: x.y, w: x.w, h: x.h })));
  const toPx = async ([wx, wy]) => page.evaluate(([x, y]) => { const s = document.querySelector("svg"), p = s.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(s.getScreenCTM()); return [q.x, q.y]; }, [wx, wy]);
  const [ax, ay] = await toPx([geo[0].x + geo[0].w, geo[0].y + geo[0].h / 2]);
  const [bx, by] = await toPx([geo[1].x, geo[1].y + geo[1].h / 2]);
  await page.mouse.click(ax, ay); await page.mouse.click(bx, by);
  check(JSON.stringify(await ports()) === "[1,1]", `a port on each block: ${await ports()}`);
  // connect
  await page.locator("button", { hasText: /^Connect$/ }).click();
  await page.mouse.move(ax, ay); await page.mouse.down(); await page.mouse.move(bx, by, { steps: 5 }); await page.mouse.up();
  check((await page.evaluate(() => window.ed.doc.edges.length)) === 1, "one edge");
  check(/Edge added/.test(await status()), `status says "${await status()}"`);
  // undo
  await page.locator("button", { hasText: /^Undo$/ }).click();
  check((await page.evaluate(() => window.ed.doc.edges.length)) === 0, "undo removes the edge");
  await page.locator("button", { hasText: /^Redo$/ }).click();
  check((await page.evaluate(() => window.ed.doc.edges.length)) === 1, "redo restores it");
  // export: no text, so no typesetting is needed
  const svg = await page.evaluate(() => window.ed.exports.svg());
  check(svg.startsWith("<svg") && !svg.includes("<text") && svg.includes("<path"), "export is an SVG with no <text>");
  // a labelled export needs MathJax from jsDelivr
  await page.evaluate(() => window.ed.commit({ ...window.ed.doc, blocks: window.ed.doc.blocks.map((x, i) => (i ? x : { ...x, name: "ALU" })) }));
  const labelled = await page.evaluate(() => window.ed.exports.svg().then((s) => ({ s }), (e) => ({ err: e.message })));
  if (labelled.err) console.log(`skip typeset assertions (MathJax unreachable?): ${labelled.err}`);
  else check(!labelled.s.includes("<text"), "typeset export has no <text>");
  check(errors.length === 0, `no page errors${errors.length ? ": " + errors[0] : ""}`);
} finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
