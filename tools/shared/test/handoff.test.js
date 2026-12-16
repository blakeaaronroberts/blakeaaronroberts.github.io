// INT4: the hand-off to the Workbench, and "Open in Workbench" absent from every embed. Run: quarto run tools/shared/test/run.js
import { KEY, MAX_AGE, addOpenInWorkbench, circuitOf, stash, take, workbenchUrl } from "../src/handoff.js";
import { fromExpression } from "../src/logic/model/logic/index.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const repo = new URL("../../../", import.meta.url);
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };

Deno.test("a hand-off is read once and then gone", () => {
  const s = memory();
  assert(stash(s, { format: "function", text: "{}" }, 1000));
  assert(take(s, 2000).format === "function" && s.m.size === 0);
  assert(take(s, 2000) === null);
});

Deno.test("a stale, foreign or broken hand-off is dropped", () => {
  const s = memory();
  stash(s, { format: "circuit", text: "x" }, 0);
  assert(take(s, MAX_AGE + 1) === null && s.m.size === 0);
  assert(!stash(s, { format: "wavedrom", text: "x" }) && !stash(s, { format: "circuit", text: "" }));
  s.setItem(KEY, "not json"); assert(take(s) === null);
  assert(!stash({ setItem() { throw new Error("full"); } }, { format: "circuit", text: "x" }));
});

Deno.test("the Workbench address, from any tool page", () => {
  assert(workbenchUrl("https://x.org/tools/logic/kmap/").href === "https://x.org/tools/workbench/?handoff=1");
  assert(workbenchUrl("https://x.org/site/tools/timing-diagram/", { view: "timing", handoff: false }).href === "https://x.org/site/tools/workbench/?view=timing");
});

Deno.test("a function becomes a circuit that keeps the function; a constant ties to a supply symbol (INT6)", () => {
  const fn = fromExpression("AB + C", { id: "F" });
  const r = circuitOf({ format: "function", text: JSON.stringify(fn) });
  const doc = JSON.parse(r.text);
  assert(doc.elements.length > 0 && doc.groups.function[0].table === fn.table);
  assert(circuitOf({ format: "circuit", text: "abc" }).text === "abc");
  const one = circuitOf({ format: "function", text: JSON.stringify(fromExpression("A + A'", { id: "F" })) });
  assert(!one.error && JSON.parse(one.text).elements.some((e) => e.type === "vdd"), one.error);
});

// A minimal page: just enough DOM for the helper.
function page(search) {
  const made = [];
  const el = (tag) => { const e = { tag, children: [], attrs: {}, listeners: {}, append(...c) { this.children.push(...c); }, prepend(...c) { this.children.unshift(...c); }, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { this.listeners[t] = f; }, querySelector: () => null }; made.push(e); return e; };
  const navigated = [], store = memory();
  const win = { location: { search, href: `https://x.org/tools/logic/kmap/${search}`, assign: (u) => navigated.push(u) }, localStorage: store };
  return { win, doc: { createElement: el }, root: el("div"), made, navigated, store };
}

Deno.test("BUG28b: no Open in Workbench button anywhere", () => {
  const p = page("");
  assert(addOpenInWorkbench(p.root, { win: p.win, doc: p.doc, get: () => ({ format: "function", text: "{}" }) }) === false);
  assert(p.root.children.length === 0 && p.made.length === 1);
});

Deno.test("a solver line hands over as a function", async () => {
  const { functionOfLine } = await import("../src/handoff.js");
  const a = JSON.parse(functionOfLine("G = AB + C").text), b = JSON.parse(functionOfLine("A + B").text);
  assert(a.id === "G" && a.variables.length === 3 && b.id === "F");
  let threw = false; try { functionOfLine("  "); } catch { threw = true; }
  assert(threw);
});
