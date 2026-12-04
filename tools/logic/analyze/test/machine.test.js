// WB1.2: a sequential circuit is read as a state machine (circuit-model's circuitToFsm, pinned) and shown as text.
// Every expected value below was worked out by hand from the circuit, not copied from the output.
import { analyzeText } from "../src/analyze.js";
import { formats, resultOf } from "../src/index.js";
import { equationsOf, kindText, machineMarkdown, readMachine, refusalText, resetText, stateBits, stateTable, fsmText, cellText } from "../../../shared/src/logic/machine.js";
import { toCircuit } from "../../../shared/src/logic/model/fsm/circuit.mjs";
import { equivalent as same, checkFsm } from "../../../shared/src/logic/model/fsm/fsm.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const model = (name) => Deno.readTextFileSync(new URL(`../../../shared/src/logic/model/${name}`, import.meta.url));
const example = (n) => model(`examples/${n}.json`);
const detector = () => JSON.parse(model("examples/fsm/detector_1011.json"));
const traffic = () => JSON.parse(model("examples/fsm/traffic_light.json"));
const asText = (fsm) => JSON.stringify(toCircuit(fsm));
const analyzed = (text, options) => analyzeText(text, options);

// A small clocked circuit: `flops` D flip-flops, each D from its own input port D<i>; `extra` further input ports; `clocks` clock ports.
function flops(n, { extra = 0, clocks = 1, type = "d_flipflop" } = {}) {
  const elements = [], ports = [], nets = {};
  const clk = (k) => (k === 0 ? "CLK" : `CLK${k}`);
  for (let k = 0; k < clocks; k++) { ports.push({ id: clk(k), dir: "in", at: [0, 0] }); nets[clk(k)] = [clk(k)]; }
  for (let i = 0; i < n; i++) {
    elements.push({ id: `f${i}`, type, at: [10 * i, 0] });
    ports.push({ id: `D${i}`, dir: "in", at: [0, 0] }, { id: `Y${i}`, dir: "out", at: [0, 0] });
    nets[`D${i}`] = [`D${i}`, `f${i}.D`];
    nets[`Y${i}`] = [`f${i}.Q`, `Y${i}`];
    nets[clk(i % clocks)].push(`f${i}.CLK`);
  }
  for (let j = 0; j < extra; j++) { ports.push({ id: `X${j}`, dir: "in", at: [0, 0] }); nets[`X${j}`] = [`X${j}`]; }
  return { schema: "circuit/0.2", id: "t", elements, ports, wires: [], nets };
}

Deno.test("D flip-flop: Q+ = D (table 0101 over Q0, D), Moore, 2 states, no reset", () => {
  const r = analyzed(example("d_flipflop"));
  assert(r.verdict.sequential && r.verdict.stateMachine && !r.verdict.combinational);
  assertEquals(r.groups, []);
  const m = r.machine;
  assertEquals(m.kind, "moore");
  assertEquals(m.fsm.states.length, 2);
  assertEquals(m.fsm.transitions.length, 4);
  assertEquals(m.reset, { kind: "none", code: "0" });
  assertEquals(m.equations.next[0].variables, ["Q0", "D"]);
  assertEquals(m.equations.next[0].table, "0101");   // Q+ = D: rows (Q0,D) = 00,01,10,11 give 0,1,0,1
  assertEquals(m.equations.output_functions.map((f) => [f.output, f.table]), [["Q", "01"], ["Qn", "10"]]);
  assertEquals(stateBits(m), [{ variable: "Q0", element: "ff", type: "D flip-flop", label: "ff" }]);
  assertEquals(kindText(m), "Moore machine: the outputs depend on the state only.");
  assertEquals(resetText(m), null);
  assertEquals(r.machine.unreachable, []);
});

