// Checks 1 to 29: approved by Blake on 2026-12-29 (docs/batches/STAB1-checks.md); 3 rewritten for BDHOT1. 30 to 35: Block Diagram (BDTESTS); 36: its extras (BDHOT1 step 5); 37: Slides (SLIDESBUG); 38: the interface of an open arrow. 39: maths with other hosts blocked (F26m). 51: Markdown to LaTeX (MDTEX2). 60: State Machine run and gap fixes (FSM2). 61: system view names (BDARROW). 40 to 50: checks-merged.js. Each is run(t); it reports with t.ok(pass, message) or t.skip(message).
// 80: Schematic Editor records kept by id (SCHFIX). 70, 71: Timing Diagram and Calculate (TIMFIX).
// A check asserts what the list says, not what the code does today: a failure here is a finding, not a reason to loosen the check.
import fs from "node:fs";
import path from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { mergedChecks } from "./checks-merged.js";
import { tm5Checks } from "./checks-tm5.js";
import { PAGES, open, ready, tab } from "./lib.js";

const ADDER = "?open=examples/full-adder-levels.json";
const EDITORS = [["workbench", "tools/workbench/" + ADDER], ["schematic-editor", "tools/schematic-editor/" + ADDER]];
const wait = (page, ms = 400) => page.waitForTimeout(ms);
const rail = (key) => `.fe-rail [data-pane="${key}"]`;
const fly = (key) => `.fe-left [data-fly="${key}"]`;

/** [name, source + svg] of every figure in this site's slides library. */
const library = (page) => page.evaluate(() => new Promise((done, fail) => {
  const req = indexedDB.open("figure-library-v1");
  req.onerror = () => fail(req.error);
  req.onsuccess = () => { const all = req.result.transaction("figures").objectStore("figures").getAll(); all.onsuccess = () => { req.result.close(); done(all.result.map((r) => [r.name, `${r.source}\n${r.svg}`])); }; };
}));

/** Page-side helpers, installed before each reading. */
const HELPERS = `window.__t = (() => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const seen = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && s.opacity !== "0"; };
  const inside = (e) => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; };
  const hit = (e) => { const r = e.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && (e === at || e.contains(at)); };
  // Words really painted in an element (screen-reader-only text is not).
  const words = (e) => { let out = ""; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!n.nodeValue.trim() || !seen(n.parentElement) || n.parentElement.closest("option")) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width > 2 && r.height > 2) out += n.nodeValue.trim() + " "; }
    if (e.tagName === "SELECT") out = e.selectedOptions[0]?.textContent ?? ""; return out.trim(); };
  const name = (e) => (e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") ?? "").split(" ").map((i) => document.getElementById(i)?.textContent ?? "").join(" ").trim() || e.labels?.[0]?.textContent || e.textContent || e.title || "").trim();
  const controls = (root) => [...root.querySelectorAll("button, select, input, a[href], summary")].filter((e) => seen(e) && e.type !== "file" && !e.closest("[popover]:not(:popover-open)"));
  const bar = () => [...document.querySelectorAll(".fe-toolbar")].find(seen);
  const colour = (e) => { for (let n = e; n; n = n.parentElement) { const m = /rgba?\\(([^)]+)\\)/.exec(getComputedStyle(n).backgroundColor); if (m) { const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).map(Number); if (a > 0.5) return Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b); } else { const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.fillStyle = getComputedStyle(n).backgroundColor; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; if (d[3] > 128) return Math.round(0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]); } } return 255; };
  return { box, seen, inside, hit, words, name, controls, bar, colour };
})();`;
const read = async (page, fn, arg) => { await page.evaluate(HELPERS); return page.evaluate(fn, arg); };

const layout = (page) => read(page, () => {
  const r = document.querySelector(".fe-rail"), f = document.querySelector(".fe-left"), m = document.querySelector(".fe-stack") ?? document.querySelector(".fe-canvas");
  const buttons = [...r.querySelectorAll("[data-pane]")].filter(__t.seen);
  return { rail: __t.seen(r) && buttons.length > 0 && buttons.every((b) => __t.inside(b) && __t.hit(b)), railBox: __t.box(r), pane: __t.seen(f), paneBox: __t.box(f), module: __t.box(m), width: innerWidth };
});
const px = (b) => `x ${Math.round(b.x)} to ${Math.round(b.r)}`;
const railSide = (l) => (l.railBox.x > l.width / 2 ? "right" : l.railBox.r < l.width / 2 ? "left" : "middle");
const clear = (l) => l.module.r <= l.railBox.x + 1 || l.module.x >= l.railBox.r - 1;

const hasBar = (page) => read(page, () => !!__t.bar());
const hasRail = (page) => read(page, () => [...document.querySelectorAll(".fe-rail")].some(__t.seen));

/** Run `fn(page, id)` on each tool page, one fresh context each. A crash fails that page and the rest go on. */
async function each(t, fn, { pages = PAGES, ...options } = {}) {
  for (const [id, url] of pages) {
    let page;
    try { page = await open(t.browser, t.base + url, options); await fn(page, id); }
    catch (e) { t.ok(false, `${id}: ${e.message.split("\n")[0].slice(0, 200)}`); }
    finally { await page?.context().close(); }
  }
}
const one = (t, id, fn, options = {}) => each(t, fn, { pages: [[id, PAGES.find((p) => p[0] === id)[1] + (options.query ?? "")]], ...options });
const list = (a, n = 6) => a.slice(0, n).join("; ") + (a.length > n ? `; and ${a.length - n} more` : "");

const SHOW = [["toolbar", ".fe-toolbar"], ["rail", ".fe-rail"], ["pane", ".fe-left"], ["canvas", ".fe-canvas, .td-canvas, .ts-main, .mdl-preview, .sim-log"]];
const shades = (page) => read(page, (parts) => Object.fromEntries(parts.flatMap(([k, sel]) => {
  const e = [...document.querySelectorAll(sel)].find(__t.seen); if (!e) return [];
  const paper = k === "canvas" && e.querySelector(".fe-paper"), m = paper && /(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(getComputedStyle(paper).fill);
  return [[k, m ? Math.round(0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) : __t.colour(e)]];
})), SHOW);

/** Share of pixels that differ between two PNGs, decoded by the browser (no image package). */
async function difference(browser, a, b) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async ([a, b]) => {
      const load = async (s) => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
      const p = await load(a), q = await load(b); if (p.width !== q.width || p.height !== q.height) return 1;
      let n = 0; for (let i = 0; i < p.data.length; i += 4) if (Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])) > 24) n++;
      return n / (p.data.length / 4);
    }, [a.toString("base64"), b.toString("base64")]);
  } finally { await page.close(); }
}

async function dock(t, side) {
  await each(t, async (page, id) => {
    await page.click(rail("elements")); await wait(page);
    await page.click(fly(`dock-${side}`)); await wait(page);
    const l = await layout(page), want = side === "left" ? "right" : "left";
    t.ok(l.pane && (side === "left" ? l.paneBox.x < l.width / 2 : l.paneBox.r > l.width / 2), `${id}: pane docks ${side} (${px(l.paneBox)})`);
    t.ok(l.rail && railSide(l) === want, `${id}: rail visible on the ${want} (${l.rail ? "visible" : "hidden or covered"}, ${px(l.railBox)})`);
  }, { pages: EDITORS });
}

const adderTiming = JSON.stringify({ signal: [{ name: "A", wave: "0...1..." }, { name: "B", wave: "0.1.0.1." }] });
/** Give the tool something to export, as a visitor would. */
async function fillIn(page, id) {
  if (id === "md-to-latex") await page.fill("#mdl-src", "# Title\n\nSome text.");
  if (id === "simulator") { await page.locator("#sim-app select").first().selectOption({ index: 3 }); await wait(page, 1000); await page.getByRole("button", { name: "Run", exact: true }).click(); await wait(page, 1500); }
  if (id === "timing-diagram") { await page.evaluate((s) => localStorage.setItem("timing-diagram/source", s), adderTiming); await page.reload(); await ready(page); }
  if (["truth-table", "solver", "analyze"].includes(id)) { await page.locator(".fe-toolbar .ui-select").first().click(); await page.locator(".fe-toolbar .ui-select-list:visible > li").nth(1).click(); }
  if (id === "requirements") { await page.fill('[data-role="customer-input"]', "The amplifier runs from a battery."); await page.click('[data-role="customer-add"]'); }
  if (id === "interface-definition") { await page.click('[data-role="add-in"]'); await wait(page); for (const box of await page.locator('.fe-stack input[type="text"]:visible, .fe-stack input:not([type]):visible').all()) if (!(await box.inputValue())) await box.fill("Block"); await page.click('[data-role="commit"]'); }
  if (id === "block-diagram") { await page.click(rail("symbols")); await wait(page); await page.click('[data-cmd="place:box"]'); const c = await page.locator("svg.fe-canvas").boundingBox(); await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2); await page.keyboard.press("Escape"); }
  await wait(page, 1500);
}

async function runExport(page, id) {
  const got = []; page.on("download", (d) => got.push(d.path().then((p) => [d.suggestedFilename(), fs.statSync(p).size])));
  await fillIn(page, id);
  if (id === "md-to-latex") await page.getByRole("button", { name: "Download .tex" }).click();
  else if (id === "simulator") await page.getByRole("button", { name: "Save log" }).click();
  else {
    await page.locator(".fe-toolbar button:visible").filter({ hasText: /^Export( SVG)?$/ }).or(page.locator('.fe-toolbar button[aria-label^="Export"]:not([aria-label*="cycles"]):visible')).first().click();
    await wait(page, 1200);
    if (await page.evaluate(() => !!document.querySelector(".fe-xw")?.open)) {
      if (!(await page.waitForFunction(() => document.querySelectorAll(".fe-xw-pick").length > 0, null, { timeout: 20000 }).catch(() => null))) throw new Error("the Export window lists no files");
      await page.click(".fe-xw-go");
    }
  }
  for (let i = 0; i < 40 && !got.length; i++) await wait(page, 250);
  await wait(page, 500);
  return Promise.all(got);
}

/** Rail panes that belong to one Workbench tab only. */
const OWN = { fsm: ["states", "machine", "options", "encoding", "tables", "equations", "run", "output"], timing: ["timing-controls"], sim: ["sim-stimulus", "sim-state", "sim-breakpoints"], blocks: ["symbols"], figure: ["elements", "backdrop"], slide: ["slides", "insert", "figures"] };

/** The Block Diagram on its own page and in its Workbench tab: `fn(d, id)` drives each by mouse and keyboard as a visitor would. */
const diagrams = (t, fn) => each(t, async (page, id) => {
  const inTab = id !== "block-diagram", root = inTab ? '.fe-sec[data-sec="blocks"] ' : "";
  const enter = async () => { if (inTab) { await tab(page, "blocks"); await page.waitForSelector(`${root}svg.fe-canvas`, { timeout: 20000 }); await wait(page, 1000); } };
  await enter();
  const circuit = () => page.evaluate(() => (window.figureEditor ? JSON.stringify(window.figureEditor.doc.elements) : null)), before = await circuit();
  const press = async (cmd) => { await page.click(`.fe-toolbar [data-cmd="${cmd}"]:visible`); await wait(page); };
  const pane = async (key) => { const b = page.locator(`${rail(key)}:visible`).first(); if ((await b.getAttribute("aria-pressed")) !== "true") { await b.click(); await wait(page, 600); } };
  const d = {
    page, press, pane, enter,
    /** What is drawn: blocks left to right with their boxes and names, and the ids of the arrows. */
    drawn: () => page.evaluate((root) => {
      const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2 }; };
      const all = (q) => [...document.querySelectorAll(`${root}svg.fe-canvas ${q}`)];
      return { blocks: all(".bd-block").map((e) => ({ id: e.dataset.block, ...box(e) })).sort((a, b) => a.x - b.x), names: all(".bd-name").map((e) => ({ ...box(e), marks: e.querySelectorAll("path, use, rect").length || e.textContent.trim().length })), arrows: all(".bd-edge").map((e) => e.dataset.edge) };
    }, root),
    /** The diagram the tool keeps in this browser (saved 0.8 s after a change). */
    async saved() { await wait(page, 1300); return page.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.endsWith("block-diagram/source")); return k ? JSON.parse(localStorage.getItem(k)) : null; }); },
    /** Place a box at a fraction of the canvas; gives the point clicked. */
    async place(fx, fy = 0.5) {
      await pane("symbols"); await page.click('[data-cmd="place:box"]:visible'); const c = await page.locator(`${root}svg.fe-canvas`).boundingBox(), at = [c.x + c.width * fx, c.y + c.height * fy];
      await page.mouse.click(...at); await wait(page); return at;
    },
    async drag(a, b) { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 6 }); await page.mouse.move(...b, { steps: 6 }); await page.mouse.up(); await wait(page); },
    /** Two boxes and one arrow from the left one to the right one. */
    async pair() { await d.place(0.3); await d.place(0.7); await press("connect"); await d.join(); await page.keyboard.press("Escape"); await wait(page); },
    async join() { const [a, b] = (await d.drawn()).blocks; await d.drag([a.r - 1, a.cy], [b.x + 1, b.cy]); },
    async pick(n) { const b = (await d.drawn()).blocks[n]; await page.mouse.click(b.cx, b.cy); await wait(page); },
  };
  await fn(d, id);
  if (inTab) t.ok((await circuit()) === before, `${id}: the circuit on the Schematic tab is unchanged`);
  t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
}, { pages: [["block-diagram", "tools/block-diagram/"], ["workbench, Block Diagram tab", "tools/workbench/" + ADDER]] });
const tally = (s) => `${s.blocks.length} blocks, ${s.arrows.length} arrows`;

/** Doc Generator helpers for checks 83 to 85. */
function dg(page) {
  const hit = async (fk) => { await page.locator(`[data-fk="${fk}"]`).click(); await wait(page); };
  const type = async (fk, v) => { const f = page.locator(`[data-fk="${fk}"]`); await f.fill(v); await f.press("Tab"); await wait(page); };
  return {
    hit, type,
    edit: () => hit("mode"),
    pick: async (fk, text) => { await page.locator(`[data-fk="${fk}"]`).click(); await page.locator('[role="option"]:visible').filter({ hasText: text }).first().click(); await wait(page); },
    tex: () => page.evaluate(() => window.docGenerator.session.result().tex),
    sections: () => page.evaluate(() => window.docGenerator.session.items().map((i) => i.title)),
    names: () => page.evaluate(() => [...document.querySelectorAll('[data-fk^="lib-name:"]')].map((e) => e.value)),
    download: async (go) => { const [d] = await Promise.all([page.waitForEvent("download"), go()]); return { name: d.suggestedFilename(), buffer: fs.readFileSync(await d.path()) }; },
  };
}

