// FLAG1: the full adder, the four-bit ripple-carry adder and the serial-adder state machine.
// Expected values come from integer addition, never from a second circuit.
// Run: quarto run tools/logic/adder-flagship/test/run.js
import * as D from "../../../schematic-editor/src/doc.js";
import { loadPack } from "../../../schematic-editor/src/pack.js";
import { fromFsm, problems, toFsmText } from "../../../fsm-editor/src/index.js";
import { arc, layoutText, RADIUS, readAny } from "../../../fsm-editor/src/doc.js";
import { geometry } from "../../../fsm-editor/src/arcs.js";
import { LABEL_PX } from "../../../fsm-editor/src/draw.js";
import { expressionOf, patternsOf } from "../../../fsm-editor/src/labels.js";
import { checkCircuit } from "../../../shared/test/model/formats.mjs";
import { circuitToFsm } from "../../../shared/src/logic/model/analyze/index.mjs";
import { behaviour, checkFsm, equivalent, simulateSteps } from "../../../shared/src/logic/model/fsm/fsm.mjs";
import { simulate } from "../../../shared/src/logic/model/sim/simulate.mjs";
import { buildFiles } from "../scripts/build.js";

const show = (v) => JSON.stringify(v);
const equal = (actual, expected, msg) => { if (show(actual) !== show(expected)) throw new Error(`${msg}: expected ${show(expected)}, got ${show(actual)}`); };
const read = async (p) => (await Deno.readTextFile(new URL(p, import.meta.url))).replace(/\r\n/g, "\n");
const pack = await loadPack((p) => Deno.readTextFile(new URL(`../../../schematic-editor/symbol-pack/${p}`, import.meta.url)));
const schema = async (name) => JSON.parse(await read(`../../../shared/src/logic/model/schema/${name}.schema.json`));
const circuitSchema = await schema("circuit"), fsmSchema = await schema("fsm");

const NAMES = ["full-adder.json", "ripple-carry-adder-4.json", "serial-adder.fsm.json", "serial-adder.fsm-layout.json"];
const text = Object.fromEntries(await Promise.all(NAMES.map(async (n) => [n, await read(`../examples/${n}`)])));
const [fullAdder, ripple, serial] = NAMES.map((n) => JSON.parse(text[n]));

const bit = (n, i) => String((n >> i) & 1);
/** Settled levels of every net, one entry per input object. */
const settle = (circuit, rows) => simulate(circuit, {
  id: "all", circuit: circuit.id, inputs: Object.keys(rows[0]), steps: rows.map((values) => ({ duration: 1, values })),
}).steps.map((s) => s.values);
const FA_ROWS = [...Array(8)].map((_, r) => ({ A: bit(r, 2), B: bit(r, 1), Cin: bit(r, 0) }));
/** Every (a, b, carry in) of a four-bit addition: 16 x 16 x 2 = 512. */
const CASES = [...Array(512)].map((_, k) => ({ a: k >> 5, b: (k >> 1) & 15, cin: k & 1 }));

Deno.test("the committed files are what the builder writes", async () => {
  const built = await buildFiles();
  equal(Object.keys(built).sort(), [...NAMES].sort(), "file names");
  for (const n of NAMES) if (built[n] !== text[n]) throw new Error(`${n} is out of date: run scripts/build.js`);
});

for (const n of NAMES.slice(0, 2)) {
  Deno.test(`${n}: valid, drawn as connected, and unchanged by the Schematic Editor's open and save`, () => {
    equal(checkCircuit(circuitSchema, JSON.parse(text[n])), [], "problems");
    const { doc, nets } = D.parse(text[n]);
    equal(D.netsMatch(nets, D.deriveNets(doc, pack)), true, "the wires make the nets");
    equal(D.lint(doc, pack), [], "lint");
    equal(D.serialize(doc, pack) === text[n], true, "same bytes");
  });
}

Deno.test("the full adder is the Schematic Editor's labelled sample without its drawn levels", async () => {
  const sample = JSON.parse(await read("../../../schematic-editor/examples/full-adder-levels.json"));
  for (const w of sample.wires) delete w.level;
  for (const k of ["elements", "ports", "nets", "wires", "junctions", "labels"]) equal(fullAdder[k], sample[k], k);
});