Deno.test("D flip-flop equations: minimal SOP of Q+ is D, the D input equation is listed once", () => {
  const m = analyzed(example("d_flipflop")).machine;
  const eq = equationsOf(m);
  assertEquals(eq.map((e) => [e.section, e.name]), [["next", "Q0+"], ["output", "Q"], ["output", "Qn"]]);   // D(Q0) equals Q0+, so only one
  assertEquals(eq[0].forms.minimal.sop[0].text, "D");
  assertEquals(eq[1].forms.minimal.sop[0].text, "Q0");
  assertEquals(eq[2].forms.minimal.sop[0].text, "Q0'");
  assertEquals(eq[0].forms.tex, "Q_{0}^{+}");
});

Deno.test("detector 1011 circuit: Mealy, 4 states, 8 transitions; every transition checked by hand", () => {
  const src = detector();
  const r = analyzed(asText(src));
  const m = r.machine;
  assertEquals([m.kind, m.fsm.states.length, m.fsm.transitions.length], ["mealy", 4, 8]);
  assertEquals(m.storage.map((s) => [s.variable, s.label]), [["Q1", "S[1]"], ["Q0", "S[0]"]]);
  // Hand check: codes 00 (nothing), 01 (1), 10 (10), 11 (101). From 11 with A = 1 the output Y is 1 and the next state is 01 (overlap).
  const t = stateTable(m);
  const at = (state, combo) => cellText(t.rows.find((x) => x.state === state).cells[combo === "0" ? 0 : 1]);
  assertEquals(at("S00", "0"), "S00 / 0"); assertEquals(at("S00", "1"), "S01 / 0");
  assertEquals(at("S01", "0"), "S10 / 0"); assertEquals(at("S01", "1"), "S01 / 0");
  assertEquals(at("S10", "0"), "S00 / 0"); assertEquals(at("S10", "1"), "S11 / 0");
  assertEquals(at("S11", "0"), "S10 / 0"); assertEquals(at("S11", "1"), "S01 / 1");
  assertEquals(m.equations.output_functions[0].table, "00000001");   // Y over Q1, Q0, A: 1 only in 111
  assertEquals(kindText(m), "Mealy machine: Y changes with A in state S11.");
  assert(same(src, m.fsm).equal, "the circuit's machine behaves as the machine it was built from");
});

Deno.test("traffic light circuit: Moore, 4 states, six outputs, one per state", () => {
  const src = traffic();
  const m = analyzed(asText(src)).machine;
  assertEquals([m.kind, m.fsm.states.length], ["moore", 4]);
  assertEquals(m.fsm.outputs, ["GA", "YA", "RA", "GB", "YB", "RB"]);
  const t = stateTable(m);
  assertEquals(t.combos, ["00", "01", "10", "11"]);   // two inputs: a column per combination
  // Hand check: in state 00 only GA and RB are on; in 11 only YB and RA.
  assertEquals(t.states.map((s) => s.outputs.join("")), ["100001", "010001", "001100", "001010"]);
  assert(same(src, m.fsm).equal);
});

Deno.test("the downloaded fsm file is valid fsm/0.1 and round-trips", () => {
  const m = analyzed(asText(detector())).machine;
  const text = fsmText(m), fsm = JSON.parse(text);
  const schema = JSON.parse(model("schema/fsm.schema.json"));
  assertEquals(checkFsm(schema, fsm).filter((x) => x.level !== "warning" && x.severity !== "warning").length, 0, JSON.stringify(checkFsm(schema, fsm)));
  assertEquals(fsm.schema, "fsm/0.1");
  assertEquals(fsm.kind, "mealy");
  assert(text.endsWith("}\n"));
});

Deno.test("a start state chosen when there is no reset changes the machine's reset code; a wrong length is ignored", () => {
  const text = example("d_flipflop");
  assertEquals(analyzed(text, { start: "1" }).machine.report.start, "1");
  assertEquals(analyzed(text, { start: "11" }).machine.report.start, "0");
});

