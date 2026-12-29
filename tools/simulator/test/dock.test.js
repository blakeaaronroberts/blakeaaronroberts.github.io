// SHELL2.13: the dock contract (a host takes the panes) and the disconnected embed, on the DOM stand-in.
import { element, fakeDocument } from "../../shared/test/shell-dom.js";
import { mount, meta } from "../src/index.js";
import { assert, assertEquals, circuit } from "./fixtures.js";

async function withDom(fn) {
  const doc = fakeDocument(), keys = [], m = new Map();
  const note = (k) => (keys.push(k), k);
  doc.defaultView = { addEventListener() {}, removeEventListener() {} };
  const create = doc.createElement;   // the stand-in has no removeAttribute
  doc.createElement = (t) => { const n = create(t); n.removeAttribute = (k) => { delete n.attrs[k]; }; return n; };
  doc.createTextNode = (t) => { const n = element("#text", doc); n.textContent = t; return n; };
  doc.createDocumentFragment = () => element("#fragment", doc);
  const fakes = {
    document: doc, HTMLInputElement: class {},
    localStorage: { getItem: (k) => m.get(note(k)) ?? null, setItem: (k, v) => { m.set(note(k), String(v)); }, removeItem: (k) => { m.delete(note(k)); } },
  };
  const real = Object.keys(fakes).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  for (const [k, value] of Object.entries(fakes)) Object.defineProperty(globalThis, k, { configurable: true, value });
  try { return await fn(element("div", doc), keys); }
  finally { for (const [k, d] of real) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
}
const load = (tool) => tool.load("circuit", JSON.stringify(circuit("d_flipflop")));

Deno.test("by default the pane draws its own stimulus column and offers no panes", () => withDom(async (root) => {
  const tool = await mount(root, { embedded: true, links: true });
  load(tool);
  assertEquals(tool.panes(), []);
  assert(root.querySelector(".sim-stim"), "own column");
  tool.destroy();
}));

Deno.test("dock host: the panes go to the host, in the shared pane classes, with no shell", () => withDom(async (root) => {
  const tool = await mount(root, { embedded: true, links: true, dock: "host" });
  load(tool);
  const panes = tool.panes();
  assertEquals(panes.map((p) => [p.id, p.title]), [["sim-stimulus", "Stimulus"], ["sim-state", "Start state and forces"], ["sim-breakpoints", "Breakpoints"]]);
  for (const p of panes) {
    assert(p.element.tagName === "details" && p.element.matches(".fe-pane.sim-pane"), p.id);
    assertEquals([p.element.dataset.pane, p.element.dataset.title], [p.id, p.title]);
    assert(!root.contains(p.element), `${p.id} is the host's to place`);
  }
  assert(panes[0].element.querySelector(".sim-grid"), "the grid is in the Stimulus pane");
  assert(panes[2].element.querySelector(".sim-bprow"), "breakpoints are drawn");
  assertEquals([root.querySelector(".sim-stim"), root.querySelector(".fe"), root.querySelector(".fe-toolbar"), root.querySelector(".fe-rail")], [null, null, null, null]);
  const host = element("div", root.ownerDocument);
  host.append(...panes.map((p) => p.element));
  tool.destroy();
  assertEquals(host.children.length, 0, "destroy takes the panes back from the host");
}));

Deno.test("embed: no link out, no trace handoff, only embed/ storage keys", () => withDom(async (root, keys) => {
  let sent = 0;
  const tool = await mount(root, { embedded: true, storage: "simulator/", dock: "host", sendToTiming: () => { sent++; }, examples: [{ name: "x", url: "x.json" }] });
  load(tool);
  tool.pane.setScenario(tool.pane.scenario);
  const all = [root, ...tool.panes().map((p) => p.element)];
  for (const n of all) assertEquals([n.querySelectorAll("a[href]").length, n.querySelector("[data-leaves]")], [0, null]);
  assertEquals(root.querySelector('[data-sim="send-timing"]'), null);
  assert(keys.length, "it did use storage");
  assertEquals(keys.filter((k) => !k.startsWith("embed/")), []);
  assertEquals(sent, 0);
  tool.destroy();
}));

Deno.test("the Workbench (links: true) keeps its keys, no Send button", () => withDom(async (root, keys) => {
  const tool = await mount(root, { embedded: true, links: true, storage: "simulator/", sendToTiming: () => {} });
  load(tool);
  assertEquals(root.querySelector('[data-sim="send-timing"]'), null, "no button");
  assert(keys.some((k) => k.startsWith("simulator/")));
  tool.destroy();
}));

Deno.test("meta lists the options the dock contract uses", () => {
  assert(meta.options.includes("dock") && meta.options.includes("links"));
});

// STAB2, check 22: the first example must really load, not only be selected.
const exampleUrl = (f) => new URL(`../examples/${f}`, import.meta.url).href;
const EXAMPLES = ["half_adder", "mux_2to1"].map((n) => ({ name: n, id: n, url: exampleUrl(`${n}.json`), scenario: exampleUrl(`${n}.scenario.json`) }));
const fileText = (url) => Deno.readTextFile(new URL(url));
async function withFetch(read, fn) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => { const text = await read(url); return { ok: true, text: async () => text }; };
  try { return await fn(); } finally { globalThis.fetch = real; }
}
async function until(done) { for (let i = 0; i < 200 && !done(); i++) await new Promise((r) => setTimeout(r, 5)); }

Deno.test("standalone: opens with the first example loaded and its scenario ready to run", () => withDom((root) => withFetch(fileText, async () => {
  const tool = await mount(root, { examples: EXAMPLES });
  await until(() => tool.pane.trace);
  assertEquals(tool.pane.scenario?.circuit, "half_adder");
  assertEquals(tool.pane.scenario.steps.length, 4);
  assert(tool.pane.playback?.atStart && tool.pane.playback.length > 0, "a run is ready");
  tool.command("step");
  assertEquals(tool.pane.playback.index, 0);
  tool.destroy();
})));

Deno.test("standalone: opening keeps a saved scenario of the first example", () => withDom((root) => withFetch(fileText, async () => {
  const saved = JSON.parse(await fileText(EXAMPLES[0].scenario));
  saved.steps = saved.steps.slice(0, 2);
  localStorage.setItem("simulator/scenario/half_adder", JSON.stringify(saved));
  const tool = await mount(root, { examples: EXAMPLES, storage: "simulator/" });
  await until(() => tool.pane.trace);
  assertEquals(tool.pane.scenario.steps.length, 2);
  tool.destroy();
})));

Deno.test("standalone: a circuit loaded while the first example is on its way is kept", () => withDom((root) => {
  let release; const gate = new Promise((r) => { release = r; });
  return withFetch(async (url) => { await gate; return fileText(url); }, async () => {
    const tool = await mount(root, { examples: EXAMPLES });
    load(tool);
    release();
    await new Promise((r) => setTimeout(r, 100));
    assertEquals(tool.pane.scenario.circuit, circuit("d_flipflop").id);
    tool.destroy();
  });
}));