Deno.test("full adder: all 8 rows equal A + B + Cin", () => {
  settle(fullAdder, FA_ROWS).forEach((v, r) => {
    const sum = [2, 1, 0].reduce((n, i) => n + ((r >> i) & 1), 0);
    equal([v.Cout, v.S], [bit(sum, 1), bit(sum, 0)], show(FA_ROWS[r]));
  });
});

Deno.test("ripple adder: four copies of that one full adder and nothing else", () => {
  equal(ripple.elements.map((e) => [e.id, e.type, e.params.module]), [3, 2, 1, 0].map((i) => [`FA${i}`, "block", "full_adder"]), "elements");
  equal(Object.keys(ripple.modules), ["full_adder"], "modules");
  const { schema: _s, id: _i, grid_cm: _g, ...body } = fullAdder;
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  equal(sorted(ripple.modules.full_adder), sorted(body), "the module is the full adder file");
});

Deno.test("ripple adder: all 512 inputs give a + b + carry in, and every carry on the way is right", () => {
  const rows = CASES.map(({ a, b, cin }) => ({
    ...Object.fromEntries([3, 2, 1, 0].flatMap((i) => [[`A${i}`, bit(a, i)], [`B${i}`, bit(b, i)]])), Cin: String(cin),
  }));
  equal(new Set(rows.map(show)).size, 512, "distinct cases");
  settle(ripple, rows).forEach((v, k) => {
    const { a, b, cin } = CASES[k], at = `${a} + ${b} + ${cin}`;
    equal(parseInt(`${v.Cout}${v.S3}${v.S2}${v.S1}${v.S0}`, 2), a + b + cin, at);
    for (const i of [1, 2, 3]) {
      const low = (1 << i) - 1;
      equal(v[`C${i}`], bit((a & low) + (b & low) + cin, i), `${at}: carry into bit ${i}`);
    }
  });
});

Deno.test("serial adder: valid, readable by the FSM Editor, and unchanged by its open and save", () => {
  equal(checkFsm(fsmSchema, serial), [], "problems");
  const doc = fromFsm(serial);
  equal(problems(doc), [], "editor problems");
  equal(toFsmText(doc) === text["serial-adder.fsm.json"], true, "same bytes");
});

Deno.test("serial adder: the side file gives a2 and a6 corners, and the FSM Editor writes the same side file back", () => {
  const side = text["serial-adder.fsm-layout.json"], doc = readAny(text["serial-adder.fsm.json"], side);
  equal(doc.arcs.filter((a) => a.via).map((a) => a.id), ["a2", "a6"], "arcs with corners");
  equal(toFsmText(doc) === text["serial-adder.fsm.json"], true, "the machine is unchanged");
  equal(layoutText(doc) === side, true, "same bytes");
});

Deno.test("serial adder: with the side file, no arc runs through another arc's label, no self-loop through its own, and no label touches a state or label", () => {
  const doc = readAny(text["serial-adder.fsm.json"], text["serial-adder.fsm-layout.json"]), geo = geometry(doc);
  // The editor draws a condition as an expression. The box allows 0.55 em for every character of that
  // whole label ("A'B + AB' / 1", spaces and primes included), which is wider than the typeset label, and 32 px of height.
  const { inputs } = doc.machine, label = (a) => `${expressionOf(patternsOf(a.when, inputs), inputs)} / ${a.outputs.S}`;
  const boxAt = ([x, y], t) => { const half = 0.55 * LABEL_PX * t.length / 2; return { min: [x - half, y - 16], max: [x + half, y + 16] }; };
  const boxes = new Map([...geo].map(([id, g]) => [id, boxAt(g.label, label(arc(doc, id)))]));
  const gap = (box, [x, y]) => Math.hypot(Math.max(box.min[0] - x, 0, x - box.max[0]), Math.max(box.min[1] - y, 0, y - box.max[1]));
  // Points at most 1 px apart, so a line cannot slip between two samples.
  const dense = (pts) => pts.slice(1).flatMap((q, i) => {
    const p = pts[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])));
    return Array.from({ length: n + 1 }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
  });
  const bad = [];
  for (const [id, box] of boxes) {
    for (const [other, g] of geo) if ((other !== id || arc(doc, id).from === arc(doc, id).to) && dense(g.samples).some((p) => gap(box, p) < 3)) bad.push(`label ${id} on curve ${other}`);
    for (const [other, b] of boxes) if (other > id && box.min[0] < b.max[0] && b.min[0] < box.max[0] && box.min[1] < b.max[1] && b.min[1] < box.max[1]) bad.push(`label ${id} on label ${other}`);
    for (const s of doc.states) if (gap(box, [s.x, s.y]) < RADIUS) bad.push(`label ${id} on state ${s.id}`);
  }
  equal(bad, [], "crossings");
});

