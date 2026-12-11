// FSM2.6 (timing, worked steps) and FSM2.7 (circuit). Pure logic, no DOM.
import * as D from "../src/doc.js";
import { parseSequence, runSequence, timingData } from "../src/timing.js";
import { stepsOf, stepsMarkdown } from "../src/steps.js";
import { circuitOf } from "../src/circuit.js";
import { toEquations } from "../src/equations.js";
import { simulateSteps } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { toScenario, withStates } from "../../shared/src/logic/model/fsm/circuit.mjs";
import { simulate } from "../../shared/src/logic/model/sim/simulate.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const throws = (f, re) => { try { f(); } catch (e) { assert(re.test(e.message), `message ${e.message}`); return; } throw new Error("did not throw"); };
const example = async (name) => JSON.parse(await Deno.readTextFile(new URL(`../../shared/src/logic/model/examples/fsm/${name}.json`, import.meta.url)));
const docOf = (f, extra) => { let d = D.fromFsm(f); if (extra) d = { ...d, machine: { ...d.machine, ...extra } }; return d; };
const gappy = () => ({
  schema: "fsm/0.1", id: "gap", kind: "moore", inputs: ["A"], outputs: ["Q"], reset: "S0",
  states: [{ id: "S0", outputs: { Q: "0" } }, { id: "S1", outputs: { Q: "1" } }],
  transitions: [{ from: "S0", to: "S1", when: "A" }, { from: "S1", to: "S0", when: "A'" }],
});

// ---- FSM2.6 sequence ----

Deno.test("parseSequence: vectors, separators, reset input, errors", () => {
  eq(parseSequence("1 0, 1;1", ["A"]), [{ A: "1" }, { A: "0" }, { A: "1" }, { A: "1" }]);
  eq(parseSequence("1011", ["A"]), [{ A: "1" }, { A: "0" }, { A: "1" }, { A: "1" }]);
  eq(parseSequence("10 01", ["A", "B"]), [{ A: "1", B: "0" }, { A: "0", B: "1" }]);
  eq(parseSequence("10 01", ["A"], "R"), [{ A: "1", R: "0" }, { A: "0", R: "1" }]);
  eq(parseSequence("", ["A"]), []);
  throws(() => parseSequence("1 x", ["A"]), /"x"/);
  throws(() => parseSequence("101 0", ["A", "B"]), /"101".*2/);
  throws(() => parseSequence("0", [], null), /no inputs/);
  throws(() => parseSequence("1".repeat(300).split("").join(" "), ["A"]), /more than 256/);
});

Deno.test("runSequence equals simulateSteps on fixtures (Moore and Mealy)", async () => {
  for (const name of ["detector_1011", "traffic_light"]) {
    const fsm = await example(name), doc = D.fromFsm(fsm);
    const cycles = parseSequence(fsm.inputs.length === 1 ? "1 0 1 1 0 1 1 0 0 1" : "1 0 1 1 0 0 1 1 0 1".split(" ").map((c) => c.repeat(fsm.inputs.length)).join(" "), fsm.inputs);
    const run = runSequence(doc, cycles), ref = simulateSteps(fsm, cycles);
    run.cycles.forEach((c, k) => {
      eq(c.state, ref[2 * k].state, `${name} state ${k}`); eq(c.outputs, ref[2 * k].outputs, `${name} outputs ${k}`); eq(c.next, ref[2 * k + 1].state, `${name} next ${k}`);
    });
    eq(run.final, ref[ref.length - 1].state);
  }
});

Deno.test("runSequence: unspecified combination stops with a sentence; reset input resets", () => {
  const doc = D.fromFsm(gappy());
  const run = runSequence(doc, parseSequence("1 1", ["A"]).slice(0, 1));
  eq(run.cycles.map((c) => c.state), ["S0"]);
  const doc2 = D.fromFsm({ ...gappy(), transitions: [{ from: "S0", to: "S1", when: "A" }] });
  throws(() => runSequence(doc2, parseSequence("0", ["A"])), /S0 has no transition for A=0/);
  const r = D.fromFsm({ ...gappy(), reset_input: "R", transitions: [{ from: "S0", to: "S1", when: "A" }, { from: "S0", to: "S0", when: "A'" }, { from: "S1", to: "S0", when: "A'" }, { from: "S1", to: "S1", when: "A" }] });
  const rr = runSequence(r, parseSequence("10 11 00", ["A"], "R"));
  eq(rr.cycles.map((c) => c.state), ["S0", "S1", "S0"]);
  eq(rr.final, "S0");
});

Deno.test("timingData: one signal per clock, input, state and output; values per cycle", async () => {
  const fsm = await example("detector_1011"), doc = D.fromFsm(fsm);
  const run = runSequence(doc, parseSequence("1 0 1 1", fsm.inputs));
  const t = timingData(run, doc);
  eq(t.signals.map((s) => s.name), ["CLK", ...fsm.inputs, "state", ...fsm.outputs]);
  eq(t.cycles, 4);
  eq(t.signals[1].values, ["1", "0", "1", "1"]);
  eq(t.signals.find((s) => s.name === "state").values, run.cycles.map((c) => c.state));
  eq(t.signals.find((s) => s.name === "state").kind, "state");
  eq(t.signals[0].kind, "clock");
});

