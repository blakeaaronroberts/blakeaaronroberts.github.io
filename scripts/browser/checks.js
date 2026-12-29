// The 29 checks Blake approved on 2026-12-29 (docs/batches/STAB1-checks.md). Each is run(t); it reports with t.ok(pass, message) or t.skip(message).
// A check asserts what the list says, not what the code does today: a failure here is a finding, not a reason to loosen the check.
import fs from "node:fs";
import path from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { PAGES, open, ready, tab } from "./lib.js";

const ADDER = "?open=examples/full-adder-levels.json";
const EDITORS = [["workbench", "tools/workbench/" + ADDER], ["schematic-editor", "tools/schematic-editor/" + ADDER]];
const wait = (page, ms = 400) => page.waitForTimeout(ms);
const rail = (key) => `.fe-rail [data-pane="${key}"]`;
const fly = (key) => `.fe-left [data-fly="${key}"]`;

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
const OWN = { fsm: ["states", "machine", "options", "encoding", "tables", "equations", "output"], timing: ["timing-controls"], sim: ["sim-stimulus", "sim-state", "sim-breakpoints"], blocks: ["symbols"], figure: ["elements", "backdrop"], slide: ["slides", "insert", "figures"] };

export const checks = {
  1: ["Pane docked left: rail visible on the right", (t) => dock(t, "left")],
  2: ["Pane docked right: rail visible on the left", (t) => dock(t, "right")],
  3: ["Selection pane docks right by default", (t) => one(t, "workbench", async (page, id) => {
    await page.click(rail("selection")); await wait(page);
    // The Selection pane is the properties column (.fe-right), not the flyout the other panes share.
    const s = await read(page, () => { const p = document.querySelector(".fe-right"), r = document.querySelector(".fe-rail"), a = __t.box(p), b = __t.box(r); return { seen: __t.seen(p), pane: a, rail: b, over: __t.seen(r) && Math.min(a.r, b.r) - Math.max(a.x, b.x) > 2 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 2, width: innerWidth }; });
    t.ok(s.seen && s.pane.x > s.width / 2, `${id}: selection pane at ${px(s.pane)} of ${s.width}`);
    t.ok(!s.over, `${id}: rail (${px(s.rail)}) and selection pane do not overlap`);
  }, { query: ADDER })],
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
    const c = await page.locator("svg.fe-canvas").boundingBox(), count = () => page.evaluate(() => ({ blocks: window.blockDiagram.doc.blocks.length, drawn: document.querySelectorAll("svg.fe-canvas .bd-block").length, arrows: window.blockDiagram.doc.edges.length }));
    await page.click(rail("symbols")); await wait(page);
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
};