export const checks = {
  1: ["Pane docked left: rail visible on the right", (t) => dock(t, "left")],
  2: ["Pane docked right: rail visible on the left", (t) => dock(t, "right")],
  // BDHOT1 (Blake, 2026-12-29) changed this one: it was "Selection pane docks right by default".
  3: ["Selection docks on the tool pane's side; each replaces the other, left and right", (t) => each(t, async (page, id) => {
    const key = id === "block-diagram" ? "symbols" : "elements";
    // The Selection pane is the properties column (.fe-right), not the flyout (.fe-left) the other panes share.
    const look = () => read(page, () => { const f = document.querySelector(".fe-left"), p = document.querySelector(".fe-right"), r = document.querySelector(".fe-rail"), b = __t.box(p), c = __t.box(r); return { tool: __t.seen(f), toolBox: __t.box(f), sel: __t.seen(p), selBox: b, inside: __t.inside(p), rail: __t.seen(r), over: Math.min(b.r, c.r) - Math.max(b.x, c.x) > 2 && Math.min(b.b, c.b) - Math.max(b.y, c.y) > 2, width: innerWidth }; });
    const side = (b, width) => ((b.x + b.r) / 2 < width / 2 ? "left" : "right");
    await page.click(rail("selection")); await wait(page); const first = await look();
    t.ok(first.sel && side(first.selBox, first.width) === "right", `${id}: on a first visit Selection opens on the right, the tool pane's default side (${px(first.selBox)})`);
    for (const want of ["right", "left"]) {
      if (!(await look()).tool) { await page.click(rail(key)); await wait(page); }
      await page.click(fly(`dock-${want}`)); await wait(page); const a = await look();
      await page.click(rail("selection")); await wait(page); const b = await look();
      await page.click(rail(key)); await wait(page); const c = await look();
      t.ok(a.tool && !a.sel && side(a.toolBox, a.width) === want, `${id}: tool pane alone on the ${want} (tool ${a.tool}, selection ${a.sel}, ${px(a.toolBox)})`);
      t.ok(b.sel && !b.tool && b.inside && side(b.selBox, b.width) === want, `${id}: Selection replaces it on the ${want} (tool ${b.tool}, selection ${b.sel}, ${px(b.selBox)})`);
      t.ok(b.sel && b.rail && !b.over, `${id}: rail shown (${b.rail}); it and Selection do not overlap, docked ${want}`);
      t.ok(c.tool && !c.sel && side(c.toolBox, c.width) === want, `${id}: the tool pane replaces Selection on the ${want} (tool ${c.tool}, selection ${c.sel})`);
    }
  }, { pages: [EDITORS[0], ["block-diagram", "tools/block-diagram/"]] })],
  4: ["Panes offer left and right only", (t) => one(t, "workbench", async (page, id) => {
    await page.click(rail("elements")); await wait(page);
    const docks = await page.$$eval('.fe-left [data-fly^="dock"]', (a) => a.map((b) => b.dataset.fly).sort());
    t.ok(docks.join() === "dock-left,dock-right", `${id}: dock buttons ${docks}`);
  }, { query: ADDER })],
  5: ["Wrench shows and hides the rail", (t) => one(t, "workbench", async (page, id) => {
    const a = await hasRail(page); await page.click("[data-wrench]"); await wait(page); const b = await hasRail(page); await page.click("[data-wrench]"); await wait(page); const c = await hasRail(page);
    t.ok(a && !b && c, `${id}: rail shown ${a}, after wrench ${b}, after wrench again ${c}`);
  }, { query: ADDER })],
  6: ["Dock side and open pane survive a reload", (t) => one(t, "workbench", async (page, id) => {
    for (const side of ["right", "left"]) {
      if (!(await layout(page)).pane) await page.click(rail("elements"));
      await page.click(fly(`dock-${side}`)); await wait(page, 1500);
      await page.reload(); await ready(page);
      const l = await layout(page), open = await page.evaluate(() => [...document.querySelectorAll(".fe-left > details[open]")].some((d) => /Elements/.test(d.querySelector("summary").textContent)));
      t.ok(l.pane && open && (side === "left" ? l.paneBox.x < 40 : l.paneBox.x > l.width / 2), `${id}: docked ${side} after reload (pane ${l.pane}, Elements ${open}, ${px(l.paneBox)})`);
    }
  }, { query: ADDER })],
  7: ["Rail never covers the module", (t) => one(t, "workbench", async (page, id) => {
    let l = await layout(page); t.ok(clear(l), `${id}: pane closed`);
    await page.click(rail("elements"));
    for (const side of ["left", "right"]) { await page.click(fly(`dock-${side}`)); await wait(page); l = await layout(page); t.ok(clear(l), `${id}: pane docked ${side} (rail ${px(l.railBox)}, module ${px(l.module)})`); }
  }, { query: ADDER })],
  8: ["Each rail button opens its pane, inside the window, and Close shuts it", (t) => each(t, async (page, id) => {
    if (!(await hasRail(page))) return t.skip(`${id}: no rail`);
    const keys = await read(page, () => [...document.querySelectorAll(".fe-rail [data-pane]")].filter(__t.seen).map((b) => b.dataset.pane)), bad = [];
    if (await read(page, () => __t.seen(document.querySelector(".fe-left")))) { await page.click(fly("close")); await wait(page); }
    for (const key of keys) {
      try {
        await page.click(rail(key), { timeout: 3000 }); await wait(page);
        if (key === "selection") {
          const s = await read(page, () => { const p = document.querySelector(".fe-right"); return { seen: __t.seen(p), inside: __t.inside(p), close: [...p.querySelectorAll("button")].some((b) => __t.seen(b) && /^close/i.test(__t.name(b))) }; });
          if (!s.seen) bad.push("selection opens nothing"); else if (!s.inside) bad.push("selection leaves the window"); else if (!s.close) bad.push("selection pane has no Close button");
          await page.locator('.fe-right button[aria-label^="Close"]:visible').first().click({ timeout: 3000 }); await wait(page, 250);
          if (await read(page, () => __t.seen(document.querySelector(".fe-right")))) bad.push("selection does not close");
          continue;
        }
        const s = await read(page, () => { const f = document.querySelector(".fe-left"); return { seen: __t.seen(f), inside: __t.inside(f), filled: [...f.children].some((c) => !c.matches(".fe-fly-head") && __t.seen(c) && (c.tagName !== "DETAILS" || c.open)) }; });
        if (!s.seen || !s.filled) { bad.push(`${key} opens nothing`); continue; }
        if (!s.inside) bad.push(`${key} leaves the window`);
        await page.click(fly("close"), { timeout: 3000 }); await wait(page, 250);
        if (await read(page, () => __t.seen(document.querySelector(".fe-left")))) bad.push(`${key} does not close`);
      } catch (e) { bad.push(`${key}: ${e.message.split("\n")[0]}`); }
    }
    t.ok(!bad.length, `${id}: ${keys.length} rail buttons${bad.length ? ": " + list(bad) : ""}`);
  })],
  9: ["State Machine tab: rail lists the state machine panes", (t) => one(t, "workbench", async (page, id) => {
    await tab(page, "fsm");
    const keys = await read(page, () => [...document.querySelectorAll(".fe-rail [data-pane]")].filter((b) => __t.seen(b) && __t.hit(b)).map((b) => b.dataset.pane));
    const want = ["states", "machine", "options", "encoding", "tables", "equations", "output"], missing = want.filter((k) => !keys.includes(k));
    t.ok(!missing.length, `${id}: rail lists ${keys}${missing.length ? "; missing " + missing : ""}`);
  })],
  10: ["Bottom rail touches the window bottom, full width; also after resize", (t) => one(t, "workbench", async (page, id) => {
    for (const [width, height] of [[1280, 800], [1024, 700]]) {
      await page.setViewportSize({ width, height }); await wait(page, 600);
      const b = await read(page, () => __t.box([...document.querySelectorAll(".fe-statusbar")].find(__t.seen)));
      t.ok(Math.abs(b.b - height) <= 1 && b.x <= 1 && b.r >= width - 1, `${id} ${width}x${height}: bottom ${Math.round(b.b)}, ${px(b)}`);
    }
  }, { query: ADDER })],
  11: ["Rename by the project title; kept after reload", (t) => one(t, "workbench", async (page, id) => {
    await page.click(".fe-name-title"); await wait(page);
    await page.keyboard.press("Control+A"); await page.keyboard.type("Renamed by test"); await page.keyboard.press("Enter"); await wait(page, 1500);
    const title = () => page.evaluate(() => document.querySelector(".fe-name-title")?.textContent.trim());
    const now = await title(); t.ok(now === "Renamed by test", `${id}: title reads "${now}"`);
    await page.reload(); await ready(page);
    const then = await title(); t.ok(then === "Renamed by test", `${id}: after reload "${then}"`);
  })],
  12: ["Open, New, Save, Export together on the right", (t) => each(t, async (page, id) => {
    if (!(await hasBar(page))) return t.skip(`${id}: no toolbar`);
    const s = await read(page, () => {
      const bar = __t.bar(), all = __t.controls(bar).sort((a, b) => __t.box(a).x - __t.box(b).x), file = (e) => /^(open|new|save|export|download)\b(?! cycles)/i.test(__t.name(e)), edit = (e) => /^(undo|redo)\b/i.test(__t.name(e));
      const at = all.map((e, i) => (file(e) ? i : -1)).filter((i) => i >= 0); if (!at.length) return null;
      const right = all.slice(at[0]).filter((e) => !file(e) && !edit(e)).map(__t.name);
      return { files: at.map((i) => __t.name(all[i])), others: right, gap: Math.round(__t.box(bar).r - __t.box(all[at.at(-1)]).r) };
    });
    if (!s) return t.skip(`${id}: no Open, New, Save or Export in the toolbar`);
    t.ok(!s.others.length && s.gap <= 24, `${id}: ${list(s.files)}${s.others.length ? ` | mixed with or left of: ${list(s.others, 4)}` : ""}${s.gap > 24 ? ` | ${s.gap}px from the right edge` : ""}`);
  })],
  13: ["Tools centred; only title, status, frame selector and Export show text", (t) => each(t, async (page, id) => {
    if (!(await hasBar(page))) return t.skip(`${id}: no toolbar`);
    const s = await read(page, () => {
      const bar = __t.bar(), B = __t.box(bar), tools = [...bar.querySelectorAll(".fe-group")].filter((g) => __t.seen(g) && /^(Tool|Edit|Clipboard|View|Views|Map|Input|Working|Task|Function|Machine menus)$/.test(g.getAttribute("aria-label") ?? ""));
      const boxes = tools.map(__t.box), mid = boxes.length ? (Math.min(...boxes.map((b) => b.x)) + Math.max(...boxes.map((b) => b.r))) / 2 : null;
      const text = __t.controls(bar).filter((e) => e.tagName !== "INPUT" && !e.closest('.fe-stepper, .fe-name, [aria-label="Frames"]')).map((e) => __t.words(e)).filter((w) => /[A-Za-z]{2,}/.test(w) && !/^Export$/.test(w));
      return { off: mid === null ? null : Math.round(mid - (B.x + B.r) / 2), text };
    });
    if (s.off !== null) t.ok(Math.abs(s.off) <= 64, `${id}: tools ${s.off}px from the centre`);
    t.ok(!s.text.length, `${id}: ${s.text.length} controls with words${s.text.length ? ": " + list(s.text, 5) : ""}`);
  })],
  14: ["No toolbar or rail controls overlap or leave the window, 1280 and 1024 px", async (t) => {
    for (const width of [1280, 1024]) await each(t, async (page, id) => {
      if (!(await hasBar(page))) return width === 1280 && t.skip(`${id}: no toolbar`);
      const bad = await read(page, () => {
        const all = [...__t.controls(__t.bar()), ...[...document.querySelectorAll(".fe-rail [data-pane]")].filter(__t.seen)], out = all.filter((e) => !__t.inside(e)).map((e) => `${__t.name(e)} leaves the window`);
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
          if (all[i].contains(all[j]) || all[j].contains(all[i])) continue;
          const a = __t.box(all[i]), b = __t.box(all[j]); if (Math.min(a.r, b.r) - Math.max(a.x, b.x) > 2 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 2) out.push(`${__t.name(all[i])} over ${__t.name(all[j])}`);
        }
        return out;
      });
      t.ok(!bad.length, `${id} ${width}px${bad.length ? `: ${bad.length} problems: ${list(bad, 4)}` : ""}`);
    }, { width });
  }],
  15: ["Every icon button has a tooltip and a name", async (t) => {
    const bare = (page) => read(page, () => [...__t.controls(__t.bar()), ...[...document.querySelectorAll(".fe-rail button")].filter(__t.seen)].filter((e) => ["BUTTON", "A", "SUMMARY"].includes(e.tagName) && !/[A-Za-z]{2,}/.test(__t.words(e)))
      .map((e) => { const n = (e.getAttribute("aria-label") || e.textContent).trim(), tip = e.dataset.tip || e.title; return n && tip ? null : `${n || `a ${e.closest(".fe-rail") ? "rail" : "toolbar"} button`} has no ${n ? "tooltip" : "name"}`; }).filter(Boolean));
    await each(t, async (page, id) => {
      if (!(await hasBar(page))) return t.skip(`${id}: no toolbar`);
      const bad = await bare(page); t.ok(!bad.length, `${id}${bad.length ? ": " + list(bad) : ""}`);
    });
    await one(t, "workbench", async (page, id) => { await tab(page, "fsm"); const bad = await bare(page); t.ok(!bad.length, `${id}, State Machine tab${bad.length ? ": " + list(bad) : ""}`); });
  }],
  16: ["Loads with no page errors, toolbar under navbar", (t) => each(t, async (page, id) => {
    const s = await read(page, () => { const n = document.querySelector("#quarto-header"), b = __t.bar() ?? document.querySelector("#sim-app, #md-to-latex"); return { nav: n && __t.box(n).b, bar: b && __t.box(b).y, isBar: !!__t.bar() }; });
    t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
    t.ok(s.nav != null && s.bar != null && s.bar >= s.nav - 1, `${id}: ${s.isBar ? "toolbar" : "tool (it has no toolbar)"} at ${Math.round(s.bar)}, navbar ends ${Math.round(s.nav)}`);
  })],
  17: ["10 fresh loads in a row reach the editor", async (t) => {
    for (let i = 1; i <= 10; i++) await one(t, "workbench", async (page) => {
      const ok = await read(page, () => !!window.figureEditor && !document.querySelector(".fe-skeleton") && __t.seen(document.querySelector("svg.fe-canvas")) && window.figureEditor.doc.elements.length > 0);
      t.ok(ok && !page.errors.length, `load ${i}${page.errors.length ? ": " + page.errors[0] : ""}`);
    });
  }],
  18: ["Circuits and Systems each show only their own tabs", (t) => one(t, "workbench", async (page, id) => {
    const tabs = () => read(page, () => [...document.querySelectorAll(".fe-tabs [data-tab]")].filter(__t.seen).map((b) => b.dataset.tab));
    const systems = ["requirements", "interface", "blocks", "document"];
    await page.click('[data-wb="circuits"]'); await wait(page, 600); const a = await tabs(); t.ok(a.includes("figure") && !a.some((k) => systems.includes(k)), `${id}: Circuits shows ${a}`);
    await page.click('[data-wb="systems"]'); await wait(page, 600); const b = await tabs(); t.ok(systems.every((k) => b.includes(k)) && !b.some((k) => ["figure", "timing", "sim", "fsm"].includes(k)), `${id}: Systems shows ${b}`);
  })],
  19: ["Every tab opens with only its own panes", (t) => one(t, "workbench", async (page, id) => {
    for (const key of await page.$$eval(".fe-tabs [data-tab]", (a) => a.map((b) => b.dataset.tab))) {
      try {
        await tab(page, key); await wait(page, 2500);
        const s = await read(page, (key) => ({ on: document.querySelector('.fe-tabs [aria-selected="true"]')?.dataset.tab, shown: __t.seen(document.querySelector(`.fe-sec[data-sec="${key}"]`)), keys: [...document.querySelectorAll(".fe-rail [data-pane]")].filter(__t.seen).map((b) => b.dataset.pane) }), key);
        const stray = s.keys.filter((k) => Object.entries(OWN).some(([owner, mine]) => owner !== key && mine.includes(k))), missing = key === "slide" ? [] : (OWN[key] ?? []).filter((k) => !s.keys.includes(k));
        t.ok(s.on === key && s.shown && !stray.length && !missing.length, `${id}: ${key} lists ${s.keys.join() || "nothing"}${s.on !== key ? ` | selected ${s.on}` : ""}${s.shown ? "" : " | section not shown"}${stray.length ? ` | not its own: ${stray}` : ""}${missing.length ? ` | missing: ${missing}` : ""}`);
      } catch (e) { t.ok(false, `${id}: ${key}: ${e.message.split("\n")[0]}`); }
    }
    t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
  })],
  20: ["Tour runs start to end", (t) => one(t, "workbench", async (page, id) => {
    await ready(page, { tour: true });
    const live = () => read(page, () => __t.seen(document.querySelector(".fe-tour:not([hidden]) .fe-tour-pop")));
    t.ok(await live(), `${id}: the tour starts after the example`);
    let steps = 0; while (await live() && steps < 12) { await page.click('[data-tour="next"]'); await wait(page, 500); steps++; }
    t.ok(!(await live()) && steps >= 2 && await page.evaluate(() => localStorage.getItem("figure-editor/tour-seen") === "1"), `${id}: finished after ${steps} steps`);
  }, { settle: false })],
  21: ["Light/dark switch changes toolbar, rail, panes and canvas", (t) => each(t, async (page, id) => {
    if (await hasRail(page) && !(await read(page, () => __t.seen(document.querySelector(".fe-left"))))) { await page.locator(".fe-rail [data-pane]:visible").first().click(); await wait(page); }
    const a = await shades(page); await page.locator(".quarto-color-scheme-toggle:visible").first().click(); await wait(page, 900);
    const b = await shades(page), stuck = Object.keys(a).filter((k) => !(b[k] < a[k] - 60));
    t.ok(Object.keys(a).length > 0 && !stuck.length, `${id}: ${Object.keys(a).map((k) => `${k} ${a[k]} to ${b[k]}`).join(", ")}${stuck.length ? ` | not changed: ${stuck}` : ""}`);
  })],
  22: ["Run on an example changes the outputs", (t) => one(t, "simulator", async (page, id) => {
    const state = () => page.evaluate(() => [".sim-log", ".sim-state"].map((q) => document.querySelector(q)?.textContent ?? "").join("|"));
    const run = async (what) => { const a = await state(); await page.getByRole("button", { name: "Run", exact: true }).click(); await wait(page, 4000); t.ok((await state()) !== a, `${id}: Run changes the log or the state, ${what}`); };
    await wait(page, 2000); await run("with the example the page opens on");
    await page.locator("#sim-app select").first().selectOption({ index: 3 }); await wait(page, 1500); await run("with an example picked from the list");
  })],
  23: ["Calculate from schematic fills internal nodes", (t) => one(t, "workbench", async (page, id) => {
    const lanes = () => page.evaluate(() => (JSON.parse(localStorage.getItem("timing-diagram/source") ?? '{"signal":[]}').signal).filter((x) => x?.name).map((x) => [x.name, x.wave ?? ""]));
    await tab(page, "timing");
    const before = (await lanes()).map(([n]) => n), nodes = await page.evaluate(() => { document.querySelector("[data-signal-menu]").click(); return [...document.querySelectorAll(".td-signal-menu [data-add]")].map((b) => b.dataset.add); });
    await page.keyboard.press("Escape"); await wait(page);
    const internal = nodes.filter((n) => !before.includes(n));
    await page.click(rail("calculate")); await wait(page); await page.locator('[data-do="calculate-timing"]').first().click(); await wait(page, 1500);
    const after = new Map(await lanes()), empty = internal.filter((n) => !/^[01.]*[01][01.]*$/.test(after.get(n) ?? ""));
    t.ok(internal.length > 0, `${id}: internal nodes not drawn before: ${internal}`);
    t.ok(internal.length > 0 && !empty.length, `${id}: ${internal.length - empty.length} of ${internal.length} internal nodes have values${empty.length ? "; none for " + empty : ""}`);
  })],
  24: ["Adding one output makes one, not two", (t) => one(t, "block-diagram", async (page, id) => {
    // The report's picture was not opened. Read here as: one box placed is one box, and one arrow dragged out of it is one arrow.
    await page.click(rail("symbols")); await wait(page);
    const c = await page.locator("svg.fe-canvas").boundingBox(), count = () => page.evaluate(() => ({ blocks: window.blockDiagram.doc.blocks.length, drawn: document.querySelectorAll("svg.fe-canvas .bd-block").length, arrows: window.blockDiagram.doc.edges.length }));
    const place = async (x) => { await page.click('[data-cmd="place:box"]'); await page.mouse.click(c.x + c.width * x, c.y + c.height * 0.5); await wait(page); await page.keyboard.press("Escape"); };
    await place(0.45); const a = await count(); t.ok(a.blocks === 1 && a.drawn === 1, `${id}: one box placed gives ${a.blocks} (${a.drawn} drawn)`);
    await place(0.8);
    const edges = await page.$$eval("svg.fe-canvas .bd-block", (l) => l.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, y: (r.top + r.bottom) / 2 }; }).sort((p, q) => p.l - q.l));
    await page.click('[data-cmd="connect"]'); await page.mouse.move(edges[0].r - 2, edges[0].y); await page.mouse.down(); await page.mouse.move(edges[1].l - 60, edges[1].y, { steps: 6 }); await page.mouse.move(edges[1].l + 2, edges[1].y, { steps: 6 }); await page.mouse.up(); await wait(page);
    const b = await count(); t.ok(b.blocks === 2 && b.drawn === 2 && b.arrows === 1, `${id}: one arrow dragged from it gives ${b.arrows} (${b.blocks} boxes)`);
  })],
  25: ["Checker open by default", (t) => one(t, "requirements", async (page, id) => {
    const s = await read(page, () => { const h = document.querySelector('[data-section="checker"]'); return { seen: __t.seen(h) && __t.inside(h), open: h?.getAttribute("aria-expanded") }; });
    t.ok(s.seen && s.open === "true", `${id}: checker visible ${s.seen}, expanded ${s.open}`);
  })],
  26: ["Sentence field accepts typing; text does not overlap", (t) => one(t, "requirements", async (page, id) => {
    for (const role of ["customer-input", "sentence"]) {
      const sel = `[data-role="${role}"]`;
      await page.click(sel); await page.keyboard.type("The amplifier shall draw 5 mA."); await wait(page);
      const s = await page.evaluate((sel) => { const i = document.querySelector(sel), l = i.closest("label").querySelector(".ui-float-text"), r = i.getBoundingClientRect(), c = getComputedStyle(i), top = r.top + parseFloat(c.borderTopWidth) + parseFloat(c.paddingTop), bottom = r.bottom - parseFloat(c.borderBottomWidth) - parseFloat(c.paddingBottom), size = parseFloat(c.fontSize), mid = (top + bottom) / 2; return { value: i.value, label: l.getBoundingClientRect().bottom, text: mid - size / 2 }; }, sel);
      t.ok(s.value === "The amplifier shall draw 5 mA.", `${id}: ${role} holds "${s.value}"`);
      t.ok(s.label <= s.text + 1, `${id}: ${role} label ends at ${Math.round(s.label)}, typed text starts at ${Math.round(s.text)}`);
    }
  })],
  27: ["Export opens and gives a non-empty file", (t) => each(t, async (page, id) => {
    if (!["md-to-latex", "simulator"].includes(id) && !(await read(page, () => { const b = __t.bar(); return !!b && __t.controls(b).some((e) => /^export/i.test(__t.name(e))); }))) return t.skip(`${id}: no Export`);
    const files = await runExport(page, id);
    t.ok(files.length > 0 && files.every(([, n]) => n > 0), `${id}: ${files.length ? files.map(([n, s]) => `${n} ${s} bytes`).join(", ") : "no file"}`);
  })],
  28: ["axe-core: no serious or critical problems, light and dark", async (t) => {
    for (const scheme of ["light", "dark"]) await each(t, async (page, id) => {
      const found = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => ["serious", "critical"].includes(v.impact));
      if (id === "slides") {   // the Markdown box's own text is transparent: what is seen is the coloured copy behind it, so contrast is read there
        const BOX = ".slides-source", contrast = found.find((v) => v.id === "color-contrast");
        if (contrast) { contrast.nodes = contrast.nodes.filter((n) => n.target.join(" ") !== BOX); if (!contrast.nodes.length) found.splice(found.indexOf(contrast), 1); }
        const same = await page.evaluate((box) => { const b = document.querySelector(box), h = document.querySelector(".slides-hl"), clear = getComputedStyle(b).color === "rgba(0, 0, 0, 0)" && h.textContent.trimEnd() === b.value.trimEnd() && !!b.value.trim();
          b.style.visibility = "hidden"; h.removeAttribute("aria-hidden"); return clear; }, BOX);
        const copy = await new AxeBuilder({ page }).include(".slides-hl").withRules(["color-contrast"]).analyze(), n = (k) => copy[k].reduce((sum, v) => sum + v.nodes.length, 0);
        t.ok(same && n("passes") > 0 && !n("violations") && !n("incomplete"), `slides ${scheme}: the coloured Markdown ${same ? "is" : "is not"} the text of the transparent box; contrast ${n("passes")} pass, ${n("violations")} fail, ${n("incomplete")} unread`);
      }
      t.ok(!found.length, `${id} ${scheme}${found.length ? ": " + list(found.map((v) => `${v.id} x${v.nodes.length} (${v.impact}, first ${v.nodes[0].target.join(" ").slice(0, 60)})`)) : ""}`);
    }, { scheme });
  }],
  29: ["Matches the approved picture, light and dark", async (t) => {
    fs.mkdirSync(t.pictures, { recursive: true });
    for (const scheme of ["light", "dark"]) await each(t, async (page, id) => {
      const file = path.join(t.pictures, `${id}-${scheme}.png`);
      await page.evaluate(() => document.fonts.ready); await page.mouse.move(0, 0); await wait(page, 1500);
      const shot = await page.screenshot({ animations: "disabled", caret: "hide" });
      if (t.capture) { fs.writeFileSync(file, shot); return t.skip(`${id} ${scheme}: picture written, waiting for approval`); }
      if (!fs.existsSync(file)) return t.skip(`${id} ${scheme}: no picture in ${path.basename(t.pictures)}`);
      const d = await difference(t.browser, fs.readFileSync(file), shot);
      if (d > 0.001) { fs.mkdirSync(t.results, { recursive: true }); fs.writeFileSync(path.join(t.results, `${id}-${scheme}.png`), shot); }
      t.ok(d <= 0.001, `${id} ${scheme}: ${(d * 100).toFixed(2)}% of pixels differ`);
    }, { scheme });
  }],
  // 30 to 35: BDTESTS (Blake, 2026-12-29), the Block Diagram by mouse on its own page and in the Workbench.
  30: ["Block Diagram: a symbol picked, then a click, places one block there", (t) => diagrams(t, async (d, id) => {
    const at = await d.place(0.4), s = await d.drawn(), b = s.blocks[0];
    t.ok(s.blocks.length === 1 && at[0] > b.x && at[0] < b.r && at[1] > b.y && at[1] < b.b, `${id}: ${s.blocks.length} block${b ? `, x ${Math.round(b.x)} to ${Math.round(b.r)}, clicked at ${Math.round(at[0])}` : ""}`);
    await d.page.mouse.click(at[0] + 220, at[1] + 120); await wait(d.page);
    const n = (await d.drawn()).blocks.length; t.ok(n === 1, `${id}: a second click places nothing more (${n} blocks)`);
  })],
  31: ["Block Diagram: a drag from port to port makes one arrow, with Connect and with Select", (t) => diagrams(t, async (d, id) => {
    for (const mode of ["connect", "select"]) {
      if (mode === "connect") { await d.place(0.3); await d.place(0.7); } else { await d.page.keyboard.press("Escape"); await d.press("undo"); const n = (await d.drawn()).arrows.length; t.ok(n === 0, `${id}: Undo takes the arrow off (${n} left)`); await d.page.mouse.click(...(await d.drawn()).blocks.map((b) => [b.cx, b.b + 90])[0]); await wait(d.page); }
      if (mode === "connect") {
        const on = () => d.page.locator('.fe-toolbar [data-cmd="connect"]:visible').getAttribute("aria-pressed");
        await d.press("connect"); const a = await on(); await d.page.keyboard.press("Escape"); await wait(d.page); const b = await on();
        t.ok(a === "true" && b === "false", `${id}: Connect on ${a}, after Escape with no click on the canvas ${b}`);
      }
      await d.press(mode); await d.join();
      const s = await d.drawn(), e = (await d.saved())?.edges ?? [];
      t.ok(s.blocks.length === 2 && s.arrows.length === 1 && e.length === 1 && e[0].from?.block === s.blocks[0].id && e[0].to?.block === s.blocks[1].id, `${id}, ${mode}: ${tally(s)}, saved ${e.map((x) => `${x.from?.block} to ${x.to?.block}`).join() || "none"}`);
    }
  })],
  32: ["Block Diagram: a name typed in the Selection pane is drawn and saved", (t) => diagrams(t, async (d, id) => {
    await d.place(0.35); await d.place(0.7); await d.pick(0); await d.pane("selection");
    const type = async (text) => { await d.page.locator('[data-field="name"]:visible').first().click(); await d.page.keyboard.press("Control+A"); await d.page.keyboard.type(text); await d.page.keyboard.press("Enter"); await wait(d.page, 800); };
    // Names are typeset as outlines, one per letter, so the drawing is read by count and place.
    const look = async (text, when) => {
      const s = await d.drawn(), b = s.blocks[0], n = s.names[0], saved = ((await d.saved())?.blocks ?? []).filter((x) => (x.name ?? x.label) === text).map((x) => x.id);
      t.ok(s.blocks.length === 2 && s.names.length === 1 && n.marks === text.length && n.cx > b.x && n.cx < b.r && n.cy > b.y && n.cy < b.b, `${id}: ${when}, ${s.names.length} name drawn, ${n?.marks ?? 0} letters for "${text}", ${n && n.cx > b.x && n.cx < b.r ? "in" : "not in"} the clicked block`);
      t.ok(saved.join() === b.id, `${id}: ${when}, "${text}" saved on ${saved.join() || "no block"}, clicked ${b.id}`);
    };
    const none = (await d.drawn()).names.length; t.ok(none === 0, `${id}: ${none} names before`);
    await type("Filter"); await look("Filter", "named"); await type("Gain"); await look("Gain", "renamed");
    await d.page.reload(); await ready(d.page); await d.enter(); await look("Gain", "after a reload");
  })],
  33: ["Block Diagram: the Delete key and the Delete button remove the selection", (t) => diagrams(t, async (d, id) => {
    await d.pair(); const a = await d.drawn(); t.ok(a.blocks.length === 2 && a.arrows.length === 1, `${id}: start ${tally(a)}`);
    await d.page.mouse.click((a.blocks[0].r + a.blocks[1].x) / 2, a.blocks[0].cy); await wait(d.page); await d.page.keyboard.press("Delete"); await wait(d.page);
    const b = await d.drawn(); t.ok(b.blocks.length === 2 && b.arrows.length === 0, `${id}: arrow clicked, Delete key: ${tally(b)}`);
    await d.pick(1); await d.press("remove");
    const c = await d.drawn(); t.ok(c.blocks.length === 1 && c.blocks[0].id === a.blocks[0].id, `${id}: right block clicked, Delete button: ${tally(c)}`);
    await d.page.keyboard.press("Escape"); await d.press("undo"); await d.press("undo"); const u = await d.drawn(); t.ok(u.blocks.length === 2 && u.arrows.length === 1, `${id}: two undos: ${tally(u)}`);
    await d.pick(0); await d.page.keyboard.press("Delete"); await wait(d.page);
    const e = await d.drawn(); t.ok(e.blocks.length === 1 && e.arrows.length === 0, `${id}: a block with an arrow deleted takes the arrow too: ${tally(e)}`);
  })],
  34: ["Block Diagram: Undo and Redo, by button and by key, one step each", (t) => diagrams(t, async (d, id) => {
    await d.pair(); const start = JSON.stringify(await d.saved()), steps = [[2, 1], [2, 0], [1, 0], [0, 0]], is = (s, [b, a]) => s.blocks.length === b && s.arrows.length === a;
    for (const [how, undo, redo] of [["buttons", () => d.press("undo"), () => d.press("redo")], ["keys", () => d.page.keyboard.press("Control+Z"), () => d.page.keyboard.press("Control+Y")]]) {
      if (how === "keys") { const c = (await d.drawn()).blocks[0]; await d.page.mouse.click(c.cx, c.b + 90); await wait(d.page); }   // the keys act once the canvas has the focus
      const seen = [], good = [];
      for (const want of steps.slice(1)) { await undo(); await wait(d.page); const s = await d.drawn(); seen.push(tally(s)); good.push(is(s, want)); }
      for (const want of steps.slice(0, 3).reverse()) { await redo(); await wait(d.page); const s = await d.drawn(); seen.push(tally(s)); good.push(is(s, want)); }
      t.ok(good.every(Boolean), `${id}, ${how}: ${seen.join(" | ")}`);
      const same = JSON.stringify(await d.saved()) === start; t.ok(same, `${id}, ${how}: the saved diagram is ${same ? "" : "not "}the one before the undos`);
    }
    await d.pick(1); await d.press("remove"); const gone = await d.drawn(); await d.page.keyboard.press("Control+Z"); await wait(d.page); const back = await d.drawn();
    t.ok(gone.blocks.length === 1 && back.blocks.length === 2, `${id}: Delete button gives ${tally(gone)}; Ctrl+Z straight after, no click on the canvas, gives ${tally(back)}`);
  })],
  35: ["Block Diagram: Open in the top bar loads the file that Save file wrote", (t) => diagrams(t, async (d, id) => {
    await d.place(0.35); const [got] = await Promise.all([d.page.waitForEvent("download"), d.press("saveJson")]), name = got.suggestedFilename(), buffer = fs.readFileSync(await got.path());
    const file = JSON.parse(buffer); t.ok(file.blocks?.length === 1, `${id}: ${name} holds ${file.blocks?.length} block`);
    await d.place(0.7); const n = (await d.drawn()).blocks.length; t.ok(n === 2, `${id}: ${n} blocks before Open`);
    let pickers = 0; const count = () => { pickers++; }; d.page.on("filechooser", count);
    const [chooser] = await Promise.all([d.page.waitForEvent("filechooser"), d.press("open")]);
    await chooser.setFiles({ name, mimeType: "application/json", buffer }); await wait(d.page, 800);
    const s = await d.drawn(); t.ok(pickers === 1 && s.blocks.length === 1 && s.blocks[0].id === file.blocks[0].id, `${id}: Open shows ${pickers} file picker, then ${tally(s)}`);
  })],
  // BDHOT1 step 5.
  36: ["Block Diagram: starter example, double-click rename, alignment guides, Ctrl+D", (t) => diagrams(t, async (d, id) => {
    const start = d.page.locator('.fe-empty [data-cmd="starter"]:visible'), offered = await start.count();
    await d.pane("symbols"); await d.page.click('[data-cmd="place:box"]:visible'); const busy = await start.count(); await d.press("select");
    t.ok(offered === 1 && busy === 0, `${id}: the example is offered ${offered} time on an empty diagram, ${busy} while a symbol is held`);
    await start.click(); await wait(d.page, 800); const s = await d.drawn(), left = await start.count();
    t.ok(s.blocks.length === 4 && s.arrows.length === 4 && left === 0, `${id}: the example gives ${tally(s)}; the button is ${left ? "still there" : "gone"}`);
    await d.page.keyboard.press("Control+Z"); await wait(d.page); const u = await d.drawn(); await d.page.keyboard.press("Control+Y"); await wait(d.page);
    t.ok(u.blocks.length === 0, `${id}: one Ctrl+Z, no click on the canvas, takes it back (${tally(u)})`);

    const b = (await d.drawn()).blocks[1]; await d.page.mouse.dblclick(b.cx, b.cy); await wait(d.page, 600);
    const field = await d.page.evaluate(() => document.activeElement?.dataset?.field ?? null); await d.page.keyboard.type("Gain"); await d.page.keyboard.press("Enter");
    const named = (await d.saved())?.blocks.find((x) => x.id === b.id)?.name; t.ok(field === "name" && named === "Gain", `${id}: a double-click puts the cursor in "${field}"; typing over it saves "${named}"`);

    const guides = () => d.page.evaluate(() => document.querySelectorAll("svg.fe-canvas .fe-guide").length), h = b.b - b.y;
    await d.page.mouse.move(b.cx, b.cy); await d.page.mouse.down(); await d.page.mouse.move(b.cx, b.cy + 2.5 * h, { steps: 8 }); const off = await guides();
    await d.page.mouse.move(b.cx, b.cy + 1, { steps: 8 }); const on = await guides(); await d.page.mouse.up(); await wait(d.page); const after = await guides();
    t.ok(on === 3 && after === 0, `${id}: ${on} guides in line with the row, ${off} away from it, ${after} after the drop`);

    await d.pick(0); await d.page.keyboard.press("Control+D"); await wait(d.page); const c = await d.drawn(), saved = (await d.saved()).blocks;
    t.ok(c.blocks.length === 5 && saved.at(-1).name === saved[0].name, `${id}: Ctrl+D gives ${tally(c)}; the copy is named "${saved.at(-1).name}"`);
  })],
  37: ["Slides: typing in the Markdown box changes the slides, and Export has the text as typed, however early it opens", async (t) => {
    const BOX = "textarea.slides-source", url = `${t.base}tools/slides/`;
    const deck = (page) => page.evaluate(() => ({
      list: [...document.querySelectorAll(".slides-list > li")].map((li) => li.textContent.trim()),
      drawn: [...document.querySelector("iframe.slides-preview").contentDocument.querySelectorAll("h1")].map((h) => h.textContent.trim()),
      css: document.querySelector("[data-theme-css]").value,
    }));
    const exported = async (page) => {
      await page.waitForFunction(() => document.querySelectorAll(".fe-xw-pick").length > 0, null, { timeout: 20000 });
      const [file] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.click(".fe-xw-go")]);
      return { name: file.suggestedFilename(), text: fs.readFileSync(await file.path(), "utf8") };
    };
    const page = await open(t.browser, url);
    t.ok((await page.inputValue(BOX)).length > 0 && (await deck(page)).css === "", "slides: the sample deck is in the Markdown box, not in the theme CSS box");
    await page.click(BOX); await page.keyboard.press("Control+A"); await page.keyboard.type("# Typed one\n\n---\n\n# Typed two"); await wait(page, 1500);
    const now = await deck(page);
    t.ok(now.list.length === 2 && now.list[0].includes("Typed one") && now.drawn.join() === "Typed one,Typed two", `slides: listed ${JSON.stringify(now.list)}, drawn ${JSON.stringify(now.drawn)}`);
    await page.keyboard.type(" and more"); await page.keyboard.press("Control+Enter");   // Export inside the typing pause
    const f = await exported(page); t.ok(f.text.includes("Typed two and more"), `slides: ${f.name} holds the last words typed`);
    await page.reload({ waitUntil: "load" }); await ready(page);
    t.ok((await page.inputValue(BOX)).includes("Typed two and more"), "slides: the draft is kept after a reload");
    t.ok(!page.errors.length, `slides: ${page.errors.length} page errors ${page.errors.join("; ")}`); await page.context().close();
    for (let i = 1; i <= 3; i++) {
      const p = await open(t.browser, url, { settle: false });
      await p.waitForFunction(() => { const b = document.querySelector('[data-cmd="exportWindow"]'); b?.click(); b?.click(); return !!document.querySelector(".fe-xw")?.open; }, null, { timeout: 20000 });
      const drawing = await p.isDisabled("[data-print]"), windows = await p.locator(".fe-xw").count(), e = await exported(p);
      t.ok(windows === 1 && /<section/.test(e.text) && !p.errors.length, `slides: Export pressed twice ${drawing ? "while drawing" : "after drawing"}, ${windows} window, ${e.name} ${e.text.length} characters, ${p.errors.length} errors`);
      await p.context().close();
    }
  }],
  52: ["Slides: deck settings, table editor, code, columns and one-at-a-time bullets write the deck without typing syntax (SLIDES2 S2b)", async (t) => {
    const BOX = "textarea.slides-source", page = await open(t.browser, `${t.base}tools/slides/`);
    const md = () => page.inputValue(BOX), dlg = "[data-author-dialog]";
    const go = async (id) => { await page.click(`[data-author="${id}"]`); await wait(page, 400); };
    const ok = async () => { await page.click(`${dlg} button[type="submit"]`); await wait(page, 900); };
    await page.fill(BOX, "# One\n\n- a\n- b"); await wait(page, 1200);
    const pane = page.locator(`${rail("insert")}:visible`).first(); if ((await pane.getAttribute("aria-pressed")) !== "true") { await pane.click(); await wait(page, 600); }
    await go("settings"); await page.fill(`${dlg} [data-f="footer"]`, "Week 10"); await page.check(`${dlg} [data-f="paginate"]`); await ok();
    t.ok(/footer: "Week 10"/.test(await md()) && /paginate: true/.test(await md()), "slides: deck settings write the front matter");
    await go("grid"); await page.fill(`${dlg} [data-cell="0,0"]`, "A"); await page.fill(`${dlg} [data-f="title"]`, "Truth"); await ok();
    t.ok(/#### Truth\n\n\| A \|/.test(await md()), "slides: the table editor writes a titled table");
    await go("code"); await page.fill(`${dlg} [data-f="code"]`, "assign y = a;"); await ok();
    t.ok((await md()).includes("```sv\nassign y = a;\n```"), "slides: code is inserted with its language");
    await go("columns"); t.ok(/_class: split/.test(await md()) && /<div>/.test(await md()), "slides: two columns");
    await go("reveal"); t.ok((await md()).includes("* a\n* b"), "slides: bullets one at a time");
    await page.keyboard.press("Control+Enter");
    await page.waitForFunction(() => document.querySelectorAll(".fe-xw-pick").length > 0, null, { timeout: 20000 });
    const [file] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.click(".fe-xw-go")]);
    const out = await t.browser.newPage(); await out.goto("file:///" + (await file.path()).replace(/\\/g, "/")).catch(() => {});
    await out.setContent(fs.readFileSync(await file.path(), "utf8")); await wait(out, 500);
    const hidden = () => out.locator("[data-fragment-hidden]").count(), before = await hidden(); await out.keyboard.press("ArrowRight"); const after = await hidden();
    t.ok(before >= 2 && after === before - 1, `slides: the exported file hides ${before} bullets, ${after} after one press`);
    t.ok(!page.errors.length, `slides: ${page.errors.length} page errors ${page.errors.join("; ")}`); await out.close(); await page.context().close();
  }],
  53: ["Slides: a .bib file is imported, citations are numbered in order of first use with a references slide, and a picked picture's width is set (SLIDES2 S2b, S2c)", async (t) => {
    const BOX = "textarea.slides-source", page = await open(t.browser, `${t.base}tools/slides/`);
    const md = () => page.inputValue(BOX), dlg = "[data-author-dialog]";
    const bib = "@book{alpha, author={Ann Able}, title={First Book}, publisher={Pub}, year=2001}\n@book{beta, author={Bob Baker}, title={Second Book}, publisher={Pub}, year=2002}";
    await page.fill(BOX, "# One\n\nWords here"); await wait(page, 1200);
    const pane = page.locator(`${rail("insert")}:visible`).first(); if ((await pane.getAttribute("aria-pressed")) !== "true") { await pane.click(); await wait(page, 600); }
    await page.setInputFiles("[data-bib]", { name: "refs.bib", mimeType: "text/plain", buffer: Buffer.from(bib) }); await wait(page, 500);
    for (const key of ["beta", "alpha"]) {
      await page.click('[data-author="cite"]'); await wait(page, 400);
      await page.click(`${dlg} [data-f="key"] button`); await page.click(`${dlg} [role="option"]:has-text("${key}:")`);
      await page.click(`${dlg} button[type="submit"]`); await wait(page, 900);
    }
    const out = await md();
    t.ok(/\[\[1\]\]\[beta\] \[\[2\]\]\[alpha\]/.test(out) && /_class: references/.test(out) && /1\. B\. Baker/.test(out), `slides: citations numbered in order of use: ${JSON.stringify(out)}`);
    await page.fill(BOX, "# Pic\n\n![w:200 A](none.png)"); await wait(page, 1500);
    const frame = await (await page.$("iframe.slides-preview")).contentFrame();
    await frame.locator('img').first().click({ force: true }); await wait(page, 600);
    const width = page.locator("[data-width]"), shown = await width.inputValue();
    await width.fill("320"); await width.press("Enter"); await wait(page, 900);
    t.ok(shown === "200" && /w:320/.test(await md()), `slides: width box showed "${shown}", deck is ${JSON.stringify(await md())}`);
    t.ok(!page.errors.length, `slides: ${page.errors.length} page errors ${page.errors.join("; ")}`); await page.context().close();
  }],
  54: ["Slides: a deck figure is saved to the library, attached files and pictures stay after a reload, and a changed library figure is updated only on request (SLIDES2 S2d)", async (t) => {
    const BOX = "textarea.slides-source", page = await open(t.browser, `${t.base}tools/slides/`);
    const md = () => page.inputValue(BOX), lib = ".slides-library";
    const show = async (id) => { const b = page.locator(`${rail(id)}:visible`).first(); if ((await b.getAttribute("aria-pressed")) !== "true") { await b.click(); await wait(page, 600); } };
    const circuit = fs.readFileSync(new URL("../../tools/schematic-editor/examples/full-adder.json", import.meta.url));
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
    await page.fill(BOX, "# One"); await wait(page, 900);
    await show("insert");
    await page.setInputFiles("[data-circuit]", { name: "mine.json", mimeType: "application/json", buffer: circuit }); await wait(page, 500);
    await page.setInputFiles("[data-images]", { name: "dot.png", mimeType: "image/png", buffer: png }); await wait(page, 500);
    await page.fill(BOX, "# One\n\n```figure\nsource: mine\nshow: circuit\n```\n\n![A](dot.png)"); await wait(page, 4000);
    await show("figures");
    await page.click("[data-figures] [data-lib-save]"); await wait(page, 1500);
    t.ok((await page.locator(`${lib} li`).count()) === 1, "slides: the saved figure is listed in the library");
    await page.reload(); await ready(page); await wait(page, 4000);
    const frame = await (await page.$("iframe.slides-preview")).contentFrame();
    const drawn = await frame.locator('img[src^="data:image/svg+xml"]').count(), dots = await frame.locator('img[src^="data:image/png"]').count();
    t.ok(drawn >= 1 && dots >= 1, `slides: after a reload ${drawn} circuit and ${dots} picture drawn`);
    await show("figures");
    t.ok(!(await page.locator(`${lib} [data-lib-update]:visible`).count()), "slides: no badge for an unchanged figure");
    await page.evaluate(async (base) => {
      const { openLibrary } = await import(`${base}tools/shared/src/library.js`), l = openLibrary(), r = await l.get("circuit", "mine");
      await l.put({ ...r, source: `${r.source}\n` });
    }, t.base);
    await page.hover(lib); await wait(page, 700);
    const before = await md();
    t.ok((await page.locator(`${lib} [data-newer]:visible`).count()) === 1, "slides: a newer library figure shows its badge");
    await page.click(`${lib} [data-lib-update]`); await wait(page, 1500);
    t.ok(!(await page.locator(`${lib} [data-newer]:visible`).count()) && (await md()) === before, "slides: Update clears the badge and leaves the text");
    await page.fill(BOX, "# Two"); await wait(page, 900); await page.click(`${lib} [data-lib-insert]`); await wait(page, 1500);
    t.ok(/```figure\nsource: mine/.test(await md()), `slides: Insert writes a figure block: ${JSON.stringify(await md())}`);
    t.ok(!page.errors.length, `slides: ${page.errors.length} page errors ${page.errors.join("; ")}`); await page.context().close();
  }],
  107: ["Slides: Update asks before it replaces a library figure that was edited in the deck (SLIDES2 S2h)", (t) => one(t, "slides", async (page) => {
    const BOX = "textarea.slides-source", lib = ".slides-library";
    const show = async (id) => { const b = page.locator(`${rail(id)}:visible`).first(); if ((await b.getAttribute("aria-pressed")) !== "true") { await b.click(); await wait(page, 600); } };
    const put = (source) => page.evaluate(async ([base, source]) => { const { openLibrary } = await import(`${base}tools/shared/src/library.js`); await openLibrary().put({ name: "mine", kind: "circuit", source }); }, [t.base, source]);
    const circuit = fs.readFileSync(new URL("../../tools/schematic-editor/examples/full-adder.json", import.meta.url), "utf8");
    await put(circuit);
    await page.fill(BOX, "# One"); await wait(page, 900);
    await show("figures"); await page.hover(lib); await wait(page, 700);
    await page.click(`${lib} [data-lib-insert]`); await wait(page, 2000);
    await show("insert");
    await page.setInputFiles("[data-circuit]", { name: "mine.json", mimeType: "application/json", buffer: Buffer.from(`${circuit}\n`) }); await wait(page, 700);
    await put(`${circuit} `);
    await show("figures"); await page.hover(lib); await wait(page, 700);
    let asked = "", accept = false;
    page.removeAllListeners("dialog");
    page.on("dialog", (d) => { asked = d.message(); return accept ? d.accept() : d.dismiss(); });
    await page.click(`${lib} [data-lib-update]`); await wait(page, 1000);
    t.ok(/edited in this deck/.test(asked), `slides: Update asks: ${JSON.stringify(asked)}`);
    t.ok((await page.locator(`${lib} [data-newer]:visible`).count()) === 1, "slides: refusing keeps the deck's copy and the badge");
    accept = true;
    await page.click(`${lib} [data-lib-update]`); await wait(page, 1500);
    t.ok(!(await page.locator(`${lib} [data-newer]:visible`).count()), "slides: agreeing updates the copy");
    t.ok(!page.errors.length, `slides: ${page.errors.length} page errors ${page.errors.join("; ")}`);
  })],
  38: ["Block Diagram: an open arrow's interface follows its free end's name; at an outside block it can be made", (t) => diagrams(t, async (d, id) => {
    const type = async (field, text) => { const f = d.page.locator(`[data-field="${field}"]:visible`).first(); await f.fill(text); await f.press("Enter"); await wait(d.page); };
    const act = async (action) => { await d.page.locator(`[data-action="${action}"]:visible`).first().click(); await wait(d.page); };
    const set = async () => { await wait(d.page, 1300); return d.page.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.endsWith("interface-definition/interfaces")); return k ? JSON.parse(localStorage.getItem(k)).interfaces : []; }); };
    const said = (i) => (i ? `${i.from} (${i.fromLabel ?? ""}) to ${i.to} (${i.toLabel ?? ""}), type ${i.type}` : "none");
    await d.place(0.3); await d.press("connect"); const [b] = (await d.drawn()).blocks;
    await d.drag([b.r - 1, b.cy], [b.r + 160, b.cy]); await d.page.keyboard.press("Escape"); await wait(d.page);
    await d.press("select"); await d.page.mouse.click(b.r + 60, b.cy); await wait(d.page); await d.pane("selection");
    await type("freeName", "Battery"); await act("open-interface"); await act("add-signal"); const made = (await set()).at(-1);
    await type("freeName", "USB"); const now = (await set()).find((i) => i.id === made?.id);
    const ways = await d.page.locator('[data-field$=":direction"]:visible').first().locator('[role="option"]').allTextContents();
    t.ok(made?.toLabel === "Battery" && now?.toLabel === "USB" && now.type === "USB" && ways[0]?.endsWith("to USB") && !ways.join().includes("Battery"), `${id}: made as ${said(made)}; after the rename ${said(now)}; directions ${ways.join(", ")}`);

    await d.pick(0); await type("name", "Host"); await type("tag", "outside");
    await d.page.mouse.click(b.r + 60, b.cy); await wait(d.page); const link = d.page.locator('[data-field="interfaceLink"]:visible').first(); await link.locator("button").click(); await wait(d.page);
    // By mouse at the option's far end: a list wider than the pane must not be cut off there (a locator click would scroll it into view first).
    const o = await link.locator('[role="option"]').first().boundingBox(), end = [o.x + o.width - 6, o.y + o.height / 2];
    const hit = await d.page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[role="option"]')?.textContent ?? "not the list", end);
    t.ok(hit === "(no interface)", `${id}: the far end of the first option, ${Math.round(o.width)} px wide, is ${hit}`);
    await d.page.mouse.click(...end); await wait(d.page);
    const flagged = await d.page.locator(".bd-warn:visible").count(), n = (await set()).length; await act("open-interface"); const all = await set(), last = all.at(-1);
    t.ok(flagged === 1 && all.length === n + 1 && last.from === "outside" && last.fromLabel === "Host" && last.to === "system", `${id}: at an outside block, ${flagged} flag, then ${said(last)}`);
  })],
  // FSM2.
  60: ["State Machine: run a sequence with the current state marked; flags select; a gap is closed by its button", (t) => one(t, "fsm-editor", async (page, id) => {
    const machine = { schema: "fsm/0.1", id: "check", title: "Check", kind: "moore", inputs: ["x"], outputs: ["z"], reset: "A", states: [{ id: "A", outputs: { z: "0" } }, { id: "B", outputs: { z: "1" } }],
      transitions: [{ from: "A", to: "B", when: "x" }, { from: "A", to: "A", when: "x'" }, { from: "B", to: "A", when: "x" }] };
    const loaded = await page.evaluate((text) => window.fsmEditor.load("fsm", text).shown, JSON.stringify(machine)); await wait(page, 800);
    const mark = () => page.evaluate(() => [...document.querySelectorAll("svg.fe-canvas [data-current]")].map((e) => e.dataset.current).join(","));
    const show = async (key) => { if (!(await page.locator(`[data-info="${key}"]`).isVisible())) await page.click(rail(key)); await wait(page); };
    const press = (action) => page.locator(`[data-info="run"] [data-action="${action}"]`);
    await show("run"); const before = await mark(); await page.fill('[data-info="run"] [data-field="sequence"]', "11");
    await press("run-start").click(); await wait(page); const first = await mark();   // one click, straight from the field
    t.ok(loaded && before === "" && first === "A", `${id}: "${before}" marked before the run, "${first}" after one click on Start`);
    await press("run-step").focus(); await page.keyboard.press("Enter"); await wait(page); const second = await mark(), focus = await page.evaluate(() => document.activeElement?.dataset?.action ?? null);
    t.ok(second === "B" && focus === "run-step", `${id}: Step by keyboard marks "${second}"; focus is on "${focus}"`);
    const [file] = await page.evaluate(() => [window.fsmEditor.save("fsm")]); t.ok(!file.includes("current"), `${id}: the saved machine has no trace of the run`);
    await press("run-stop").click(); await wait(page); const after = await mark(); t.ok(after === "", `${id}: "${after}" marked after Stop`);

    await show("machine"); const flag = page.locator('[data-info="machine"] [data-action="flag"]'), n = await flag.count(); await flag.first().click(); await wait(page);
    const picked = await page.evaluate(() => window.fsmEditor.selection.state.join(",")); t.ok(n === 1 && picked === "B", `${id}: ${n} flag; a click on it selects "${picked}"`);
    await show("machine"); await page.locator('[data-info="machine"] [data-action="gap"][data-how="stay"]').click(); await wait(page); const left = await flag.count();
    await page.keyboard.press("Control+Z"); await wait(page); const back = await flag.count(); t.ok(left === 0 && back === 1, `${id}: ${left} flags after Stay in state, ${back} after Ctrl+Z`);
  })],
  // BDARROW.
  // DGFIX: a choice on the form pages shows its arrow, at rest and under the pointer.
  90: ["Form pages: every dropdown shows its arrow, at rest and on hover", (t) => each(t, async (page, id) => {
    await fillIn(page, id);
    if (id === "requirements") for (const k of ["opener", "measure"]) await page.click(`[data-insert="${k}"]`);
    const all = await page.locator(".ui-form .ui-select:visible").all(), bad = [];
    const image = (e) => e.evaluate((n) => getComputedStyle(n).backgroundImage);
    for (const e of all) {
      const rest = await image(e); await e.hover();
      if (!/gradient/.test(rest) || !/gradient/.test(await image(e))) bad.push((await e.textContent()).trim());
    }
    t.ok(all.length > 0 && !bad.length, `${id}: ${all.length} dropdowns, ${bad.length ? "no arrow on " + list(bad) : "all with an arrow"}`);
  }, { pages: PAGES.filter(([id]) => ["doc-generator", "interface-definition", "md-to-latex", "requirements"].includes(id)) })],
  61: ["Block Diagram system view: no arrow runs through an open arrow's name", (t) => one(t, "block-diagram", async (page, id) => {
    const bad = await page.evaluate(async () => {
      const at = (f) => import(new URL(`src/${f}`, location.href.split(/[?#]/)[0]).href);
      const D = await at("doc.js"), { project } = await at("views.js"), { diagramSvg } = await at("draw.js");
      const free = { n: (i) => [20 + 20 * i, -100], s: (i) => [20 + 20 * i, 300], w: (i) => [-200, 20 + 20 * i], e: (i) => [400, 20 + 20 * i] };
      const outer = { n: [0, -300], s: [0, 400], w: [-400, 0], e: [500, 0] }, port = { n: "@s1", s: "@n1", w: "@e1", e: "@w1" }, out = [];
      for (const side of ["n", "e", "s", "w"]) {
        let { doc, id } = D.addBlock(D.newDoc("CPU"), "square", [0, 0], [5, 5]);
        ["Clock", "Reset"].forEach((name, i) => { doc = D.addEdge(doc, { block: id, port: `@${side}${i + 1}` }, { at: free[side](i), name }).doc; });
        const o = D.addBlock(doc, "square", outer[side], [3, 3]); doc = D.setBlockField(o.doc, o.id, "tag", "outside");
        const r = D.addEdge(doc, { block: o.id, port: port[side] }, { block: id, port: `@${side}4` });
        const host = document.body.appendChild(document.createElement("div"));
        host.innerHTML = diagramSvg(project(r.doc, { view: "system" }));
        const path = host.querySelector(`.bd-edge[data-edge="${r.id}"] path`), names = [...host.querySelectorAll("[data-end-name]")].map((e) => e.getBBox());
        const length = path.getTotalLength();
        let hits = 0;
        for (let d = 0; d <= length; d += 2) { const p = path.getPointAtLength(d); hits += names.some((b) => p.x > b.x && p.x < b.x + b.width && p.y > b.y && p.y < b.y + b.height) ? 1 : 0; }
        if (names.length !== 2 || hits) out.push(`${side}: ${names.length} names, ${hits} points inside`);
        host.remove();
      }
      return out;
    });
    t.ok(!bad.length, `${id}: ${bad.join("; ") || "all four sides clear"}`);
  })],
  // F26m: MathJax is this site's own copy. Every other host is blocked, and none may be asked for a MathJax file.
  39: ["Maths renders with every other host blocked: a site page, the logic tools, the Schematic Editor, an embed", async (t) => {
    // address, then a function that is true once the maths is drawn. Omega and the bold letters need font files loaded on demand.
    const html = () => !!document.querySelector("mjx-container mjx-c") && [...document.fonts].some((f) => /^"?mjx-|mathjax/i.test(f.family) && f.status === "loaded");
    const cases = [
      ["site page", "explorations/kmaps/", html], ["kmap", "tools/logic/kmap/?expr=F%20%3D%20AB%20%2B%20CD", html],
      ["truth-table", "tools/logic/truth-table/?expr=F%20%3D%20A%20%5E%20B", html], ["embed", "embeds/kmap-majority/", html],
      ["schematic-editor", "tools/schematic-editor/" + ADDER, () => !!document.querySelector("svg.fe-canvas g[data-label] path")],
    ];
    for (const [id, address, drawn] of cases) {
      const context = await t.browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" }), page = await context.newPage(), away = [], broken = [], local = [];
      await context.route((u) => /^https?:/.test(u.protocol) && !u.href.startsWith(t.base), (r) => { away.push(r.request().url()); return r.abort("failed"); });
      page.on("response", (r) => { if (/mathjax/i.test(r.url())) (r.status() >= 400 ? broken : local).push(r.url().replace(t.base, "")); });
      await page.goto(t.base + address, { waitUntil: "load" });
      const shown = await page.waitForFunction(drawn, null, { timeout: 20000 }).then(() => true, () => false);
      // The tex2svg build is synchronous once its fonts are in; the HTML build is asked to typeset the same characters.
      const glyphs = shown && await page.waitForFunction(() => window.MathJax?.startup?.promise, null, { timeout: 20000 }).then(() => page.evaluate(async () => {
        const mj = window.MathJax; await mj.startup.promise; await mj.startup.output.font.loadDynamicFiles();
        const node = mj.tex2svg ? mj.tex2svg("\\Omega + \\mathbf{B}") : mj.tex2chtml("\\Omega + \\mathbf{B}");
        document.body.append(node); await document.fonts.ready; const box = node.getBoundingClientRect(), wrong = node.querySelector("mjx-merror, [data-mjx-error]"); node.remove();
        return box.width > 10 && !wrong;
      })).catch((e) => { broken.push(e.message.split("\n")[0]); return false; });
      await wait(page, 1500);   // the speech worker starts after the first equation
      const maths = away.filter((u) => /mathjax|speech-rule|jsdelivr/i.test(u));
      t.ok(shown && glyphs, `${id}: maths drawn (${shown}), Omega and a bold letter too (${glyphs}), from ${local.length} files of this site`);
      t.ok(local.some((u) => u.includes("/sre/speech-worker.js")), `${id}: the speech worker came from this site`);
      t.ok(!maths.length && !broken.length, `${id}: ${maths.length} MathJax requests to other hosts, ${broken.length} failures ${list([...maths, ...broken], 3)}`);
      await context.close();
    }
  }],
  // MDTEX2.
  51: ["Markdown to LaTeX: converts, reports by line, downloads what is typed", (t) => one(t, "md-to-latex", async (page, id) => {
    let files = 0; page.on("download", () => { files++; });
    const press = (name) => page.getByRole("button", { name }).click(), said = () => page.locator(".mdl-status").textContent(), empty = await said();
    const save = async () => { const [d] = await Promise.all([page.waitForEvent("download"), press("Download .tex")]); return [d.suggestedFilename(), fs.readFileSync(await d.path(), "utf8")]; };
    await press("Download .tex"); await press("Copy"); await wait(page, 800);
    t.ok(files === 0 && (await said()) === empty, `${id}: with no text, Download and Copy make ${files} files and say "${await said()}"`);
    await page.fill("#mdl-src", "# One\n\n$$\n\\begin{align}\na &= b\n\\end{align}\n$$\n\n<u>\n"); const [name, tex] = await save();   // at once: before the pause that follows typing
    t.ok(name === "document.tex" && tex.includes("\\section{One}") && tex.includes("\\begin{aligned}"), `${id}: Download straight after typing gives ${name}, ${tex.length} characters, ${tex.includes("\\section{One}") ? "with" : "without"} the new text`);
    const seen = await page.locator("#mdl-preview").textContent(), notes = await page.locator(".mdl-warnings li").allTextContents();
    t.ok(seen === tex && notes.some((n) => /\b9\b/.test(n)), `${id}: the preview ${seen === tex ? "matches" : "differs from"} the file; warnings: ${list(notes)}`);
    await page.setInputFiles("#mdl-file", { name: "report.qmd", mimeType: "text/markdown", buffer: Buffer.from("# From file\n") }); await wait(page);
    const opened = await save(); await page.fill("#mdl-src", ""); await page.fill("#mdl-src", "# Other"); const other = await save();
    t.ok(opened[0] === "report.tex" && opened[1].includes("\\section{From file}") && other[0] === "document.tex", `${id}: an opened report.qmd downloads as ${opened[0]}; new text after clearing it as ${other[0]}`);
    await page.fill("#mdl-src", "---\ntitle: T\ndate: last-modified\n---\nText"); await wait(page);
    const dated = await page.locator(".mdl-warnings li").allTextContents();
    t.ok(dated.some((n) => n.includes('"last-modified"')), `${id}: a computed date is warned: ${list(dated)}`);
  })],
  // S2a. Caption numbers are CSS generated text, so they are read from Chrome's layout snapshot.
  72: ["Slides: the lecture template opens with every slide, numbered captions, its class layouts, and nothing blocked", (t) => one(t, "slides", async (page, id) => {
    const away = []; page.on("request", (r) => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:|about:)/.test(r.url())) away.push(r.url().slice(0, 80)); });
    await page.setInputFiles("input[data-md]", new URL("../../decks/marp_template/osu-lecture-template.md", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
    await wait(page, 8000);
    await page.click('[data-mode="slides"]'); await wait(page, 800);   // the Markdown box says "Fig. 1." too
    const slides = await page.locator(".slides-list [data-index]").count();
    const cdp = await page.context().newCDPSession(page), shot = await cdp.send("DOMSnapshot.captureSnapshot", { computedStyles: [] });
    const words = shot.documents.flatMap((d) => d.layout.text.map((i) => (i < 0 ? "" : shot.strings[i]))).join("");
    const nums = (re) => [...words.matchAll(re)].map((m) => m[1]).join(",");
    const fig = nums(/Fig\. (\d+)\./g), tab = nums(/TABLE ([IVX]+)/g), lst = nums(/Listing (\d+)\./g);
    t.ok(slides === 17, `${id}: the template has ${slides} slides (want 17)`);
    t.ok(fig === "1,2,2,3,4" && tab === "I,II" && lst === "1,2", `${id}: Fig. ${fig}; TABLE ${tab}; Listing ${lst}`);
    const inner = await (await page.$("iframe.slides-preview")).contentFrame();
    const seen = await inner.evaluate(() => ({ classes: document.querySelectorAll("section.split, section.title, section.truth").length, bad: [...document.querySelectorAll(".slide-error")].map((e) => e.textContent), empty: [...document.images].filter((i) => !i.getAttribute("src")?.startsWith("data:")).length }));
    const said = await page.locator("body").textContent();
    t.ok(seen.classes >= 5 && !seen.bad.length && !seen.empty, `${id}: ${seen.classes} class slides, errors ${list(seen.bad)}, ${seen.empty} pictures without data`);
    t.ok(!away.length && !/were not loaded/.test(said), `${id}: ${away.length} outside requests${/were not loaded/.test(said) ? ", a blocked-picture note" : ""}`);
    t.ok(!page.errors.length, `${id}: ${page.errors.length} page errors ${page.errors.join(" ")}`);
    await page.click('[data-mode="both"]'); await page.fill("textarea.slides-source", "---\ntheme: lecture\n---\n\n# A\n\n##### One.\n\n---\n\n# B\n\n##### Two.\n"); await wait(page, 1500);
    await page.$eval("button[data-layout]", (b) => b.click()); await wait(page);   // it sits in the Insert pane
    for (const c of ["split", "out2"]) { await page.click(`button[data-class="${c}"]`); await wait(page, 500); }
    await page.click("[data-layout-dialog] [data-cancel]"); await page.click('[data-mode="slides"]'); await wait(page, 1500);
    const md = await page.locator("textarea.slides-source").inputValue(), after = await cdp.send("DOMSnapshot.captureSnapshot", { computedStyles: [] });
    const mine = after.documents.flatMap((d) => d.layout.text.map((i) => (i < 0 ? "" : after.strings[i]))).join(""), own = [...mine.matchAll(/Fig\. (\d+)\./g)].map((m) => m[1]).join(",");
    t.ok(/_class: split truth out2 -->/.test(md) && own === "1,2", `${id}: the Layout window writes ${/_class:[^>]*/.exec(md)?.[0] ?? "no class"}; the lecture theme numbers Fig. ${own}`);
  })],
  // S2f. Template slides rebuilt with buttons, lists and windows; no Markdown is typed (words and LaTeX only).
  75: ["Slides: template slides are rebuilt with UI controls only: theme, layouts, list levels, numbered list, table, citation (SLIDES2 S2f)", (t) => one(t, "slides", async (page, id) => {
    const BOX = "textarea.slides-source", dlg = "[data-author-dialog]", md = () => page.inputValue(BOX);
    const press = async (sel, ms = 700) => { await page.$eval(sel, (b) => b.click()); await wait(page, ms); };   // whichever pane holds it
    const style = async (name) => { await page.click(".slides-format [data-style] button"); await page.click(`.slides-format [role="option"]:text-is("${name}")`); await wait(page, 800); };
    const type = async (words) => { await page.keyboard.press("Control+a"); await page.keyboard.type(words); await page.keyboard.press("Enter"); await wait(page, 900); };
    const layout = async (...names) => { await press("button[data-layout]"); for (const n of names) { await page.click(`button[data-class="${n}"]`); await wait(page, 500); } await page.click("[data-layout-dialog] [data-cancel]"); await wait(page); };
    await page.fill(BOX, ""); await wait(page, 900);
    await press('[data-author="settings"]');
    await page.click(`${dlg} [data-f="theme"] button`); await page.click(`${dlg} [role="option"]:text-is("lecture")`);
    await page.check(`${dlg} [data-f="paginate"]`); await page.fill(`${dlg} [data-f="footer"]`, "ECE 204 - Week 10");
    await page.click(`${dlg} button[type="submit"]`); await wait(page, 900);
    await press('[data-block="heading"]', 900); await type("BINARY ADDITION"); await style("Heading 1");
    await press('[data-block="list"]', 900); await type("Addition is common"); await type("Subtraction reuses it"); await page.keyboard.press("Escape"); await wait(page);
    await (await (await page.$("iframe.slides-preview")).contentFrame()).locator("li", { hasText: "Subtraction" }).click(); await wait(page); await style("Bullet, level 2");
    await press('[data-slide="new"]', 900);
    await layout("summary");
    await press('[data-block="list"]', 900); await type("A full adder adds three bits"); await page.keyboard.press("Escape"); await wait(page);
    await (await (await page.$("iframe.slides-preview")).contentFrame()).locator("li", { hasText: "full adder" }).click(); await wait(page); await style("Numbered");
    await press('[data-slide="new"]', 900);
    await press('[data-author="grid"]');
    await page.fill(`${dlg} [data-f="title"]`, "Comparison of Memory Types");
    for (const [at, words] of [["0,0", "Type"], ["0,1", "Latency"], ["1,0", "SRAM"], ["1,1", "Medium"]]) await page.fill(`${dlg} [data-cell="${at}"]`, words);
    await page.click(`${dlg} button[type="submit"]`); await wait(page, 900);
    await layout("split", "wide-right");
    await page.setInputFiles("[data-bib]", { name: "refs.bib", mimeType: "text/plain", buffer: Buffer.from("@book{harris, author={S. Harris}, title={Digital Design}, publisher={MK}, year=2021}") }); await wait(page, 500);
    await press('[data-author="cite"]');
    await page.fill(`${dlg} [data-f="loc"]`, "Ch. 5");
    await page.click(`${dlg} button[type="submit"]`); await wait(page, 1500);
    const out = await md();
    t.ok(/theme: lecture/.test(out) && /paginate: true/.test(out) && /ECE 204 - Week 10/.test(out), `${id}: deck settings: ${JSON.stringify(out.slice(0, 90))}`);
    t.ok(/^# BINARY ADDITION/m.test(out) && /^- Addition is common\r?$/m.test(out) && /^  - Subtraction reuses it/m.test(out), `${id}: heading and two list levels`);
    t.ok(/_class: summary/.test(out) && /^1\. A full adder adds three bits/m.test(out), `${id}: summary layout with a numbered item`);
    t.ok(/^#### Comparison of Memory Types/m.test(out) && /\| SRAM \| Medium \|/.test(out) && /_class: split wide-right/.test(out), `${id}: titled table on a split slide`);
    t.ok(/\[\[1, Ch\. 5\]\]\[harris\]/.test(out) && /_class: references/.test(out), `${id}: citation with a chapter and a references slide`);
    t.ok(!page.errors.length, `${id}: ${page.errors.length} page errors ${page.errors.join(" ")}`);
  })],
  // S2g. Alt text of a picked picture, and a pair made of a deck figure and a file.
  76: ["Slides: alt text is typed in a field, and an (a)/(b) pair takes a figure the deck already has (SLIDES2 S2g)", (t) => one(t, "slides", async (page, id) => {
    const BOX = "textarea.slides-source", dlg = "[data-author-dialog]";
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40"/></svg>';
    await page.fill(BOX, "---\ntheme: lecture\n---\n\n# Pair\n\n```figure\nsource: full-adder\nshow: circuit\n```\n"); await wait(page, 2500);
    await page.$eval('[data-author="pair"]', (b) => b.click()); await wait(page, 900);
    await page.click(`${dlg} [data-f="aFrom"] button`); await page.click(`${dlg} [role="option"]:text-is("full-adder circuit")`);
    await page.setInputFiles(`${dlg} [data-f="b"]`, { name: "box.svg", mimeType: "image/svg+xml", buffer: Buffer.from(svg) });
    await page.fill(`${dlg} [data-f="bAlt"]`, "A filled box");
    await page.click(`${dlg} button[type="submit"]`); await wait(page, 4000);
    const md = await page.inputValue(BOX);
    t.ok((md.match(/source: full-adder/g) ?? []).length === 2 && /\(a\)/.test(md) && /!\[w:510 A filled box\]\(box\.svg\)/.test(md), `${id}: the pair: ${JSON.stringify(md.slice(-200))}`);
    const inner = await (await page.$("iframe.slides-preview")).contentFrame();
    await inner.locator('img[alt="A filled box"]').click(); await wait(page);
    const alt = page.locator("[data-alt]");
    const had = await alt.inputValue();
    await alt.evaluate((el) => { el.value = "A black box"; el.dispatchEvent(new Event("change")); }); await wait(page, 1500);
    t.ok(had === "A filled box" && /!\[w:510 A black box\]\(box\.svg\)/.test(await page.inputValue(BOX)), `${id}: alt field read ${JSON.stringify(had)} and wrote the new words`);
    t.ok(!page.errors.length, `${id}: ${page.errors.length} page errors ${page.errors.join(" ")}`);
  })],
  // S2e. One browser context, so the four editors and Slides share one figure library.
  74: ["Save to slides: a truth table and a K-map are listed in the Slides library and draw (SLIDES2 S2e)", (t) => one(t, "truth-table", async (page) => {
    const save = async (what) => {
      await page.locator('.fe-output-actions button[aria-label="Export output"]:visible').first().click();
      await page.locator('[data-output-format="slides"]:visible').first().click(); await wait(page, 2000);
      const said = await page.locator(".fe-output-actions [role=status]").allTextContents();
      t.ok(said.some((s) => /^Saved .+ to the slides library\./.test(s)), `${what}: ${said.filter(Boolean).join("; ") || "no status"}`);
    };
    const open = async (tool, expr) => { await page.goto(`${t.base}tools/logic/${tool}/?expr=${encodeURIComponent(expr)}`); await ready(page); await wait(page, 2000); };
    const look = async (v) => { await page.evaluate((s) => localStorage.setItem("quarto-color-scheme", s), v); };
    await open("truth-table", "F = A ^ B"); await look("default"); await open("truth-table", "F = A ^ B"); await save("truth table");
    await open("kmap", "F = AB + CD"); await save("K-map");
    const light = await library(page);
    await look("alternate");
    await open("truth-table", "F = A ^ B"); await save("truth table, dark");
    await open("kmap", "F = AB + CD"); await save("K-map, dark");
    const dark = await library(page), still = await page.evaluate(() => document.body.classList.contains("quarto-dark"));
    t.ok(still && light.length === 2 && JSON.stringify(dark) === JSON.stringify(light), `dark saves: page dark ${still}, ${dark.map((r) => r[0])} ${JSON.stringify(dark) === JSON.stringify(light) ? "same SVG as light" : "differ from light"}`);
    await open("kmap", "F = A + B"); await save("another K-map");
    const names = (await library(page)).map((r) => r[0]);
    t.ok(names.length === 3 && names.some((n) => n.endsWith("_2")), `a second K-map of F keeps the first: ${list(names)}`);
    await look("default");
    await page.goto(`${t.base}tools/slides/`); await ready(page); await wait(page, 2000);
    const b = page.locator(`${rail("figures")}:visible`).first(); if ((await b.getAttribute("aria-pressed")) !== "true") { await b.click(); await wait(page, 600); }
    const rows = await page.locator(".slides-library li .slides-figure-name").allTextContents();
    t.ok(rows.length === 3, `slides: the library lists ${list(rows)}`);
    await page.fill("textarea.slides-source", "# Saved"); await wait(page, 900);
    const n = await page.locator(".slides-library [data-lib-insert]").count();
    for (let i = 0; i < n; i++) { await page.locator(".slides-library [data-lib-insert]").nth(i).click(); await wait(page, 1500); }
    await wait(page, 4000);
    const inner = await (await page.$("iframe.slides-preview")).contentFrame();
    const bad = await inner.locator(".slide-error").allTextContents();
    const sizes = await inner.locator('img[src^="data:image"]').evaluateAll((all) => all.map((i) => [i.naturalWidth, i.naturalHeight]));
    t.ok(n === 3 && sizes.length === 3 && sizes.every(([w, h]) => w > 20 && h > 20) && !bad.length, `slides: ${n} inserted, drawn at ${JSON.stringify(sizes)}, errors ${list(bad)}`);
  })],
  73: ["Save to slides: a figure saved in each editor is listed in the Slides library and inserts (SLIDES2 S2e)", (t) => one(t, "schematic-editor", async (page, id) => {
    const save = async (what) => {
      const trigger = page.locator('button[aria-label="Export output"]:visible').first();
      if (!(await trigger.count())) { await page.click(rail("export")); await wait(page); }
      await trigger.click(); await page.locator('[data-output-format="slides"]:visible').first().click(); await wait(page, 2000);
      const said = await page.locator(".fe-output-actions [role=status]").allTextContents();
      t.ok(said.some((s) => /^Saved .+ to the slides library\./.test(s)), `${what}: ${said.filter(Boolean).join("; ") || "no status"}`);
    };
    await save("schematic");
    for (const tool of ["timing-diagram", "fsm-editor", "block-diagram"]) { await page.goto(`${t.base}tools/${tool}/`); await ready(page); await wait(page, 2000); await save(tool); }
    await page.goto(`${t.base}tools/slides/`); await ready(page); await wait(page, 2000);
    const b = page.locator(`${rail("figures")}:visible`).first(); if ((await b.getAttribute("aria-pressed")) !== "true") { await b.click(); await wait(page, 600); }
    const rows = await page.locator(".slides-library li .slides-figure-name").allTextContents();
    t.ok(rows.length === 4, `slides: the library lists ${list(rows)}`);
    await page.fill("textarea.slides-source", "# Saved"); await wait(page, 900);
    const n = await page.locator(".slides-library [data-lib-insert]").count();
    for (let i = 0; i < n; i++) { await page.locator(".slides-library [data-lib-insert]").nth(i).click(); await wait(page, 1500); }
    await wait(page, 4000);
    const md = await page.locator("textarea.slides-source").inputValue(), inner = await (await page.$("iframe.slides-preview")).contentFrame();
    const bad = await inner.locator(".slide-error").allTextContents(), pictures = await inner.locator('img[src^="data:image"]').count();
    t.ok(n === 4 && pictures === 4 && !bad.length, `slides: ${n} inserted, ${pictures} drawn, errors ${list(bad)}; deck ${JSON.stringify(md)}`);
    await page.goto(`${t.base}tools/schematic-editor/`); await ready(page); await wait(page, 2000);
    const before = (await library(page)).length;
    for (const [i, x] of [0, 8, 8].entries()) {
      await page.evaluate((at) => { const d = JSON.parse(window.figureEditor.save()); d.id = "figure"; for (const k of ["elements", "ports", "junctions", "labels"]) d[k] = []; delete d.nets; delete d.annotations; delete d.groups; d.wires = [{ id: "w1", from: [at, 0], to: [at + 6, 0] }]; window.figureEditor.load(JSON.stringify(d)); }, x);
      await wait(page, 1000); await save(`unnamed schematic ${i + 1}`);
    }
    const names = (await library(page)).map((r) => r[0]);
    t.ok(names.length === before + 2 && names.includes("figure") && names.includes("figure_2"), `two unnamed schematics both stay: ${list(names)}`);
    await page.goto(`${t.base}tools/timing-diagram/`); await ready(page);
    await page.evaluate(() => localStorage.setItem("timing-diagram/source", JSON.stringify({ signal: [{ name: "B", wave: "01.0" }] }))); await page.reload(); await ready(page); await wait(page, 2000);
    await save("another unnamed timing diagram");
    const timing = (await library(page)).map((r) => r[0]).filter((n) => /^timing/.test(n));
    t.ok(timing.length === 2, `two unnamed timing diagrams both stay: ${list(timing)}`);
    t.ok(!page.errors.length, `${id}: ${page.errors.length} page errors ${page.errors.join("; ")}`);
  }, { query: ADDER })],
  80: ["A new wire does not take a deleted wire's net name (SCHFIX)", (t) => each(t, async (page, id) => {
    const app = (fn) => page.evaluate(fn), names = () => app(() => window.figureEditor.doc.groups?.wire_labels ?? {}), wires = () => app(() => window.figureEditor.doc.wires.map((w) => w.id));
    await app(() => { const d = JSON.parse(window.figureEditor.save()); for (const k of ["elements", "ports", "nets", "junctions", "labels"]) d[k] = []; d.wires = [0, 6, 12].map((y, i) => ({ id: `w${i + 1}`, from: [0, y], to: [16, y] })); d.annotations = { "schematic-editor": { wire_labels: { w1: "N", w3: "N" } } }; window.figureEditor.load(JSON.stringify(d)); });
    await wait(page, 1000);
    t.ok(JSON.stringify(await names()) === '{"w1":"N","w3":"N"}', `${id}: opened with ${JSON.stringify(await names())}`);
    const at = await app(() => { const r = document.querySelector('.fe-canvas [data-wire="w3"]').getBoundingClientRect(); return [r.left + r.width * 0.3, r.top + r.height / 2, r.width]; });
    await page.mouse.click(at[0], at[1]); await wait(page); await page.keyboard.press("Delete"); await wait(page);
    t.ok((await wires()).join() === "w1,w2", `${id}: after Delete the wires are ${await wires()}`);
    await page.keyboard.press("w"); await wait(page);
    for (const x of [0, 0.4, 0.4]) { await page.mouse.click(at[0] + at[2] * x, at[1]); await wait(page, 700); }   // the second click on one point ends the wire
    await page.keyboard.press("Escape"); await wait(page);
    t.ok((await wires()).join() === "w1,w2,w3", `${id}: after drawing the wires are ${await wires()}`);
    t.ok(JSON.stringify(await names()) === '{"w1":"N"}', `${id}: the net names are ${JSON.stringify(await names())}`);
    t.ok(!page.errors.length, `${id}: ${page.errors.length} page errors ${page.errors.join("; ")}`);
  }, { pages: EDITORS })],
  70: ["Timing Diagram: a period on a fractional step width is set, and the page still answers", (t) => one(t, "timing-diagram", async (page, id) => {
    await page.evaluate(() => localStorage.setItem("timing-diagram/source", JSON.stringify({ signal: [{ name: "A", wave: "0.1....." }] }))); await page.reload(); await ready(page);
    await page.evaluate(() => { const s = document.querySelector("[data-size=hscale]"); s.value = "1.25"; for (const e of ["input", "change"]) s.dispatchEvent(new Event(e, { bubbles: true })); }); await wait(page);
    await page.evaluate(() => { const s = document.querySelector("[data-strip=lane]"); s.value = "0"; s.dispatchEvent(new Event("change", { bubbles: true })); }); await wait(page);
    page.setDefaultTimeout(10000);   // a frozen tab fails here
    await page.locator('[data-strip="period"]').fill("0.5"); await page.keyboard.press("Enter"); await wait(page);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("timing-diagram/source")));
    t.ok(saved.signal[0].period === 0.5 && saved.config?.hscale === 2, `${id}: ${JSON.stringify(saved)}`);
  })],
  71: ["Calculate fills output lanes added with All", (t) => one(t, "workbench", async (page, id) => {
    const levels = () => page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem("timing-diagram/source") ?? '{"signal":[]}').signal.filter((x) => x?.name).map((x) => { let was = "x"; return [x.name, [...(x.wave ?? "")].map((c) => (was = c === "." ? was : c)).join("")]; })));
    const calculate = async () => { if (!(await page.locator('[data-do="calculate-timing"]').first().isVisible())) { await page.click(rail("calculate")); await wait(page); } await page.locator('[data-do="calculate-timing"]').first().click(); await wait(page, 1500); };
    const wrong = (v) => [...v.S].flatMap((s, i) => { const n = Number(v.A[i]) + Number(v.B[i]) + Number(v.Cin[i]); return s === String(n % 2) && v.Cout[i] === String(n >> 1) ? [] : [i + 1]; });
    await page.evaluate(() => localStorage.setItem("timing-diagram/source", JSON.stringify({ signal: [{ name: "A", wave: "0101" }, { name: "B", wave: "0011" }, { name: "Cin", wave: "0001" }] })));
    await page.evaluate(() => localStorage.removeItem("figure-editor/autosave")); await page.reload(); await ready(page);
    await tab(page, "timing"); await wait(page, 1000);
    await page.click("[data-signal-menu]"); await page.click(".td-signal-menu [data-add-all]"); await wait(page); await calculate();
    const a = await levels(); t.ok(a.S?.length > 0 && !wrong(a).length, `${id}: A ${a.A} B ${a.B} Cin ${a.Cin} gives S ${a.S} Cout ${a.Cout}; wrong at steps ${wrong(a)}`);
  })],
  81: ["K-map and Truth Table: retyping the input names with a pause keeps the entered cells (LOGFIX2)", async (t) => {
    await one(t, "kmap", async (page, id) => {
      const table = () => page.evaluate(() => [...document.querySelectorAll(".km-cell")].map((c) => c.textContent).join("|"));
      const names = page.locator(".km-field").first(), type = async (v) => { await names.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); }, v); await wait(page, 600); };
      await page.locator(".km-cell").nth(1).click(); await page.locator(".km-cell").nth(2).click(); await wait(page);
      const before = await table();
      await type("W"); const part = await table(); t.ok(part !== before, `${id}: a half-typed list redraws the map`); await type("W X Y");
      const after = await table();
      t.ok(before === after && !page.errors.length, `${id}: cells ${before} before retyping, ${after} after`);
    });
  }],
  83: ["Doc Generator: an outline saved to My outlines is there after a reload, starts a new document, updates it, and can be renamed, duplicated and deleted (DG2.4)", (t) => one(t, "doc-generator", async (page, id) => {
    const { hit, type, edit, tex, sections, names } = dg(page);
    await edit(); await type("title:description", "Purpose"); await type("name", "Lab report"); await hit("lib-save");
    for (const c of ["undo", "redo", "open"]) t.ok(await page.locator(`.fe-toolbar [data-cmd="${c}"]`).isVisible(), `${id}: the toolbar shows ${c}`);
    await page.reload(); await ready(page); await edit();
    t.ok((await names()).join() === "Lab report", `${id}: after a reload My outlines holds ${await names()}`);
    await edit();   // back to writing
    await page.locator('[data-fk="outline"]').click(); await page.locator('[role="option"]:visible').filter({ hasText: /^System design document$/ }).click(); await wait(page);
    t.ok(!(await tex()).includes("{Purpose}"), `${id}: a new default document has the default headings`);
    await page.locator('[data-fk="outline"]').click(); await page.locator('[role="option"]:visible').filter({ hasText: /^Lab report$/ }).click(); await wait(page);
    t.ok((await tex()).includes("{Purpose}"), `${id}: a new document from the saved outline has its headings`);
    await page.locator('textarea[data-sec="description"]').fill("Kept words."); await edit();
    const [lib] = await page.evaluate(() => window.docGenerator.session.library.list().map((e) => e.id));
    await type("title:description", "Aim"); await hit("lib-save");
    await type("title:description", "Scope"); await hit(`lib-update:${lib}`);
    const now = await sections();
    t.ok(now.includes("Aim") && !now.includes("Scope") && (await tex()).includes("Kept words."), `${id}: Update from the saved outline restores "Aim" and keeps the text`);
    await type(`lib-name:${lib}`, "Field report"); await hit(`lib-copy:${lib}`);
    const two = await names(); t.ok(two.length === 2 && two[0] === "Field report", `${id}: rename and duplicate give ${two}`);
    await hit(`lib-del:${lib}`); const left = await names(); t.ok(left.length === 1 && left[0] !== "Field report", `${id}: delete leaves ${left}`);
    t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
  })],
  84: ["Doc Generator: outline files and the project ZIP carry a custom outline to a fresh session with the same LaTeX; a hostile file is refused (DG2.5)", async (t) => {
    let file, zip, latex;
    await one(t, "doc-generator", async (page, id) => {
      const { hit, type, edit, tex, download } = dg(page);
      await edit(); await type("title:description", "Purpose"); await type("name", "Lab report"); await hit("lib-save");
      file = await download(() => page.click('[data-fk="lib-download"]'));
      const all = JSON.parse((await download(() => page.click('[data-fk="lib-all"]'))).buffer);
      t.ok(Array.isArray(all) && all.length === 1 && all[0].name === "Lab report", `${id}: Export all writes ${all.length} outline`);
      await edit(); await page.locator('textarea[data-sec="description"]').fill("Kept words."); await wait(page); latex = await tex();
      await page.click('[data-cmd="exportWindow"]'); await wait(page, 900); await page.click('[data-target="project"]'); await wait(page);
      zip = await download(() => page.click("dialog[open] .fe-xw-go"));
      t.ok(zip.name.endsWith(".zip") && zip.buffer.includes("outline.json"), `${id}: ${zip.name} holds outline.json`);
    });
    await one(t, "doc-generator", async (page, id) => {
      const { tex, edit, hit, sections } = dg(page);
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.click('[data-cmd="open"]')]);
      await chooser.setFiles({ name: zip.name, mimeType: "application/zip", buffer: zip.buffer }); await wait(page, 1200);
      t.ok((await tex()) === latex, `${id}: the project ZIP reopens with the same LaTeX`);
      await edit();
      const load = async (name, text) => { const [c] = await Promise.all([page.waitForEvent("filechooser"), page.click('[data-fk="imp-open"]')]); await c.setFiles({ name, mimeType: "application/json", buffer: Buffer.from(text) }); await wait(page); };
      await load("bad.outline.json", '{"format":"doc-outline/1","id":"__proto__","name":"x","sections":[{"id":"constructor","title":"a"}]}');
      const refused = await page.evaluate(() => [document.querySelector('[data-fk="imp-save"]'), document.querySelector(".fe-status, [data-error]")?.textContent ?? ""]);
      t.ok(!refused[0] && refused[1].length > 0, `${id}: a hostile file is refused: ${refused[1]}`);
      await load(file.name, file.buffer.toString()); await hit("imp-use");
      t.ok((await sections()).includes("Purpose"), `${id}: the outline file starts a document with its headings`);
      t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
    });
  }],
  85: ["Doc Generator: autofill outside a repeat is flagged, five levels is the limit, and special characters in titles and labels are escaped (DG2.6)", (t) => one(t, "doc-generator", async (page, id) => {
    const { hit, type, edit, tex, pick } = dg(page);
    await edit();
    await type("title:description", "A & B 50% _x # {y} \\z"); await type("flabel:title", "R&D_1"); await type("hint:description", "50% & #hint");
    const out = await tex();
    t.ok(out.includes("A \\& B 50\\% \\_x \\# \\{y\\} \\textbackslash{}z"), `${id}: the title is escaped: ${/section\{A[^\n]*/.exec(out)?.[0]}`);
    t.ok(!out.includes("#hint"), `${id}: hints stay out of the LaTeX`);
    await page.locator('[data-fk="options:description"] summary').click(); await pick("auto:description", "block-diagram");
    t.ok(await page.locator(".dg-outline .ui-err").filter({ hasText: "needs a block" }).count() === 1, `${id}: the options say the autofill needs a block`);
    t.ok(await page.locator('[data-fk="options:description"]').getByText("Needs a Block Diagram or Interface Definition.").count() === 1, `${id}: the adapter says what it reads`);
    await edit(); const badge = await page.evaluate(() => document.querySelector('textarea[data-sec="description"]').closest(".dg-sec").querySelector(".dg-badge").textContent);
    t.ok(badge === "Needs a block", `${id}: the section is marked "${badge}"`);
    await edit();
    let key = "description";
    for (let i = 0; i < 4; i++) { await hit(`addsub:${key}`); key = await page.evaluate((k) => [...document.querySelectorAll('[data-fk^="title:"]')].map((e) => e.dataset.fk.slice(6)).find((x) => x.startsWith(k + "/") && x.split("/").length === k.split("/").length + 1), key); }
    t.ok(key.split("/").length === 5 && await page.locator(`[data-fk="addsub:${key}"]`).isDisabled(), `${id}: at level ${key.split("/").length} Add subsection is off`);
    t.ok((await tex()).includes("\\subparagraph{"), `${id}: level five is a subparagraph`);
    t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
  })],
  91: ["Timing Diagram page: rail panes hold the look controls, no splitter, and a width typed there redraws and a text size survives a reload (SHELL2.9)", (t) => one(t, "timing-diagram", async (page, id) => {
    await fillIn(page, id);
    const bar = await read(page, () => [...__t.bar().querySelectorAll("[data-view], .td-frames")].map((e) => e.dataset.view ?? "frames"));
    t.ok(["diagram", "source", "frames"].every((k) => bar.includes(k)), `${id}: the toolbar holds ${bar.join(", ")}`);
    t.ok(await page.locator("[data-look-split]:visible").count() === 0, `${id}: no look splitter`);
    const open = async (key) => { const b = page.locator(`${rail(key)}:visible`).first(); if ((await b.getAttribute("aria-pressed")) !== "true") { await b.click(); await wait(page, 600); } };
    for (const [key, sel] of [["appearance", '.fe-left [data-size="w"]'], ["slide", '.fe-left [data-do="fit-slide"]'], ["about", ".fe-left .td-credit"]]) { await open(key); t.ok(await page.locator(sel).first().isVisible(), `${id}: the ${key} pane shows ${sel}`); }
    await open("appearance");
    const width = () => page.evaluate(() => Math.round(Number(document.querySelector(".td-drawing svg").getAttribute("width"))));
    const box = page.locator('.fe-left [data-size="w"]'); await box.fill("900"); await box.press("Tab"); await wait(page, 1200);
    const made = await width(); t.ok(made === 900, `${id}: width 900 typed, drawing is ${made} wide`);
    const name = page.locator('.fe-left [data-look="signalNameSize"]'); await name.fill("20"); await name.press("Tab"); await wait(page);
    await page.reload(); await ready(page); await wait(page, 800);
    const kept = await page.evaluate(() => document.querySelector('.fe-left [data-look="signalNameSize"]').value);
    t.ok(kept === "20", `${id}: after a reload the signal name size is ${kept}`);   // width follows the window again; text sizes are kept
    t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
  })],
  92: ["Requirements page: Results pane, data-only Export, Open reads the JSON back, and Ctrl+Z undoes (SHELL2.10)", async (t) => {
    const words = "The amplifier runs from a battery.";
    const has = (page) => page.evaluate((w) => [...document.querySelectorAll("main *")].some((e) => !e.children.length && String(e.value ?? e.textContent).includes(w)), words);
    let json;
    await one(t, "requirements", async (page, id) => {
      await fillIn(page, id);
      t.ok(await page.locator(".fe-left .rq-results").isVisible(), `${id}: the Results pane is open on a first visit`);
      await page.locator('.fe-toolbar [data-cmd="exportWindow"]:visible').first().click(); await page.waitForSelector(".fe-xw[open] .fe-xw-pick", { timeout: 20000 });
      const files = await page.evaluate(() => [...document.querySelectorAll(".fe-xw-pick")].map((e) => e.textContent.trim()));
      t.ok(files.length === 3 && !files.some((f) => /svg|png|pdf/i.test(f)), `${id}: Export lists ${files.join(" | ")}`);
      for (const box of await page.locator('.fe-xw input[type="checkbox"][data-item]').all()) await box.setChecked(/json/i.test(await box.getAttribute("data-item")));
      const [d] = await Promise.all([page.waitForEvent("download"), page.click(".fe-xw-go")]);
      json = { name: d.suggestedFilename(), buffer: fs.readFileSync(await d.path()) };
      t.ok(json.name.endsWith(".json") && json.buffer.toString().includes(words), `${id}: ${json.name} holds the sentence`);
      await page.keyboard.press("Escape"); await wait(page);
      await page.locator('.fe-toolbar [data-cmd="undo"]:visible, .fe-rail [data-cmd="undo"]:visible').first().click(); await wait(page);
      t.ok(!(await has(page)), `${id}: Undo takes the sentence out`);
      t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
    });
    if (!json) return;
    await one(t, "requirements", async (page, id) => {
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator('[data-cmd="open"]:visible').first().click()]);
      await chooser.setFiles({ name: json.name, mimeType: "application/json", buffer: json.buffer }); await wait(page, 1200);
      t.ok(await has(page), `${id}: Open reads the sentence back`);
      t.ok(!page.errors.length, `${id}: no page errors${page.errors.length ? ": " + page.errors[0] : ""}`);
    });
  }],
};
Object.assign(checks, mergedChecks({ ADDER, OWN, fillIn, each, one, read, wait, rail, list, diagrams }));
Object.assign(checks, tm5Checks({ one, wait, rail }));
