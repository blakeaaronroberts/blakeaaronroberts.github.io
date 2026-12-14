// BUG3: the Function section mounted whole (all three views) on a stand-in DOM. Showing the tab, fresh or restored, is
// mount then refresh; a load must end, and must not write or build anything.
import { mount } from "../src/function.js";
import { fakeEnv } from "../../shared/test/shell-dom.js";
import { buildCircuit } from "../../shared/src/logic/build.js";
import { fromTable } from "../../shared/src/logic/model/logic/index.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

/** Stand-in globals for the views' pages; returns what puts the real ones back. */
function page() {
  const { win, doc } = fakeEnv();
  doc.head = doc.createElement("head");
  doc.querySelector = (s) => doc.body.querySelector(s);
  doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);
  doc.getElementById = () => null;
  doc.documentElement = doc.createElement("html");
  const make = doc.createElement;
  doc.createElement = (tag) => {
    const node = make(tag);
    node.classList.toggle = (name, on) => node.classList[on ? "add" : "remove"](name);
    return Object.assign(node, ["input", "textarea", "select"].includes(tag) ? { value: "" } : {});
  };
  const stubs = {
    document: doc, window: win,
    MutationObserver: class { observe() {} disconnect() {} },
    fetch: async (url) => { const text = await Deno.readTextFile(new URL(url)); return { json: async () => JSON.parse(text) }; },
  };
  const had = Object.keys(stubs).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  for (const [k, value] of Object.entries(stubs)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  // The bug grew a string without end: fail on that here, not by running out of memory.
  const repeat = String.prototype.repeat;
  String.prototype.repeat = function (n) { if (this.length * n > 1e5) throw new Error("runaway string"); return repeat.call(this, n); };
  win.MathJax = { typesetPromise: async () => {}, startup: { promise: Promise.resolve() } };
  return { doc, restore: () => { String.prototype.repeat = repeat; for (const [k, d] of had) d ? Object.defineProperty(globalThis, k, d) : delete globalThis[k]; } };
}

const empty = JSON.stringify({ ...buildCircuit([fromTable({ id: "F", output: "F", variables: ["A"], table: "01" })]), elements: [], nets: [], ports: [] });

async function show(circuit, written = null) {
  const { doc, restore } = page();
  const calls = { write: 0, build: 0, circuit: 0 };
  try {
    const host = {
      circuit: () => { if (++calls.circuit > 100) throw new Error("refresh and load loop"); return circuit; },
      written: () => written, write: () => calls.write++, build: () => calls.build++, status: () => {},
    };
    const element = doc.createElement("div");
    doc.body.append(element);
    const section = await mount(element, host);
    section.refresh();
    section.refresh();
    const state = element.querySelector(".fe-fn-state").textContent;
    const table = element.querySelector(".an-table");
    section.destroy();
    return { calls, state, table: !!table };
  } finally { restore(); }
}

Deno.test("BUG3: the Function tab on an empty figure loads the starter table once and writes nothing", async () => {
  const r = await show(empty);
  assert(r.table, "no truth table drawn");
  assert(r.calls.write === 0 && r.calls.build === 0, JSON.stringify(r.calls));
});

Deno.test("BUG3: the restored Function tab with a written function loads it and writes nothing", async () => {
  const written = [fromTable({ id: "F", output: "F", variables: ["A", "B"], table: "0110" })];
  const r = await show(JSON.stringify(buildCircuit(written)), written);
  assert(r.table, "no truth table drawn");
  assert(r.state === "Circuit matches the function", r.state);
  assert(r.calls.write === 0 && r.calls.build === 0, JSON.stringify(r.calls));
});
