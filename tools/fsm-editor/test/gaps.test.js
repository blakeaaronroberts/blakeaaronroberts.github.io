// FSM2 remainder: don't cares marked on screen, fixes for a gap, flags that select, bit names, Moore to Mealy, and options that
// survive the project file. No browser.
import * as D from "../src/doc.js";
import { config, createConfig } from "../src/config.js";
import { mount } from "../src/index.js";
import { analyze, flagText } from "../src/analysis.js";
import { fixGaps } from "../src/gaps.js";
import { circuitOf } from "../src/circuit.js";
import { exportItems, extraFiles, timingWave } from "../src/files.js";
import { tablesOf } from "../src/tables.js";
import { toEquations } from "../src/equations.js";
import { fromSv, toSv } from "../src/sv.js";
import { tableToDoc, transitionTable } from "../src/tabled.js";
import { parseSequence, runSequence } from "../src/timing.js";
import { behaviour } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const open = async (doc) => { const p = page(), ed = await mount(p.root, { actions: false }); if (doc) ed.commit(doc); return { p, ed, status: () => p.root.querySelector(".fe-status")?.textContent ?? "" }; };
const info = (p, name) => p.root.querySelector(`[data-info="${name}"]`);
const type = (p, name, field, value) => info(p, name).fire("change", { target: { dataset: { field }, value } });
const press = (p, name, data) => { const target = { dataset: data, closest: () => target }; info(p, name).fire("click", { target }); };
/** S0 to S1 on A; S0 with A=0 and all of S1 left out. */
const gapped = (kind = "moore") => { let d = D.setMachine(D.setMachine(D.newDoc("G"), "inputs", "A"), "kind", kind); const r = D.addState(d, [300, 100]); d = D.addArc(r.doc, "S0", r.id).doc; return D.setWhen(d, "a1", "A"); };