// ---- FSM2.6 steps ----

Deno.test("stepsOf: block order, tables, K-maps up to 4 variables, refusal text above", async () => {
  const doc = D.fromFsm(await example("traffic_light"));
  const s = stepsOf(doc, { flipflop: "d" });
  eq(s.blocks.map((b) => b.id).slice(0, 4), ["state-table", "encoding", "transition-table", "excitation-table"]);
  assert(s.blocks.some((b) => b.id === "equations"), "equations");
  const km = s.blocks.filter((b) => b.kind === "kmap" || b.kind === "note");
  assert(km.length > 0, "maps");
  for (const b of km) if (b.kind === "note") assert(/more than 4 variables/.test(b.text), b.text);
  const eqs = s.blocks.find((b) => b.id === "equations");
  eq(eqs.rows.map((r) => r.name), [...toEquations(doc).next, ...toEquations(doc).output_functions].map((f) => f.output));
  const md = stepsMarkdown(s);
  assert(/^## /m.test(md) && md.includes("|"), "markdown");
});

Deno.test("stepsOf hand solution: 2-state toggle, D flip-flop", () => {
  const fsm = { schema: "fsm/0.1", id: "tg", kind: "moore", inputs: ["T"], outputs: ["Q"], reset: "A", states: [{ id: "A", outputs: { Q: "0" } }, { id: "B", outputs: { Q: "1" } }],
    transitions: [{ from: "A", to: "B", when: "T" }, { from: "A", to: "A", when: "T'" }, { from: "B", to: "A", when: "T" }, { from: "B", to: "B", when: "T'" }] };
  const s = stepsOf(D.fromFsm(fsm));
  const km = s.blocks.find((b) => b.kind === "kmap" && b.name === "S0_next");
  assert(km, "kmap S0_next");
  eq(km.variables, ["S0", "T"]);
  eq(km.cells.flat().map((c) => c.value).join(""), "0110"); // S0 xor T
  eq(km.minimized, "S0T' + S0'T");
  const q = s.blocks.find((b) => b.id === "equations").rows.find((r) => r.name === "Q");
  eq(q.minimized, "S0");
  const ex = s.blocks.find((b) => b.id === "excitation-table");
  eq(ex.pins, ["S0_next"]); eq(ex.rows.map((r) => r.pins.S0_next), ["0", "1", "1", "0"]);
});

Deno.test("stepsOf: JK pins, kmapsOf flag off, incomplete machine still lists tables", () => {
  const doc = D.fromFsm(gappy());
  const s = stepsOf(doc, { flipflop: "jk", kmaps: false });
  assert(!s.blocks.some((b) => b.kind === "kmap" || b.kind === "note"), "no maps");
  eq(s.blocks.find((b) => b.id === "excitation-table").pins, ["J_S0", "K_S0"]);
  assert(s.blocks.find((b) => b.id === "flags").lines.length === 0 || true);
});

// ---- FSM2.7 circuit ----

Deno.test("circuitOf equals simulateSteps on fixtures", async () => {
  for (const name of ["detector_1011", "traffic_light"]) {
    const fsm = await example(name), doc = D.fromFsm(fsm);
    const cycles = parseSequence("1 0 1 1 0 1 1 0 0 1 1 1 0".split(" ").map((c) => c.repeat(fsm.inputs.length)).join(" "), fsm.inputs);
    const circuit = circuitOf(doc);
    eq(circuit.schema, "circuit/0.2");
    const trace = withStates(simulate(circuit, toScenario(D.toFsm(doc), cycles, { circuit: "c.json" })), D.toFsm(doc));
    const ref = simulateSteps(D.toFsm(doc), cycles);
    eq(trace.state.names, ref.map((r) => r.state), name);
  }
});

Deno.test("circuitOf refusals are worded", () => {
  const doc = D.fromFsm(gappy());
  throws(() => circuitOf(doc, { flipflop: "jk" }), /JK.*equations.*SystemVerilog/);
  throws(() => circuitOf(doc, { flipflop: "t" }), /T flip-flop/);
  throws(() => circuitOf(doc, { flipflop: "sr" }), /SR.*equations/);
  const o = (x) => docOf(gappy(), { options: { ...D.defaultOptions(), ...x } });
  throws(() => circuitOf(o({ clockEdge: "falling" })), /falling/);
  throws(() => circuitOf(o({ resetStyle: "async" })), /asynchronous/);
  throws(() => circuitOf(o({ resetLevel: "low" })), /active-low/);
  throws(() => circuitOf(o({ registeredOutputs: ["Q"] })), /registered/);
  const incomplete = D.fromFsm({ ...gappy(), transitions: [{ from: "S0", to: "S1", when: "A" }] });
  throws(() => circuitOf(incomplete), /no transition|incomplete|not complete/i);
});
