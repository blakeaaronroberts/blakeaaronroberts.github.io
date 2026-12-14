// BUG4, "One Workbench": no domain or mode controls, split view keeps both modules' side panes, more split layouts, and the
// Number systems and embed code buttons work.
import * as domains from "../src/domains.js";
import { shell } from "../src/index.js";
import { embedPanel, LAYOUT_PAIRS, layoutPresets, numberPanel } from "../src/menus.js";
import { SECTIONS } from "../src/tabs.js";
import { railPanes } from "../../shared/src/editor/shell/rail.js";
import { lifetime } from "../../shared/src/editor/lifetime.js";
import { fakeEnv } from "../../shared/test/shell-dom.js";

const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m ?? ""}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const REAL = SECTIONS.map(([k]) => k).filter((k) => domains.kindOf(k) === "real");
const tg = new Proxy({}, { get: () => "" });
const read = (p) => Deno.readTextFile(new URL(p, import.meta.url));

Deno.test("one Workbench: every real tab, FSM among them; no domain, mode or Open in FSM Editor controls", async () => {
  eq([...shell(tg).matchAll(/data-tab="(\w+)"/g)].map((m) => m[1]), REAL, "tabs");
  assert(REAL.includes("fsm") && REAL.includes("function") && REAL.includes("blocks"), "no tool is hidden");
  assert(!REAL.includes("machine"), "one state machine tool: the FSM Editor");
  for (const gone of ["DOMAINS", "tabsFor", "modeOptions", "switchOptions", "chooseDomain"]) assert(!(gone in domains), `${gone} is gone`);
  const src = await read("../src/index.js");
  for (const gone of ["domainControl", "modeControl", "openInFsm", "fe-domain", "fe-mode"]) assert(!src.includes(gone), `index.js still has ${gone}`);
  const css = await read("../../schematic-editor/editor.css");
  assert(!/\.fe-(domain|mode)s?\b/.test(css), "no styles for the removed controls");
});

/** The tab bar the menus lay themselves on. */
function bar() {
  const { doc, win } = fakeEnv();
  const host = doc.createElement("div");
  host.innerHTML = `<div class="fe"><div class="fe-toolbar"><button type="button" data-numbers aria-expanded="false">0x</button></div><div class="fe-tabs">`
    + REAL.map((k, i) => `<button type="button" data-tab="${k}" aria-selected="${i === 0}">${SECTIONS.find(([s]) => s === k)[1]}</button>`).join("")
    + `</div><div class="fe-tabs-end"></div></div>`;
  doc.body.append(host);
  const had = ["document", "window"].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  Object.defineProperty(globalThis, "document", { value: doc, configurable: true, writable: true });
  Object.defineProperty(globalThis, "window", { value: win, configurable: true, writable: true });
  const restore = () => { for (const [k, d] of had) d ? Object.defineProperty(globalThis, k, d) : delete globalThis[k]; };
  return { host, restore };
}

Deno.test("tab bar: Split only, no Draw or Analyze; its menu offers several layouts and runs one", async () => {
  const { host, restore } = bar();
  const had = globalThis.innerWidth;
  globalThis.innerWidth = 1280; globalThis.innerHeight = 800;
  try {
    const ran = [], life = lifetime();
    layoutPresets(host, { command: (...a) => { ran.push(a.join(" ")); } }, life);
    eq(host.querySelector(".fe-layouts").querySelectorAll("button").map((b) => b.textContent), ["Split"], "buttons");
    assert(LAYOUT_PAIRS.length >= 7, `layouts: ${LAYOUT_PAIRS.length}`);
    for (const pair of LAYOUT_PAIRS) assert(pair.length === 2 && pair.every((k) => REAL.includes(k)), `pair ${pair}`);
    const split = host.querySelector("[data-split-menu]");
    split.getBoundingClientRect = () => ({ left: 0, top: 0, bottom: 0, right: 0 });
    const make = host.ownerDocument.createElement;
    host.ownerDocument.createElement = (t) => Object.assign(make(t), { getBoundingClientRect: () => ({ width: 1, height: 1 }) });
    split.fire("click");
    const items = host.querySelector(".fe-sec-menu").querySelectorAll("button");
    const wanted = items.find((b) => b.textContent === "Schematic Editor + Simulator");
    assert(wanted, items.map((b) => b.textContent).join("|"));
    wanted.fire("click");
    await new Promise((r) => setTimeout(r, 0));
    eq(ran, ["viewfigure", "openbeside sim"], "commands");
    life.dispose();
  } finally { globalThis.innerWidth = had; restore(); }
});