Deno.test("a gap marked don't care is no longer a problem: equations, tables, circuit, SystemVerilog and the files all come", () => {
  for (const kind of ["moore", "mealy"]) {
    let d = gapped(kind); assert(D.problems(d).length, "a gap is a problem");
    d = fixGaps(fixGaps(d, "S0", "dontcare"), "S1", "dontcare");
    eq(D.problems(d), [], kind); eq(flagText(d), []); assert(analyze(d).complete);
    const rows = tablesOf(d).transitions.rows; eq(rows.length, 4); assert(rows[0].includes("-"), "the table shows the don't care");
    assert(toEquations(d).next[0].table.includes("-"), "the minimizer gets it");
    assert(circuitOf(d).instances ?? circuitOf(d).schema, "circuit"); assert(/'x/.test(toSv(d)), "SystemVerilog");
    assert(extraFiles(d).length >= 9, "every output");
    eq(D.toFsm(d).transitions.length, 1, "the machine file is not padded");
  }
});

Deno.test("fixGaps: stay and go to reset close every gap of one state, and only that state, with an arc that reads as an expression", () => {
  const d = gapped(), stay = fixGaps(d, "S0", "stay"), a = stay.arcs.at(-1);
  eq([a.from, a.to, a.when], ["S0", "S0", "A'"]); assert(!flagText(stay).some((t) => t.startsWith("S0")) && flagText(stay).some((t) => t.startsWith("S1")));
  const back = fixGaps(stay, "S1", "reset"), b = back.arcs.at(-1);
  eq([b.from, b.to, b.when], ["S1", "S0", "1"]); eq(D.problems(back), []);
  eq(fixGaps(back, "S1", "reset"), back, "nothing left to fix");
  let two = D.setMachine(d, "inputs", "A, B"); two = D.setWhen(two, "a1", "A B"); two = fixGaps(two, "S0", "dontcare");
  assert(two.states[0].dontCares.length === 2, `patterns are merged: ${two.states[0].dontCares}`); eq(analyze(two).unspecified.filter((u) => u.state === "S0" && !u.dc), []);
});

Deno.test("Machine pane: each gap has its fixes, one Undo step each; a flag sentence selects its state or arc", async () => {
  const { p, ed } = await open(gapped());
  for (const how of ["dontcare", "stay", "reset"]) {
    assert(new RegExp(`data-how="${how}"`).test(info(p, "machine").innerHTML), how);
    const n = flagText(ed.doc).length; press(p, "machine", { action: "gap", state: "S0", how }); eq(flagText(ed.doc).length, n - 1, how);
    ed.undo(); eq(flagText(ed.doc).length, n, "one Undo");
  }
  for (const pane of ["machine", "tables"]) { ed.select({ state: [], arc: [] }); press(p, pane, { action: "flag", state: "S1", arcs: "" }); eq(ed.selection.state, ["S1"], pane); }
  ed.commit(D.setWhen(D.addArc(ed.doc, "S0", "S0").doc, "a2", "1"));
  assert(/data-arcs="a1 a2"/.test(info(p, "machine").innerHTML), "an overlap names its arcs");
  press(p, "machine", { action: "flag", state: "S0", arcs: "a1 a2" }); eq(ed.selection.arc, ["a1", "a2"]);
});

Deno.test("Tables pane: X in Next marks a don't care, - clears it, and the arcs stay", async () => {
  const { p, ed } = await open(gapped());
  type(p, "tables", "t:0:next", "x"); eq(transitionTable(ed.doc).rows[0].status, "dontcare");
  assert(/data-field="t:0:next"[^>]*value="X"/.test(info(p, "tables").innerHTML), "shown as X");
  type(p, "tables", "t:0:next", "-"); eq(transitionTable(ed.doc).rows[0].status, "unspecified"); eq(ed.doc.arcs.length, 1);
  type(p, "tables", "t:1:next", "X"); eq(ed.doc.arcs.length, 0); eq(transitionTable(ed.doc).rows[1].status, "dontcare", "a taken row too");
});

Deno.test("choosing - for a Mealy arc's output marks it a don't care; a level unmarks it", async () => {
  const { p, ed } = await open(gapped("mealy")); ed.select({ state: [], arc: ["a1"] });
  const set = (v) => p.pane().fire("change", { target: { dataset: { field: "out:z" }, value: v } });
  set("-"); eq(ed.doc.arcs[0].dontCares, ["z"]); eq(ed.doc.arcs[0].outputs.z, "-");
  set("1"); eq(ed.doc.arcs[0].dontCares, undefined); eq(ed.doc.arcs[0].outputs.z, "1");
});

Deno.test("a removed output leaves nothing behind that stops the file opening again", () => {
  let d = D.setMachine(gapped("mealy"), "outputs", "z, y"); d = D.setOption(D.setArcDontCare(d, "a1", "y", true), "registeredOutputs", ["y"]);
  d = D.setMachine(d, "outputs", "z"); eq(D.parse(D.serialize(d)).arcs.length, 1);
  eq(D.setOption(d, "clockEdge", "falling").machine.options.clockEdge, "falling", "options still take edits");
});

Deno.test("state bit names: set, kept with the codes, refused with a sentence, dropped from the file while the width differs", async () => {
  const { p, ed, status } = await open(gapped());
  type(p, "encoding", "bits", "Q0"); eq(D.toFsm(ed.doc).encoding.bits, ["Q0"]); assert(tablesOf(fixGaps(fixGaps(ed.doc, "S0", "stay"), "S1", "stay")).codes.head.includes("Q0"));
  for (const [bad, why] of [["Q1 Q0", /1 state bit/], ["A", /also an input or output/], ["Q_a", /letter/]]) { type(p, "encoding", "bits", bad); eq(D.toFsm(ed.doc).encoding.bits, ["Q0"], bad); assert(why.test(status()), `${bad}: ${status()}`); }
  type(p, "encoding", "code:S1", "0"); type(p, "encoding", "encoding", "gray"); eq(D.toFsm(ed.doc).encoding.bits, ["Q0"], "kept by a new type of the same width");
  ed.commit(D.addState(ed.doc, [500, 300]).doc); eq(D.toFsm(ed.doc).encoding.bits, undefined, "three states need two bits"); assert(D.codeOf(ed.doc, "S0"), "still encodes");
  type(p, "encoding", "bits", "Q1, Q0"); eq(D.toFsm(ed.doc).encoding.bits, ["Q1", "Q0"]); type(p, "encoding", "bits", ""); eq(D.toFsm(ed.doc).encoding?.bits, undefined);
});

Deno.test("Moore to Mealy keeps the behaviour: outputs copied to the arcs, Stay in state made into arcs; one Undo", async () => {
  let d = D.setMachine(gapped(), "unlisted", "stay"); d = D.setStateOutput(D.setStateOutput(d, "S1", "z", "1"), "S0", "z", "-");
  const { p, ed } = await open(d), moore = transitionTable(ed.doc).rows.map((r) => [r.state, r.inputs, r.next, r.outputs.z]);
  type(p, "machine", "kind", "mealy"); eq(ed.doc.machine.unlisted, undefined); eq(flagText(ed.doc), []);
  eq(transitionTable(ed.doc).rows.map((r) => [r.state, r.inputs, r.next, r.outputs.z]), moore); eq(ed.doc.arcs[0].dontCares, ["z"], "a don't care stays one");
  ed.undo(); eq(ed.doc.machine.kind, "moore"); eq(ed.doc.arcs.length, 1);
});

Deno.test("Mealy to Moore: a state whose arcs agree takes their outputs; one whose arcs disagree is named", async () => {
  let d = gapped("mealy"); d = D.addArc(D.addArc(d, "S0", "S0").doc, "S1", "S0").doc; d = D.setArcOutput(D.setWhen(d, "a2", "A'"), "a3", "z", "1"); d = D.setWhen(d, "a3", "1");
  const { p, ed, status } = await open(d); type(p, "machine", "kind", "moore");
  eq(ed.doc.states.map((s) => s.outputs.z), ["0", "1"]); ed.undo();
  ed.commit(D.setArcOutput(ed.doc, "a1", "z", "1")); type(p, "machine", "kind", "moore"); eq(ed.doc.machine.kind, "moore"); assert(/S0/.test(status()) && !/S1/.test(status()), status());
});

Deno.test("the project keeps options, SR, don't cares, curves and label modes; an old options file still reads", () => {
  let d = fixGaps(gapped("mealy"), "S0", "dontcare"); d = D.setMachine(d, "flipflop", "sr"); d = D.setOptions(d, { clockEdge: "falling", resetStyle: "async", resetLevel: "low" });
  d = D.setLabelMode(D.setCurve(D.setArcDontCare(d, "a1", "z", true), "a1", 40), "a1", "vector");
  const files = Object.fromEntries(config.exports.projectFiles(d, { cache: new Map() }).map((f) => [f.path, f.data]));
  const back = D.readAny(files["fsm.json"], files["fsm-layout.json"], files["fsm-options.json"]);
  eq(back.machine.options, d.machine.options); eq(back.machine.flipflop, "sr"); eq(back.states, d.states);
  const strip = (a) => Object.fromEntries(Object.entries(a).sort()); eq(back.arcs.map(strip), d.arcs.map(strip));
  const old = D.readAny(files["fsm.json"], "", JSON.stringify({ schema: "fsm-options/0.1", clockEdge: "falling" })); eq(old.machine.options.clockEdge, "falling");
  eq(D.readAny(files["fsm.json"], "", "not json").machine.options, D.defaultOptions(), "a bad options file is left out");
});

Deno.test("loading the same machine again keeps its don't cares and SR flip-flop", async () => {
  const { ed } = await open(D.setMachine(fixGaps(gapped(), "S0", "dontcare"), "flipflop", "sr")); ed.load("fsm", ed.save("fsm"));
  eq(ed.doc.states[0].dontCares, ["0"]); eq(ed.doc.machine.flipflop, "sr");
});

Deno.test("an active-low reset input resets at 0 in the equations and the run, as in the SystemVerilog; a falling edge draws a falling clock", () => {
  let d = fixGaps(fixGaps(gapped(), "S0", "stay"), "S1", "stay"); d = { ...d, machine: { ...d.machine, reset_input: "r" } }; const low = D.setOption(d, "resetLevel", "low");
  const run = (x, s) => runSequence(x, parseSequence(s, ["A"], "r")).final;
  eq([run(d, "10"), run(d, "11"), run(low, "10"), run(low, "11")], ["S1", "S0", "S0", "S1"]);
  const nextOf = (x, row) => { const f = toEquations(x).next[0]; return f.table[parseInt(row, 2)]; };   // S0, A, r
  eq([nextOf(d, "010"), nextOf(d, "011"), nextOf(low, "010"), nextOf(low, "011")], ["1", "0", "0", "1"]);
  assert(timingWave(D.setOption(d, "clockEdge", "falling"), "10 10").signal[0].wave.startsWith("n")); assert(timingWave(d, "10 10").signal[0].wave.startsWith("p"));
});

Deno.test("SystemVerilog refuses a reserved word as a name", () => {
  let d = fixGaps(fixGaps(gapped(), "S0", "stay"), "S1", "stay"); assert(toSv(d));
  d = D.renameState(d, "S1", "wait"); let said = ""; try { toSv(d); } catch (e) { said = e.message; } assert(/"wait" is a SystemVerilog keyword/.test(said), said);
});

Deno.test("Equations pane: an SR equation that sets and resets at once is refused and said; state titles stay", async () => {
  let d = fixGaps(fixGaps(gapped(), "S0", "stay"), "S1", "stay"); d = D.setStateTitle(d, "S1", "Busy");
  const { p, ed, status } = await open(D.setMachine(d, "flipflop", "sr")), before = D.serialize(ed.doc), names = toEquations(ed.doc).next.map((f) => f.output);
  type(p, "equations", `eq:${names[1]}`, "1"); eq(D.serialize(ed.doc), before); assert(/S and R/.test(status()), status());
  ed.commit(D.setMachine(ed.doc, "flipflop", "d")); type(p, "equations", `eq:${toEquations(ed.doc).output_functions[0].output}`, "S0"); eq(D.state(ed.doc, "S1").title, "Busy");
});

Deno.test("SystemVerilog read back keeps the reset input's own name; the default port stays no input", () => {
  const d = fixGaps(fixGaps(gapped(), "S0", "stay"), "S1", "stay"), named = { ...d, machine: { ...d.machine, reset_input: "r" } };
  for (const level of ["high", "low"]) { const x = D.setOption(named, "resetLevel", level), back = fromSv(toSv(x)).doc; eq(back.machine.reset_input, "r", level); eq(toSv(back), toSv(x)); }
  eq(fromSv(toSv(d)).doc.machine.reset_input, undefined);
});

Deno.test("Equations pane: an output edit keeps the don't-care inputs; a next-state edit takes them all and says so", async () => {
  for (const kind of ["moore", "mealy"]) {
    const d = fixGaps(fixGaps(gapped(kind), "S0", "stay"), "S1", "dontcare"), { p, ed, status } = await open(d), rows = () => transitionTable(ed.doc).rows.map((r) => `${r.state} ${r.inputs} ${r.next} ${r.status}`), before = rows();
    const eqs = toEquations(ed.doc);
    type(p, "equations", `eq:${eqs.output_functions[0].output}`, eqs.bits[0]); eq(rows(), before, kind); eq(ed.doc.states[1].dontCares, d.states[1].dontCares, kind); eq(ed.doc.source.kind, "equations", "source");
    type(p, "equations", `eq:${eqs.next[0].output}`, "A"); assert(transitionTable(ed.doc).rows.every((r) => r.status === "ok")); assert(/don't cares are now transitions/.test(status()), status());
  }
});

Deno.test("inputs put in another order: patterns follow their names, on states and arcs", () => {
  let d = D.setMachine(gapped(), "inputs", "A, B"); d = D.addStateDontCare(D.mapArcWhen(d, "a1", ["01"]), "S0", "1-"); d = D.setMachine(d, "inputs", "B, A");
  eq(d.arcs[0].when, ["10"]); eq(d.states[0].dontCares, ["-1"]);
});

Deno.test("with Stay in state, X in the table is refused with a sentence; a mark made before does not open the row in a Mealy machine", async () => {
  const { p, ed, status } = await open(D.setMachine(gapped(), "unlisted", "stay")), before = D.serialize(ed.doc);
  type(p, "tables", "t:0:next", "X"); eq(D.serialize(ed.doc), before); assert(/Stay in state/.test(status()), status());
  ed.commit(D.addStateDontCare(ed.doc, "S0", "0")); type(p, "machine", "kind", "mealy"); eq(transitionTable(ed.doc).rows.map((r) => r.next), ["S0", "S1", "S1", "S1"]);
});

Deno.test("Equations pane: an output equation typed again changes no state, arc or row, also with a don't care that reads as an unused code", async () => {
  const next = { S0: ["S2", "S0"], S1: ["S0", "S1"], S2: [null, "S1"] };
  for (const kind of ["moore", "mealy"]) {
    let d = D.addState(gapped(kind), [200, 300]).doc;
    d = tableToDoc(d, Object.entries(next).flatMap(([state, to]) => to.map((n, x) => ({ state, inputs: String(x), next: n ?? "-", status: n ? "ok" : "dontcare", outputs: { z: String(x) } }))), { S0: { z: "0" }, S1: { z: "1" }, S2: { z: "0" } });
    const { p, ed } = await open(d), z = toEquations(d).output_functions[0], before = transitionTable(d);
    type(p, "equations", "eq:z", z.minimal.sop[0]);
    eq(ed.doc.states, d.states, kind); eq(ed.doc.arcs.map((a) => [a.id, a.from, a.to, a.when]), d.arcs.map((a) => [a.id, a.from, a.to, a.when]), kind); eq(transitionTable(ed.doc).rows, before.rows, kind);
    // An equation that splits an arc: every row has the level the equation says.
    type(p, "equations", "eq:z", z.variables.at(-1));
    const fn = toEquations(ed.doc).output_functions[0]; eq(fn.minimal.sop[0], z.variables.at(-1), kind); eq(ed.doc.states.map((s) => s.id), ["S0", "S1", "S2"], kind);
    eq(transitionTable(ed.doc).rows.map((r) => r.next), before.rows.map((r) => r.next), kind);
  }
});
