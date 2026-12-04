// ARR1: a function built as a logic array. Positions hand-checked on one function; on many, the drawing is read the way
// the Schematic Editor reads it (its nets, lint, dots) and the Circuit Analyzer reads the circuit back as the function.
import { buildCircuit, termsOf } from "../../src/logic/build.js";
import { TIPS } from "../../src/logic/array.js";
import { fromTable } from "../../src/logic/model/logic/index.mjs";
import { circuitFunctions } from "../../../figure-editor/src/function.js";
import { loadPack } from "../../../schematic-editor/src/pack.js";
import { deriveNets, lint, netsMatch, parse, wireCorners } from "../../../schematic-editor/src/doc.js";
import { dots } from "../../../schematic-editor/src/junctions.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
const fn = (output, variables, table) => fromTable({ id: output, output, variables, table });
const packDir = new URL("../../../schematic-editor/symbol-pack/", import.meta.url);
const pack = await loadPack((p) => Deno.readTextFile(new URL(p, packDir)));

Deno.test("the pin table is the symbol pack's", async () => {
  for (const [type, sizes] of Object.entries(TIPS)) {
    for (let n = 2; n <= 8; n++) {
      const def = JSON.parse(await Deno.readTextFile(new URL(n === 2 ? `${type}.json` : `${type}--n${n}.json`, packDir)));
      const [x, y] = sizes[n - 2];
      Object.entries(def.pins).filter(([k]) => k !== "Y").forEach(([, p], i) => eq(p.tip, [Array.isArray(x) ? x[i] : x, n - 1 - 2 * i], `${type} n${n} pin ${i}`));
      eq(def.pins.Y.tip, [y, 0], `${type} n${n} Y`);
    }
  }
});

Deno.test("F = A·B̄·C̄ + B·C:rails, inverters at their tops, one 3-input and one 2-input AND, one OR below (hand-checked)", () => {
  const f = fn("F", ["A", "B", "C"], "00011001");   // 1 at 011, 100, 111
  eq(termsOf(f.minimal.sop[0], f.variables), [[{ v: "A", neg: false }, { v: "B", neg: true }, { v: "C", neg: true }], [{ v: "B", neg: false }, { v: "C", neg: false }]], "terms in order");
  const c = buildCircuit([f]);
  const el = Object.fromEntries(c.elements.map((e) => [e.id, e]));
  // Ports on top, 4 apart; B and C are used both ways, so each has a true rail and a complemented one 4 to its right.
  eq(c.ports.map((p) => [p.id, p.at, p.side]), [["A", [0, 0], "up"], ["B", [4, 0], "up"], ["C", [12, 0], "up"], ["F", [35, -44], "down"]], "ports");
  eq([el.not_B.at, el.not_B.rotation, el.not_C.at], [[8, -9], 270, [16, -9]], "inverters point down at the top of their rails");
  eq([el.t1.type, el.t1.params, el.t1.at], ["and_gate", { n: 3 }, [26, -20]], "first term: a 3-input AND, inputs 4 right of the last rail");
  eq([el.t2.type, el.t2.params, el.t2.at], ["and_gate", undefined, [24, -27]], "second term: a 2-input AND below it");
  eq([el.out.type, el.out.params, el.out.at, el.out.rotation], ["or_gate", undefined, [35, -36], 270], "one OR below and right, pointing down");
  // Connectivity: each gate input on the rail of its literal.
  const netOf = (ref) => Object.entries(c.nets).find(([, refs]) => refs.includes(ref))?.[0];
  eq(["t1.A", "t1.B", "t1.C", "t2.A", "t2.B", "out.A", "out.B", "F"].map(netOf), ["A", "n_not_B", "n_not_C", "B", "C", "n_t1", "n_t2", "n_out"], "nets");
  // Wires: the A rail turns into its only tap; B's rail branches to its inverter at a dot 2 below the port.
  const w = (from, to) => c.wires.find((x) => x.from === from && x.to === to);
  eq(w("A", "t1.A").via, [[0, -18]], "A rail");
  eq(w("B", "t2.A").via, [[4, -26]], "B rail ends at its last tap");
  eq(w("t1.Y", "out.A").via, [[36, -20]], "top row into the OR's rightmost input");
  eq(w("t2.Y", "out.B").via, [[34, -27]], "next row into the next input to the left");
  eq(c.junctions.map((j) => j.at), [[4, -2], [12, -2]], "dots only where a branch leaves a rail");
  eq(c.annotations["schematic-editor"].solder_crossings.map((s) => s.at), [[4, -2], [12, -2]], "each tap keeps its dot");
});

