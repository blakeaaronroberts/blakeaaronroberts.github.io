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

Deno.test("EX1C: the log, the waveforms and the stimulus grid each carry the shared Copy and Export controls", () => withDom(async (root) => {
  const tool = await mount(root, { embedded: true, links: true, dock: "host" });
  load(tool);
  const groups = [root, ...tool.panes().map((p) => p.element)].flatMap((n) => n.querySelectorAll(".fe-output-actions"));
  assertEquals(groups.map((g) => g.getAttribute("aria-label")).sort(), ["Simulation log copy and export", "Stimulus grid copy and export", "Waveforms copy and export"]);
  for (const g of groups) {
    const buttons = g.querySelectorAll("button");
    assert(buttons.some((b) => b.classList.contains("fe-output-icon") && ["latex", "markdown"].includes(b.dataset.outputFormat)), "a Copy button");
    assert(buttons.some((b) => b.getAttribute("aria-label") === "Export output"), "an Export menu");
    assertEquals(g.querySelectorAll("[data-output-format]").map((b) => b.dataset.outputFormat).filter((k) => k === "svg" || k === "png"), ["svg", "png"]);
    assert(buttons.every((b) => b.type === "button"), "real buttons, reachable by keyboard");
  }
  const wave = groups.find((g) => g.getAttribute("aria-label").startsWith("Waveforms"));
  assert(wave.previousElementSibling?.classList.contains("sim-wavebody"), "under the signal list and drawing, not in their flex row");
  tool.destroy();
}));

Deno.test("EX1C: every output resolves LaTeX, Markdown and SVG for the stage on show, and follows a step and an edit", () => withDom(async (root) => {
  const had = Object.getOwnPropertyDescriptor(globalThis, "getComputedStyle");
  Object.defineProperty(globalThis, "getComputedStyle", { configurable: true, value: () => ({ getPropertyValue: () => "#123456", position: "relative" }) });
  try {
    const tool = await mount(root, { embedded: true, links: true });
    const empty = tool.pane.outputs;
    for (const [name, f] of Object.entries(empty)) if (name !== "grid") assertEquals(f.latex(), null, `${name}: nothing to copy before a circuit`);
    load(tool);
    const { log, wave, grid } = tool.pane.outputs;
    for (const [name, f] of Object.entries({ log, wave, grid })) {
      for (const k of ["latex", "markdown", "svg"]) assert(typeof f[k]() === "string" && f[k]().length, `${name} ${k}`);
      assert(f.svg().startsWith("<svg") && f.svg().includes("#123456") && !f.svg().includes("var("), `${name}: resolved colours`);
      assertEquals(typeof f.png, "function", `${name}: PNG offered`);
    }
    assertEquals(wave.latex(), "\\includegraphics{waveforms}\n");
    const before = wave.svg();
    tool.pane.command("step"); tool.pane.command("step");
    assert(wave.svg() !== before, "the waveform export moves its cursor with the playhead");
    const md = grid.markdown();
    tool.pane.setScenario({ ...tool.pane.scenario, steps: [...tool.pane.scenario.steps, { label: "added", duration: 1, values: {} }] });
    assert(grid.markdown() !== md && grid.markdown().includes("added"), "the grid copy follows an edit");
    tool.destroy();
  } finally { if (had) Object.defineProperty(globalThis, "getComputedStyle", had); else delete globalThis.getComputedStyle; }
}));

Deno.test("meta lists the options the dock contract uses", () => {
  assert(meta.options.includes("dock") && meta.options.includes("links"));
});
