// SHELL2.14: the Workbench's module tabs. Each listed module mounts whole on the DOM stand-in with its chrome, its panes dock
// into the host's flyout under the module's view, and the views switch without one losing another. The same through a real
// browser, every tab and a restored tab, is the wbtabs scenario (test/browser).
import { MODULES, slideStorage } from "../src/modules.js";
import { kindOf } from "../src/domains.js";
import { SECTIONS } from "../src/tabs.js";
import { dockPanes, showPanes } from "../../schematic-editor/src/hosted.js";
import { fakeEnv } from "../../shared/test/shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const KEYS = ["requirements", "interface", "blocks", "document", "solver", "numbers", "slide"];   // BUG25: Interface and Block Diagram are tabs; BUG24b: the Slide tab is the Slides tool

Deno.test("the module tabs: each has a section, and Requirements and Doc Generator are real", () => {
  assert(MODULES.map((m) => m.key).join() === KEYS.join(), MODULES.map((m) => m.key).join());
  for (const k of KEYS) assert(SECTIONS.some(([s]) => s === k), `no section ${k}`);
  assert(kindOf("requirements") === "real", "requirements is still a placeholder");
});

/** Stand-in globals for the modules' pages; returns what puts the real ones back. */
function page() {
  const { win, doc } = fakeEnv(), kept = new Map();
  doc.head = doc.createElement("head");
  doc.documentElement = doc.createElement("html");
  doc.querySelector = (s) => doc.body.querySelector(s);
  doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);
  doc.getElementById = () => null;
  const make = doc.createElement;
  doc.createTextNode = (t) => Object.assign(make("#text"), { textContent: t });
  doc.createElement = (tag) => {
    const node = make(tag);
    node.classList.toggle = (name, on) => node.classList[on ?? !node.classList.contains(name) ? "add" : "remove"](name);
    node.click = () => node.fire("click");
    if (tag === "select") {   // a select with nothing chosen shows its first option
      let chosen = null;
      Object.defineProperty(node, "value", { get: () => chosen ?? ((o) => o?.value ?? o?.attrs.value)(node.querySelector("option")) ?? "", set: (v) => { chosen = String(v); } });
    }
    return Object.assign(node, ["input", "textarea"].includes(tag) ? { value: "" } : {});
  };
  win.MathJax = { typesetPromise: async () => {}, typesetClear() {}, startup: { promise: Promise.resolve() } };
  win.location = { search: "", href: "http://x/tools/workbench/", pathname: "/tools/workbench/", origin: "http://x" };
  win.innerWidth = 1280;
  const stubs = {
    document: doc, window: win, location: win.location,
    localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) },
    MutationObserver: class { observe() {} disconnect() {} }, ResizeObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: (f) => { f(); return 0; }, MathJax: win.MathJax,
    fetch: async (url) => { const text = await Deno.readTextFile(new URL(url)); return { ok: true, json: async () => JSON.parse(text), text: async () => text }; },
  };
  const had = Object.keys(stubs).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  for (const [k, value] of Object.entries(stubs)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  return { doc, win, restore: () => { for (const [k, d] of had) d ? Object.defineProperty(globalThis, k, d) : delete globalThis[k]; } };
}

Deno.test({ name: "every module tab mounts with its chrome, docks its panes, and switching shows only its own", sanitizeOps: false, sanitizeResources: false, fn: async () => {
  const { doc, restore } = page();
  const tools = [];
  try {
    const host = doc.createElement("div"), left = doc.createElement("div"), stack = doc.createElement("div");
    left.innerHTML = '<details class="fe-pane fe-warnings"><summary>Warnings</summary></details>';
    host.append(left, stack); doc.body.append(host);
    const docked = {}, adopted = [];
    for (const m of MODULES.filter((x) => !["document", "blocks", "slide"].includes(x.key))) {   // BUG13: the Doc Generator, the Block Diagram editor and the Slides tool are checked in a browser, not in this stand-in
      const el = doc.createElement("div"); stack.append(el);
      const tool = await m.mount(el, { embedded: true, links: true, storage: `figure-editor/${m.store}/` });
      tools.push(tool);
      const panes = typeof tool.panes === "function" ? tool.panes() : tool.panes;
      docked[m.key] = dockPanes(left, m.key, panes, { adopt: (p) => adopted.push(p), borrow: true });
      assert(docked[m.key].length >= 1, `${m.key} docked no pane`);
      assert(docked[m.key].every((p) => p.parent === left && p.dataset.views === m.key), `${m.key} pane not in the flyout`);
      assert(docked[m.key].some((p) => p.children.length > 1), `${m.key} pane came without its content`);
    }
    assert(adopted.length === Object.values(docked).flat().length, "a docked pane was not handed to the rail");
    assert(left.children.at(-1).classList.contains("fe-warnings"), "Warnings stays last");
    const own = doc.createElement("div"); own.className = "fe-modsec";
    const inner = doc.createElement("div"); inner.dataset.views = "form"; own.append(inner); host.append(own);
    const DOCKED = KEYS.filter((k) => k !== "document" && k !== "blocks" && k !== "slide");
    for (const view of [...DOCKED, ...DOCKED].concat(DOCKED[1])) {
      showPanes(host, view);
      for (const k of DOCKED) assert(docked[k].every((p) => p.hidden === (k !== view)), `on ${view}, ${k} panes hidden wrong`);
      assert(!inner.hidden, "a tool's own pane was hidden by the host");
    }
    showPanes(host, ["numbers", "solver"]);   // a split view shows both
    for (const k of DOCKED) assert(docked[k].every((p) => p.hidden === (k !== "numbers" && k !== "solver")), `split, ${k} panes hidden wrong`);
    for (const t of tools.splice(0)) t.destroy();
  } finally { for (const t of tools) t.destroy?.(); restore(); }
} });