/** Every check the drawing must pass, as the Schematic Editor reads it. */
function checkDrawing(c, what) {
  const { doc } = parse(JSON.stringify(c));
  assert(netsMatch(deriveNets(doc, pack), c.nets), `${what}: the drawing's nets are the circuit's nets`);
  const pinOwner = (w, el) => [w.from, w.to].some((r) => typeof r === "string" && r.startsWith(`${el}.`));
  const problems = lint(doc, pack).filter((m) => {
    const hit = /^(w\d+) runs through (\S+)$/.exec(m);   // a wire into a pin set back in its gate (a wide OR's middle pins) is fine
    return !(hit && pinOwner(c.wires.find((w) => w.id === hit[1]), hit[2]));
  });
  eq(problems, [], `${what}: lint`);
  const segs = [];
  for (const w of doc.wires) {
    const pts = wireCorners(doc, pack, w), net = Object.entries(c.nets).find(([, r]) => r.includes(w.to) || r.includes(w.from))?.[0];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      assert(Number.isInteger(a[0] + a[1] + b[0] + b[1]), `${what}: ${w.id} off the grid`);
      assert(a[0] === b[0] || a[1] === b[1], `${what}: ${w.id} not orthogonal`);
      segs.push({ w: w.id, net, a, b });
    }
  }
  const on = (p, s) => (s.a[0] === s.b[0] ? p[0] === s.a[0] && p[1] >= Math.min(s.a[1], s.b[1]) && p[1] <= Math.max(s.a[1], s.b[1])
    : p[1] === s.a[1] && p[0] >= Math.min(s.a[0], s.b[0]) && p[0] <= Math.max(s.a[0], s.b[0]));
  for (const s of segs) for (const t of segs) {
    if (s.net === t.net) continue;
    assert(!on(s.a, t) && !on(s.b, t), `${what}: ${s.w} (${s.net}) touches ${t.w} (${t.net})`);
  }
  const dotted = dots(doc, pack).map((d) => `${d.at}`);
  for (const j of c.junctions) assert(dotted.includes(`${j.at}`), `${what}: no dot at ${j.at}`);
  eq(dotted.length, c.junctions.length, `${what}: dots only at taps`);
}

// Functions of 1 to 5 variables: one literal, one term, single-literal terms, a don't care, parity (16 terms: groups of 8).
const cases = [
  fn("F", ["A"], "01"), fn("F", ["A"], "10"), fn("F", ["A", "B"], "0110"), fn("F", ["A", "B"], "0001"),
  fn("F", ["A", "B", "C"], "00011001"), fn("F", ["A", "B", "C"], "10101011"), fn("F", ["A", "B", "C"], "0110100-"),
  fn("F", ["A", "B", "C", "D"], "1101001011110001"), fn("F", ["A", "B", "C", "D"], "0000001000000000"),
  fn("F", ["A", "B", "C", "D", "E"], "01101001100101101001011001101001"),
  fn("F", ["A", "B", "C", "D", "E"], "11010000101111100010110001110101"),
];
// A few more 4- and 5-variable tables from a fixed sequence.
let seed = 7;
const bit = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) >> 16) & 1;
for (const n of [4, 4, 5, 5]) {
  const vars = ["A", "B", "C", "D", "E"].slice(0, n);
  let t = ""; for (let r = 0; r < 1 << n; r++) t += bit();
  if (t.includes("0") && t.includes("1")) cases.push(fn("F", vars, t));
}

