// SHELL2.7: each drawing tool mounted with embedded: true has no link out, no hand-off and no storage key outside embed/.
import { page } from "./editor-page.js";
import { mount as blocks } from "../../block-diagram/src/index.js";
import { mount as iface } from "../../interface-definition/src/index.js";
import { mount as fsm } from "../../fsm-editor/src/index.js";
import { createOutputPane } from "../../fsm-editor/src/output.js";
import { fromFsm } from "../../fsm-editor/src/doc.js";
import { pageShell, dockShell } from "../../timing/src/shell.js";
import { take, stash } from "../src/handoff.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

/** A storage that records every key read or written. */
function spy() {
  const keys = [], m = new Map();
  const note = (k) => { keys.push(k); return k; };
  return { keys, getItem: (k) => m.get(note(k)) ?? null, setItem: (k, v) => { m.set(note(k), String(v)); }, removeItem: (k) => { m.delete(note(k)); } };
}


for (const [name, mount] of [["Block Diagram", blocks], ["Interface", iface], ["FSM", fsm]]) {
  Deno.test(`${name}: embedded has no link out and keeps only embed/ keys`, async () => {
    const p = page(), store = spy();
    p.env.win.localStorage = store;
    const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: store });
    try {
      const tool = await mount(p.root, { embedded: true, storage: "x/" });
      eq(p.root.querySelectorAll("a[href]").filter((a) => !a.getAttribute("href").startsWith("#")).length, 0);
      eq(p.root.querySelector("[data-leaves]"), null);
      assert(p.root.querySelector(".fe").hasAttribute("data-embed"), "the shell knows");
      tool.destroy();   // flushes the autosave
      eq(store.keys.filter((k) => !k.startsWith("embed/")), []);
      assert(store.keys.length, "it did use storage");
    } finally { if (real) Object.defineProperty(globalThis, "localStorage", real); else delete globalThis.localStorage; }
  });

  Deno.test(`${name}: the Workbench (links: true) keeps its own keys`, async () => {
    const p = page(), store = spy();
    p.env.win.localStorage = store;
    const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: store });
    try {
      const tool = await mount(p.root, { embedded: true, links: true, storage: "x/" });
      assert(!p.root.querySelector(".fe").hasAttribute("data-embed"));
      tool.destroy();
      eq(store.keys.filter((k) => k.startsWith("embed/")), []);
    } finally { if (real) Object.defineProperty(globalThis, "localStorage", real); else delete globalThis.localStorage; }
  });
}

const machine = () => fromFsm({ schema: "fsm/0.1", id: "m", title: "m", kind: "moore", inputs: ["x"], outputs: ["z"], reset: "A", states: [{ id: "A", outputs: { z: "0" } }, { id: "B", outputs: { z: "1" } }], transitions: [{ from: "A", to: "B", when: "x" }, { from: "A", to: "A", when: "~x" }, { from: "B", to: "A", when: "1" }] });

Deno.test("FSM Output pane: disconnected, no hand-off buttons, and the actions write and go nowhere", async () => {
  const store = spy(), gone = [], said = [];
  const pane = createOutputPane({ storage: store, href: () => "https://x.test/tools/fsm-editor/", go: (u) => gone.push(u) });
  const doc = machine(), ctx = { linked: false, say: (m) => said.push(m), name: () => "m" };
  const off = pane.html(doc, { linked: false });
  for (const a of ["schematic", "workbench", "timing"]) assert(!off.includes(`data-action="${a}"`), a);
  assert(off.includes('data-action="exportAll"') && off.includes('data-action="copy"'), "export and copy stay");
  for (const a of ["schematic", "workbench", "timing"]) assert(!pane.html(doc).includes(`data-action="${a}"`), `BUG28: no ${a} button even linked`);
  for (const a of ["schematic", "workbench", "timing"]) await pane.run(doc, a, {}, ctx);
  eq([store.keys, gone], [[], []]);
});

Deno.test("hand-off: an ?embed page neither writes nor takes", () => {
  const real = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", { configurable: true, value: { search: "?embed" } });
  try {
    const store = spy();
    eq([stash(store, { format: "circuit", text: "{}" }), take(store), store.keys], [false, null, []]);
  } finally { if (real) Object.defineProperty(globalThis, "location", real); else delete globalThis.location; }
});

Deno.test("Timing and Schematic: the mounts cut links and pass the flag on", async () => {
  const read = async (p) => (await Deno.readTextFile(new URL(p, import.meta.url))).replaceAll("\r\n", "\n");
  const tIndex = await read("../../timing/src/index.js"), tApp = await read("../../timing/src/app.js");
  assert(tIndex.includes("isDisconnected(options)") && tApp.includes("if (!siteLinks) cutLinks(root);"), "timing");
  for (const html of [pageShell("b"), dockShell("b", true, true)]) assert(!/<a [^>]*href="(?!https:\/\/wavedrom)/.test(html), "the credit is the only link, and cutLinks takes its address");
  const sIndex = await read("../../schematic-editor/src/index.js"), sApp = await read("../../schematic-editor/src/app.js");
  assert(sIndex.includes("isDisconnected(options)") && sApp.includes("embed: !!options.embed"), "schematic shell");
  eq([...sApp.matchAll(/embedded: true, links: !options\.embed,/g)].length, 5, "its sections");
  assert(!/<a [^>]*href=|shared\/src\/handoff/.test(sApp), "no link and no hand-off in the editor itself");
});

Deno.test("the Timing and Schematic sources load", async () => {
  for (const f of ["../../timing/src/app.js", "../../schematic-editor/src/app.js"]) await import(f);
});
