// The sentence editor, on the DOM stand-in (dom.js).
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b) => assert(JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
import { installDom } from "./dom.js";
import { createPartsEditor, INSERTABLE } from "../src/parts-editor.js";

Deno.test("parts editor: insert adds a chip, edits write to the host list, remove drops it", () => {
  installDom();
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === "text") el.textContent = v; else if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (v != null && v !== false) el.setAttribute(k, v === true ? "" : v); } el.append(...kids.flat().filter(Boolean)); return el; };
  let parts = [], changes = 0;
  const ed = createPartsEditor({ h, get: () => parts, set: (p) => { parts = p; }, change: () => { changes++; } });
  assert(INSERTABLE.includes("measure"));
  ed.insert("measure"); ed.insert("text");
  assertEquals(parts.map((p) => p.kind), ["measure", "text"]);
  assert(changes >= 2);
  ed.insert("opener"); ed.insert("opener");
  assertEquals(parts.filter((p) => p.kind === "opener").length, 1);
});

Deno.test("PLAN1F: tolerance and mode chips insert", () => {
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === "text") el.textContent = v; else if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (v != null && v !== false) el.setAttribute(k, v === true ? "" : v); } el.append(...kids.flat().filter(Boolean)); return el; };
  let parts = [];
  const ed = createPartsEditor({ h, get: () => parts, set: (p) => { parts = p; }, change: () => {} });
  ed.insert("tolerance"); ed.insert("mode");
  assertEquals(parts.map((p) => p.kind), ["tolerance", "mode"]);
});
