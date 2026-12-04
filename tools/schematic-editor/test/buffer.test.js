// BUF1: the buffer is derived from not_gate at load: same pins, no bubble, on the grid; it places, turns, saves, opens
// again, exports to SVG and to SystemVerilog, and neither the lint nor the Analyzer chokes on it.

import { deriveBuffer } from "../src/buffer.js";
import { sections, paletteSections } from "../src/categories.js";
import { addElement, addWire, deriveNets, lint, newDoc, parse, serialize } from "../src/doc.js";
import { exportSvg } from "../src/export.js";
import { moduleFile, testbenchFile } from "../src/svexport.js";
import { pinOf } from "../src/geometry.js";
import { attr, walk } from "../src/xml.js";
import { analyzeText } from "../../logic/analyze/src/analyze.js";
import { assert, assertEquals, pack } from "./helpers.js";

const NOT = pack.def("not_gate"), BUF = pack.def("buffer");
const paths = (root) => { const out = []; walk(root, (n) => { if (n.tag === "path") out.push(n); }); return out; };

Deno.test("buffer: in the pack, derived, with not_gate's pins, tips and directions", () => {
  assert(BUF, "the pack has no buffer");
  assertEquals(Object.keys(BUF.pins), Object.keys(NOT.pins));
  for (const p of ["A", "Y"]) { assertEquals(BUF.pins[p].tip, NOT.pins[p].tip); assertEquals(BUF.pins[p].direction, NOT.pins[p].direction); }
  assertEquals(BUF.bbox, NOT.bbox);
  assert(pack.types().includes("buffer") && pack.statusOf("buffer") === "approved");
});

Deno.test("buffer: no bubble (no curved path), the triangle stays, the lead reaches the tip", () => {
  const curved = (root) => paths(root).filter((n) => /[Cc]/.test(attr(n, "d") ?? "")).length;
  assertEquals(curved(pack.svgs.get("not_gate")), 1);
  assertEquals(curved(pack.svgs.get("buffer")), 0);
  assertEquals(paths(pack.svgs.get("buffer")).length, paths(pack.svgs.get("not_gate")).length - 1);
  const lead = paths(pack.svgs.get("buffer")).find((n) => attr(n, "data-pin") === "Y");
  const [x0, y0, x1] = attr(lead, "d").match(/-?\d*\.?\d+/g).map(Number);
  assert(x0 > 0.5 && x0 < 1.04 && y0 === 0 && x1 === 2.5, `lead ${attr(lead, "d")}`);   // from the triangle's tip (not the bubble's far edge) to the pin
});

Deno.test("buffer: geometry on the grid", () => {
  for (const p of Object.values(BUF.pins)) for (const v of p.tip) assert(Number.isInteger(v), `tip ${p.tip} off the grid`);
  assertEquals(BUF.pins.Y.lead.from[0] + BUF.pins.Y.lead.length, BUF.pins.Y.tip[0]);
  assertEquals(deriveBuffer({ def: {}, svg: pack.svgs.get("not_gate") }), null);   // not the shape expected: nothing derived
});

Deno.test("buffer: Logic gates section and palette list it after not_gate", () => {
  const logic = paletteSections(pack).find((s) => s.id === "logic").types;
  assertEquals(logic.slice(logic.indexOf("not_gate"), logic.indexOf("not_gate") + 2), ["not_gate", "buffer"]);
  assert(!sections(pack.types()).some((s) => s.id === "other" && s.types.includes("buffer")));
});

function circuit() {
  let doc = newDoc("buf");
  let r = addElement(doc, pack, "buffer", [10, 10]); doc = r.doc;
  r = addElement(doc, pack, "buffer", [30, 10], 90); doc = r.doc;
  doc.elements[1].mirror = true;
  doc.ports.push({ id: "a", at: [0, 10], dir: "in" }, { id: "y", at: [40, 10], dir: "out" });
  return doc;
}

Deno.test("buffer: placeable, rotatable, mirrorable, lint-clean, type saved, round trip", () => {
  const doc = circuit();
  assertEquals(doc.elements.map((e) => e.id), ["buf1", "buf2"]);
  assert(pack.mirrorable("buffer"));
  assertEquals(lint(doc, pack).filter((m) => /buffer|buf\d/.test(m)), []);
  const text = serialize(doc, pack);
  assert(/"type": "buffer"/.test(text));
  const again = serialize(parse(text).doc, pack);
  assertEquals(again, text);
  const [a, y] = [pinOf(doc.elements[0], BUF, "A"), pinOf(doc.elements[0], BUF, "Y")];
  assertEquals([a.at ?? a, y.at ?? y].map(String), [[6, 10], [15, 10]].map(String));
});

Deno.test("buffer: exports to SVG without a bubble", () => {
  assert(exportSvg(circuit(), pack).length > 0);
  const n = (s) => (s.match(/<path/g) ?? []).length;
  const notDoc = addElement(newDoc("n"), pack, "not_gate", [10, 10]).doc;
  const bufDoc = addElement(newDoc("b"), pack, "buffer", [10, 10]).doc;
  assertEquals(n(exportSvg(bufDoc, pack)), n(exportSvg(notDoc, pack)) - 1);
});


Deno.test("buffer: SystemVerilog export writes assign Y = A; and a testbench says why it cannot", () => {
  let doc = newDoc("bufonly");
  doc = addElement(doc, pack, "buffer", [10, 10]).doc;
  doc.ports.push({ id: "a", at: [-2, 10], dir: "in" }, { id: "y", at: [22, 10], dir: "out" });
  const w1 = addWire(doc, pack, { kind: "port", id: "a" }, { kind: "pin", ref: "buf1.A" }); doc = w1.doc ?? w1;
  const w2 = addWire(doc, pack, { kind: "pin", ref: "buf1.Y" }, { kind: "port", id: "y" }); doc = w2.doc ?? w2;
  const m = moduleFile(doc, pack);
  assert(m.text, `module: ${JSON.stringify(m.problems)}`);
  assert(/assign y = a;/.test(m.text) && !/\bnot\b\s+buf1/.test(m.text), m.text);
  const t = testbenchFile(doc, pack);
  assert(t.problems && /buffer/.test(t.problems[0].message), JSON.stringify(t));
});

Deno.test("buffer: the Analyzer and the net derivation do not crash on it", () => {
  const doc = circuit();
  deriveNets(doc, pack);
  const r = analyzeText(serialize(doc, pack));
  assert(r.mode === "circuit" && (r.error || r.verdict), JSON.stringify(r).slice(0, 200));
});