Deno.test("unreachable codes: listed, and the don't-care switch only touches their rows (D5)", () => {
  // Two flip-flops where the second never changes: D1 = Q1 (holds), D0 = A. From 00 the reachable codes are 00 and 01.
  const c = flops(2);
  c.ports = c.ports.filter((p) => p.id !== "D1" && p.id !== "Y1"); delete c.nets.D1; delete c.nets.Y1; c.nets.H = ["f1.D", "f1.Q"];
  const r = analyzed(JSON.stringify(c));
  assert(r.machine.verdict.stateMachine, JSON.stringify(r.machine.verdict));
  const m = r.machine;
  assertEquals(m.unreachable, ["01", "11"]);   // f0 is the high bit and follows D0; f1 holds 0, so only 00 and 10 are reached
  assert(m.unreachable.length === 2, JSON.stringify(m.unreachable));
  const real = equationsOf(m), dc = equationsOf(m, { dontCare: true });
  const rows = (fn, w = 2) => [...fn.table].map((ch, i) => [i.toString(2).padStart(fn.variables.length, "0").slice(0, w), ch]);
  for (const [a, b] of real.map((e, i) => [e.fn, dc[i].fn])) {
    rows(a).forEach(([code, ch], i) => { const other = rows(b)[i][1]; if (m.unreachable.includes(code)) assertEquals(other, "-"); else assertEquals(other, ch); });
  }
});

Deno.test("refusals: each gets its plain text, and the element where there is one", () => {
  const ask = (c) => analyzed(JSON.stringify(c)).machine;
  const latch = flops(1, { type: "d_latch" });
  assert(/^Latches and feedback loops without a clock are not analyzed as state machines yet\./.test(refusalText(ask(latch))), refusalText(ask(latch)));
  assert(/Element: f0\./.test(refusalText(ask(latch))));
  const reg = { ...flops(1), elements: [{ id: "r0", type: "register", at: [0, 0] }] };
  const word = ask(reg);
  assert(!word.verdict.stateMachine);
  assert(/^Registers, counters and memories are not analyzed as state machines yet\./.test(word.refusal), word.refusal);
  assertEquals(ask(flops(2, { clocks: 2 })).refusal, "Flip-flops clocked from different nets or through a gate are not analyzed yet.");
  const nine = ask(flops(2, { extra: 5 }));
  assertEquals(nine.refusal, "A state machine takes at most 8 state bits and inputs together; this circuit has 9.");
  assert(ask(flops(3, { extra: 2 })).verdict.stateMachine, "8 variables are allowed");
  assertEquals(readMachine({ elements: [], ports: [], nets: {} }).verdict.stateMachine, false);
});

Deno.test("a circuit with stored state: the tool's load result says it stores state, and for a refusal says why", () => {
  const ok = formats.read("circuit", example("d_flipflop")).result;
  assert(!ok.shown && ok.code === "sequential" && ok.detail.machine === true);
  assertEquals(ok.message, "This circuit stores state (ff is a D flip-flop), so it has no truth table.");
  const bad = resultOf(analyzed(JSON.stringify(flops(2, { clocks: 2 }))));
  assert(bad.detail.machine === false && /clocked from different nets/.test(bad.message), bad.message);
  let threw = false;
  try { formats.write("function", analyzed(example("d_flipflop"))); } catch { threw = true; }
  assert(threw, "no function for a sequential circuit");
  assertEquals(JSON.parse(formats.fsm(analyzed(example("d_flipflop")))).schema, "fsm/0.1");
});

Deno.test("Markdown carries the verdict, state bits, state table and equations", () => {
  const md = machineMarkdown(analyzed(asText(detector())).machine, { title: "Detector" });
  for (const s of ["# Detector", "sequential: a state machine", "## State bits", "## Start state", "No reset found. Start state: 00.", "## State table", "S01 / 1", "## Next-state equations", "## Output equations"]) assert(md.includes(s), s);
});

Deno.test("combinational circuits and expressions have no machine", () => {
  for (const n of ["full_adder_gates", "comparator_2bit"]) { const r = analyzed(example(n)); assert(!r.machine && !r.verdict.stateMachine, n); }
  assert(!analyzed("Y = AB").machine);
  assert(analyzed(example("nand_sr_latch")).machine === null);
});