Deno.test("BUG24b: the Slide tab is the Slides tool, and its saved work lives under the Workbench prefix", () => {
  assert(MODULES.some((m) => m.key === "slide" && m.store === "slides"), "no slide module");
  const s = slideStorage("figure-editor/slides/");
  assert(s.draft === "figure-editor/slides/draft-v1", s.draft);
  assert(s.edit.storage === "figure-editor/slides/edit/figure-editor/" && s.edit.timingStorage === "figure-editor/slides/edit/timing-diagram/", JSON.stringify(s));
  assert(slideStorage(undefined) === undefined, "no prefix, no storage");
  assert(slideStorage({ draft: "d" }).draft === "d", "an object passes through");
});

Deno.test("BUG26: the Interface tool reads the host-prefixed diagram; the Slide tab is fed the circuit", async () => {
  const { sourceStorageFor, feedSlides } = await import("../src/modules.js");
  assert(sourceStorageFor("figure-editor/interface-definition/") === "figure-editor/block-diagram/source", sourceStorageFor("figure-editor/interface-definition/"));
  assert(sourceStorageFor(undefined) === undefined, "no prefix, default key");
  const got = [];
  const tool = { app: { attach: async (n, c) => { got.push([n, c]); } } };
  assert(await feedSlides(tool, { name: "ckt", circuit: "{}", timing: '{"signal":[]}' }), "not fed");
  assert(got.length === 2 && got[0][0] === "ckt.json", JSON.stringify(got));
  got.length = 0;
  await feedSlides(tool, { name: "ckt", circuit: "{}", timing: '{"x":1}' });
  assert(got.length === 1, "non-WaveDrom timing was attached");
  assert(!(await feedSlides({}, { name: "a", circuit: "{}" })), "a tool without attach");
});

Deno.test("TM6: the Slides feed gets the stored WaveDrom text, nested groups included", async () => {
  const { feedSlides } = await import("../src/modules.js");
  const got = [];
  const tool = { app: { attach: async (n, c) => { got.push(c); } } };
  const wave = '{"signal":[["bus",{"name":"a","wave":"01"}],{"name":"clk","wave":"p."}]}';
  await feedSlides(tool, { name: "c", circuit: "{}", timing: wave });
  assert(got.length === 2 && got[1] === wave, "WaveDrom text was not attached");
});

Deno.test("BUG35b: a re-fed Slide gets each change under the same name", async () => {
  const { feedSlides } = await import("../src/modules.js");
  const got = [];
  const tool = { app: { attach: async (n, c) => { got.push([n, c]); } } };
  await feedSlides(tool, { name: "c", circuit: '{"a":1}' });
  await feedSlides(tool, { name: "c", circuit: '{"a":2}' });
  assert(got.length === 2 && got[0][0] === got[1][0] && got[1][1] === '{"a":2}', JSON.stringify(got));
});

Deno.test("BUG35b: the Doc Generator reads the host-prefixed sources and refreshes only when they changed", async () => {
  const { prefixedStorage, mountDocgen } = await import("../src/modules.js");
  const mem = new Map([["figure-editor/requirements/requirements", "R1"], ["requirements/requirements", "bare"]]);
  const base = () => ({ getItem: (k) => mem.get(k) ?? null });
  const src = prefixedStorage("figure-editor/doc-generator/", base);
  assert(src.getItem("requirements/requirements") === "R1", "prefix not applied");
  assert(prefixedStorage(undefined, base).getItem("requirements/requirements") === "bare", "no prefix: bare key");
  let refreshed = 0, given;
  const tool = await mountDocgen({}, { storage: "figure-editor/doc-generator/" }, async (_, o) => { given = o; return { session: { refreshSources: () => refreshed++ } }; }, base);
  assert(given.chrome && given.sourceStorage.getItem("requirements/requirements") === "R1", "source storage not passed");
  assert(tool.follow() === false && refreshed === 0, "unchanged: no refresh");
  mem.set("figure-editor/block-diagram/source", "B1");
  assert(tool.follow() === true && refreshed === 1, "a changed source refreshes");
  assert(tool.follow() === false && refreshed === 1, "refreshes once per change");
});
