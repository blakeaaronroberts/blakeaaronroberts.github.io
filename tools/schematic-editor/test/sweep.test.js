// W3: one design. The simulator's sweep gives the truth table and the timing diagram; one frame index gives one input
// vector (truth-table row, K-map minterm); the truth table and K-map draw as SVG with the frame's row and cell marked.

import { parse } from "../src/doc.js";
import { framesFromSignals } from "../src/levelframes.js";
import { deriveNets } from "../src/doc.js";
import { portsOf, sweep, vectorOfFrame } from "../src/sweep.js";
import { truthTable } from "../src/demo.js";
import { kmapSvg, truthTableSvg } from "../../shared/src/logic/figures.js";
import { kmap } from "../../shared/src/logic/model/logic/kmap.mjs";
import { signalTex } from "../../shared/src/svlabels.js";
import { assert, assertEquals, pack } from "./helpers.js";

const fa = parse(await Deno.readTextFile(new URL("../examples/full-adder.json", import.meta.url))).doc;

Deno.test("sweep: the full adder's rows match its truth table, from the simulator", () => {
  const s = sweep(fa, pack, { inputs: ["A", "B", "Cin"], outputs: ["S", "Cout"] });
  assertEquals(s.rows.length, 8);
  for (const [k, r] of s.rows.entries()) {
    const a = (k >> 2) & 1, b = (k >> 1) & 1, c = k & 1;
    assertEquals([r.inputs.A, r.inputs.B, r.inputs.Cin].join(""), `${a}${b}${c}`);
    assertEquals(r.outputs.S, String(a ^ b ^ c), `S at ${k}`);
    assertEquals(r.outputs.Cout, String((a & b) | (a & c) | (b & c)), `Cout at ${k}`);
  }
  assertEquals(s.timing.head.text, fa.id, "the heading is the circuit's own name");
  assertEquals(s.timing.signal.filter((x) => x.name).map((x) => x.name), ["A", "B", "Cin", "S", "Cout"]);
});

Deno.test("sweep: the default ports are the design's own; a circuit that stores a level has no table", () => {
  assertEquals(portsOf(fa), { inputs: ["A", "B", "Cin"], outputs: ["S", "Cout"] });
  const ff = { ...fa, elements: [...fa.elements, { id: "ff1", type: "d_flipflop", at: [60, 60] }] };
  const s = sweep(ff, pack);
  assert(!s.rows && s.code === "not-combinational", s.code);
});

Deno.test("the demo truth table is headed with the circuit's name unless a title is given (no more \"Full adder\" on every circuit)", () => {
  assertEquals(truthTable(fa, pack, ["A", "B", "Cin"], ["S", "Cout"]).timing.head.text, fa.id);
  assertEquals(truthTable(fa, pack, ["A", "B", "Cin"], ["S", "Cout"], { title: "Full adder" }).timing.head.text, "Full adder");
});

Deno.test("one frame index, one input vector: frames made from the sweep map frame k + 1 to row k", () => {
  const s = sweep(fa, pack);
  const withFrames = framesFromSignals(fa, deriveNets(fa, pack), s.signals, pack).doc;
  for (let k = 0; k < 8; k++) {
    const v = vectorOfFrame(withFrames, pack, k + 1);
    assertEquals(v?.row, k, `frame ${k + 1}`);
  }
  assertEquals(vectorOfFrame(withFrames, pack, 99), null);
});

Deno.test("signalTex: one naming rule for every view; names already in TeX are kept", () => {
  assertEquals(signalTex("c_out"), "C_{out}");
  assertEquals(signalTex("a"), "A");
  assertEquals(signalTex("sum"), "SUM");
  assertEquals(signalTex("$C_{in}$"), "C_{in}");
  assertEquals(signalTex("a b"), String.raw`\text{a b}`);
  assertEquals(signalTex("a&b"), String.raw`\text{a\&b}`);
});

Deno.test("truth table and K-map SVG: the frame's row and minterm are marked, nothing else", () => {
  const s = sweep(fa, pack);
  const rows = s.rows.map((r) => [r.inputs.A, r.inputs.B, r.inputs.Cin, r.outputs.S, r.outputs.Cout]);
  const tt = truthTableSvg({ inputs: ["A", "B", "C_{in}"].map((tex) => ({ tex })), outputs: ["S", "C_{out}"].map((tex) => ({ tex })), rows, highlight: 5 });
  assert(tt.startsWith("<svg") && (tt.match(/fill-opacity="0.18"/g) ?? []).length === 1, "one marked row");
  assert(!/var\(--/.test(tt), "no CSS variables in a figure");
  const table = s.rows.map((r) => r.outputs.S).join("");
  const km = kmapSvg({ map: kmap(["A", "B", "Cin"], table), varTex: signalTex, nameTex: "S", highlight: 5 });
  assert((km.match(/fill-opacity="0.18"/g) ?? []).length === 1, "one marked cell");
  assert(kmapSvg({ map: kmap(["A", "B", "Cin"], table), varTex: signalTex, nameTex: "S" }).match(/fill-opacity/g) === null, "no frame, no mark");
});