for (const style of ["sop", "pos", "nand"]) {
  Deno.test(`style ${style}: 1 to 5 variables build as arrays that the editor draws cleanly and the Analyzer reads back`, () => {
    const allowed = { sop: /^(and|or|not)_gate$/, pos: /^(and|or|not)_gate$/, nand: /^nand_gate$/ }[style];
    for (const f of cases) {
      const c = buildCircuit([f], { style }), what = `${style} ${f.variables.length} ${f.table}`;
      assert(c.elements.every((e) => allowed.test(e.type)), `${what}: ${c.elements.map((e) => e.type)}`);
      const back = circuitFunctions(JSON.stringify(c)).functions?.[0]?.table ?? "none";
      assert([...f.table].every((v, i) => v === "-" || v === back[i]), `${what}: read back as ${back}`);
      checkDrawing(c, what);
    }
    const list = [fn("S", ["A", "B", "C"], "01101001"), fn("Co", ["A", "B", "C"], "00010111")];
    const both = buildCircuit(list, { style });
    eq(circuitFunctions(JSON.stringify(both)).functions.map((g) => g.table), ["01101001", "00010111"], `${style}: two outputs`);
    checkDrawing(both, `${style} two outputs`);
  });
}

Deno.test("wide gates: a 4-literal term is one 4-input AND; parity of 5 gathers 16 terms through two 8-input ORs", () => {
  const c = buildCircuit([fn("F", ["A", "B", "C", "D"], "0000001000000000")]);   // A'B C D' only
  eq(c.elements.filter((e) => e.type === "and_gate").map((e) => e.params?.n), [4], "one 4-input AND");
  const p = buildCircuit([cases[9]]);
  eq(p.elements.filter((e) => e.type === "or_gate").map((e) => [e.id, e.params?.n]), [["s2", 8], ["s1", 8], ["out", undefined]], "groups of 8, then one OR");
});

// INT6: a constant output is a net tied to a VDD (1) or ground (0) symbol, not a refusal.
Deno.test("constant outputs: tied to VDD or ground, read back as the same constant, alone or beside a real output", () => {
  for (const style of ["sop", "pos", "nand"]) {
    for (const [table, type] of [["11", "vdd"], ["00", "ground"]]) {
      const c = buildCircuit([fn("F", ["A"], table)], { style }), what = `${style} ${table}`;
      eq(c.elements.map((e) => e.type), [type], `${what}: one supply symbol, no gates`);
      eq(circuitFunctions(JSON.stringify(c)).functions.map((f) => [f.output ?? f.id, f.table]), [["F", table]], `${what}: read back`);
      checkDrawing(c, what);
    }
    const four = buildCircuit([fn("F", ["A", "B"], "1111")], { style });
    eq(circuitFunctions(JSON.stringify(four)).functions.map((f) => f.table), ["1111"], `${style}: two inputs, constant 1`);
    checkDrawing(four, `${style} two inputs`);
    const mixed = [fn("S", ["A", "B"], "0110"), fn("K", ["A", "B"], "0000"), fn("V", ["A", "B"], "1111"), fn("G", ["A", "B"], "0001")];
    const m = buildCircuit(mixed, { style });
    eq(circuitFunctions(JSON.stringify(m)).functions.map((f) => [f.output ?? f.id, f.table]), [["S", "0110"], ["K", "0000"], ["V", "1111"], ["G", "0001"]], `${style}: mixed`);
    eq(m.elements.filter((e) => e.type === "vdd" || e.type === "ground").map((e) => e.type), ["ground", "vdd"], `${style}: one symbol per constant`);
    checkDrawing(m, `${style} mixed`);
  }
});