const stateOf = { 0: "Carry0", 1: "Carry1" };

Deno.test("serial adder: each state and input does what the full adder does, with the state as carry in", () => {
  const m = behaviour(serial);
  equal(serial.states.map((s) => s.id), Object.values(stateOf), "two states, one per carry");
  equal(serial.reset, "Carry0", "reset");
  settle(fullAdder, FA_ROWS).forEach((v, r) => {
    const { A, B, Cin } = FA_ROWS[r];
    equal([m.next(stateOf[Cin], A + B), m.outputs(stateOf[Cin], A + B).S], [stateOf[v.Cout], v.S], show(FA_ROWS[r]));
  });
});

/** Add serially, least significant bit first. S is read before each clock edge; the state after the last edge is the carry. */
function addSerially(from, a, b, clocks) {
  const steps = simulateSteps({ ...serial, reset: from }, [...Array(clocks)].map((_, i) => ({ A: bit(a, i), B: bit(b, i) })));
  return { sum: steps.filter((_, k) => k % 2 === 0).reduce((n, s, i) => n + (Number(s.outputs.S) << i), 0), state: steps.at(-1).state };
}

Deno.test("serial adder: four clocks give four sum bits, and the state left is the carry out (512 cases)", () => {
  for (const { a, b, cin } of CASES) {
    const total = a + b + cin;
    equal(addSerially(stateOf[cin], a, b, 4), { sum: total & 15, state: stateOf[total >> 4] }, `${a} + ${b} + ${cin}`);
  }
});

Deno.test("serial adder: a fifth clock with A = B = 0 shifts the carry out on S and leaves the carry at 0 (512 cases)", () => {
  for (const { a, b, cin } of CASES) equal(addSerially(stateOf[cin], a, b, 5), { sum: a + b + cin, state: "Carry0" }, `${a} + ${b} + ${cin}`);
});

Deno.test("serial adder: with no fifth clock, the carry left over is added into the next sum", () => {
  const first = addSerially("Carry0", 15, 1, 4);
  equal(first, { sum: 0, state: "Carry1" }, "15 + 1");
  equal(addSerially(first.state, 2, 3, 4), { sum: 6, state: "Carry0" }, "2 + 3 straight after");
});

Deno.test("serial adder: one full adder with its carry held in one D flip-flop is this machine", () => {
  const circuit = {
    schema: "circuit/0.4", id: "serial_adder", grid_cm: 0.25,
    elements: [
      { id: "FA", type: "block", at: [0, 0], params: { shape: "rect", w: 6, h: 4, module: "full_adder", pins: { left: ["A", "B", "Cin"], right: ["S", "Cout"] } } },
      { id: "ff", type: "d_flipflop", at: [20, 0] },
    ],
    ports: [["A", "in"], ["B", "in"], ["CLK", "in"], ["S", "out"]].map(([id, dir], i) => ({ id, dir, at: [-20, -4 * i] })),
    nets: { A: ["A", "FA.A"], B: ["B", "FA.B"], S: ["FA.S", "S"], Cnext: ["FA.Cout", "ff.D"], C: ["ff.Q", "FA.Cin"], CLK: ["CLK", "ff.CLK"] },
    modules: ripple.modules,
  };
  equal(checkCircuit(circuitSchema, circuit), [], "problems");
  const read = circuitToFsm(circuit);
  equal(read.verdict, { stateMachine: true, reasons: [] }, "verdict");
  equal(equivalent(serial, read.fsm), { equal: true }, "same machine");
});