Deno.test("split view: the rail lists the panes of both modules, the second one's marked as next", () => {
  const panes = [
    { key: "elements", views: ["figure"] }, { key: "timing", views: ["timing"] }, { key: "frames", views: ["figure", "timing"] },
    { key: "inputs", views: ["solver"] }, { key: "warnings", views: null, present: true },
  ];
  const keys = (views) => railPanes(panes, views).map((p) => p.key);
  eq(keys("figure"), ["elements", "frames", "warnings"], "one module, as before");
  eq(keys(["figure", "timing"]), ["elements", "frames", "timing", "warnings"], "both");
  eq(keys(["timing", "figure"]), ["timing", "frames", "elements", "warnings"], "the module in view first");
  eq(railPanes(panes, ["figure", "timing"]).filter((p) => p.next).map((p) => p.key), ["timing"], "the second module starts here");
  eq(keys(["slide"]), [], "no panes, no rail");
});

Deno.test("Number systems button: the panel opens and closes, and it is styled as a side panel", async () => {
  const { host, restore } = bar();
  try {
    numberPanel(host);
    const button = host.querySelector("[data-numbers]"), panel = host.querySelector(".fe-numbers");
    assert(panel.hidden, "closed at first");
    button.fire("click");
    assert(!panel.hidden && button.getAttribute("aria-expanded") === "true", "opens");
    button.fire("click");
    assert(panel.hidden, "closes");
  } finally { restore(); }
  const css = await read("../../schematic-editor/editor.css");
  assert(/\.fe-numbers \{[^}]*position: fixed/.test(css) && /\.fe-numbers\[hidden\] \{ display: none; \}/.test(css), "side panel styles");
});

Deno.test("Get embed code: the code opens in a panel outside the tab bar, with the tab in view", async () => {
  const { host, restore } = bar();
  const hadLocation = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", { value: { href: "https://example.org/tools/workbench/?domain=digital#x" }, configurable: true });
  globalThis.innerWidth = 1280; globalThis.innerHeight = 800;
  try {
    const make = host.ownerDocument.createElement;
    host.ownerDocument.createElement = (t) => Object.assign(make(t), { select() {}, getBoundingClientRect: () => ({ width: 300, height: 100, left: 0, right: 0, top: 0, bottom: 32 }) });
    embedPanel(host, lifetime());
    const button = host.querySelector(".fe-embedcode-btn"), pop = host.querySelector(".fe-embedcode-pop");
    assert(button.closest(".fe-tabs-end"), "button in the tab bar");
    assert(pop.hidden && !pop.closest(".fe-tabs-end"), "the panel is not squeezed into the bar");
    button.fire("click");
    await new Promise((r) => setTimeout(r, 10));
    const text = host.querySelector(".fe-embedcode-text").value;
    assert(!pop.hidden && text.includes('src="https://example.org/tools/workbench/?view=figure&amp;embed"') && text.includes('title="Workbench"'), text);
    button.fire("click");
    assert(pop.hidden, "a second click closes");
  } finally { if (hadLocation) Object.defineProperty(globalThis, "location", hadLocation); else delete globalThis.location; restore(); }
  const css = await read("../../schematic-editor/editor.css");
  assert(/\.fe-embedcode-pop \{[^}]*position: fixed/.test(css) && /\.fe-embedcode-pop\[hidden\] \{ display: none; \}/.test(css), "panel styles");
});

const memory = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

Deno.test("work saved in the old Systems Workbench is carried over once, keeping what it replaces", () => {
  const KEY = "figure-editor/block-diagram/source", OLD = "figure-editor/system/block-diagram/source";
  const m = memory({ [KEY]: "A", [OLD]: "B" });
  assert(domains.adoptSystemDiagram(m), "adopted");
  eq([m.getItem(KEY), m.getItem(OLD), m.getItem(`${KEY}.before-one-workbench`)], ["B", "B", "A"], "nothing lost");
  m.setItem(KEY, "C");
  assert(!domains.adoptSystemDiagram(m) && m.getItem(KEY) === "C", "only once");
  assert(!domains.adoptSystemDiagram(memory({ [KEY]: "A" })), "nothing saved there");
  assert(!domains.adoptSystemDiagram({ getItem() { throw new Error("blocked"); } }), "blocked storage");
});

Deno.test("old links: ?domain= only picks an embed's old saved work", () => {
  eq(["?domain=system&embed", "?domain=digital&mode=seq", "?domain=nope", "?embed"].map(domains.legacyDomain), ["system", "digital", null, null]);
  eq(domains.storageFor("system", true), "embed/figure-editor/system/");
  eq(domains.storageFor(null, true), "embed/figure-editor/");
});
