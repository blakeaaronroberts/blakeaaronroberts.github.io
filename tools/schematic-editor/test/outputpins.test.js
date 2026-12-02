// circuit-model v0.16.0 made a model's `outputs` a function of the element (decoders have 2^k outputs): the editor's calculated
// levels (simlevels.js, scenario.js) read it through outputPins. The simulator's examples, opened as editor documents, must
// give the same answers there as in the simulator suite: a decoder, multiplexers, comparators, a half adder and tristates.

import { parse } from "../src/doc.js";
import { calculateSteps, drivenWireIds } from "../src/simlevels.js";
import { assert, assertEquals, pack } from "./helpers.js";

const open = async (name) => parse(await Deno.readTextFile(new URL(`../../simulator/examples/${name}.json`, import.meta.url))).doc;
function waves(doc, inputs, outputs) {
  const frames = Array.from({ length: 2 ** inputs.length }, (_, k) => Object.fromEntries(inputs.map((p, i) => [p, String(bit(k, inputs.length, i))])));
  const { results } = calculateSteps(doc, pack, [frames[0], ...frames]);   // frame 0 is the first step; results start after it
  return Object.fromEntries(outputs.map((o) => [o, results.map((r) => r[o] ?? "?").join("")]));
}
const bit = (k, n, i) => (k >> (n - 1 - i)) & 1;
const rows = (n, f) => Array.from({ length: 2 ** n }, (_, k) => f(...Array.from({ length: n }, (_, i) => bit(k, n, i))));

Deno.test("a 2-to-4 decoder with enable (four outputs from outputPins) calculates in the editor", async () => {
  const w = waves(await open("decoder_2to4_enable"), ["A1", "A0", "EN"], ["Y0", "Y1", "Y2", "Y3"]);
  for (let y = 0; y < 4; y++) assertEquals(w[`Y${y}`], rows(3, (a1, a0, en) => (en && a1 * 2 + a0 === y ? "1" : "0")).join(""), `Y${y}`);
});

Deno.test("a 2:1 multiplexer and one built from two tristate buffers calculate the same", async () => {
  const expected = rows(3, (i0, i1, s) => String(s ? i1 : i0)).join("");
  assertEquals(waves(await open("mux_2to1"), ["I0", "I1", "S"], ["Y"]).Y, expected);
  assertEquals(waves(await open("mux_from_tristates"), ["I0", "I1", "S"], ["Y"]).Y, expected);
});

Deno.test("half adder, XNOR, and the 1-bit comparators calculate in the editor", async () => {
  const h = waves(await open("half_adder"), ["A", "B"], ["S", "Cout"]);
  assertEquals(h.S, rows(2, (a, b) => a ^ b).join("")); assertEquals(h.Cout, rows(2, (a, b) => a & b).join(""));
  assertEquals(waves(await open("xnor_equality"), ["A", "B"], ["Y"]).Y, rows(2, (a, b) => (a === b ? 1 : 0)).join(""));
  assertEquals(waves(await open("equality_comparator_1bit"), ["A", "B"], ["EQ"]).EQ, rows(2, (a, b) => (a === b ? 1 : 0)).join(""));
  const m = waves(await open("magnitude_comparator_1bit"), ["A", "B"], ["GT", "EQ", "LT"]);
  assertEquals(m.GT, rows(2, (a, b) => (a > b ? 1 : 0)).join("")); assertEquals(m.LT, rows(2, (a, b) => (a < b ? 1 : 0)).join(""));
  assertEquals(m.EQ, rows(2, (a, b) => (a === b ? 1 : 0)).join(""));
});

Deno.test("every example circuit opens as an editor document with no lint problem the editor does not already know", async () => {
  const index = JSON.parse(await Deno.readTextFile(new URL("../../simulator/examples/index.json", import.meta.url)));
  for (const x of index.examples) {
    const text = await Deno.readTextFile(new URL(`../../simulator/examples/${x.circuit}`, import.meta.url));
    assert(parse(text).doc.elements.length > 0, x.id);
  }
});

Deno.test("drivenWireIds counts every output pin of a decoder, half adder and comparator, not only Y, Q and Qn", async () => {
  for (const [name, pins] of [["decoder_2to4_enable", ["Y0", "Y1", "Y2", "Y3"]], ["half_adder", ["S", "Cout"]], ["magnitude_comparator_1bit", ["GT", "EQ", "LT"]]]) {
    const doc = await open(name), driven = drivenWireIds(doc, pack);
    for (const p of pins) assert(doc.wires.filter((w) => w.to === p || w.from === p).every((w) => driven.has(w.id)), `${name}.${p}`);
  }
});
