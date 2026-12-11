// FSM2.1 (fsm-diagram/0.2, options, source) and FSM2.2 (analysis, tables). Pure, no DOM except the editor undo check.
import * as D from "../src/doc.js";
import { analyze, flagText } from "../src/analysis.js";
import { stateTable, tableToDoc, transitionTable } from "../src/tabled.js";
import { toTable, equivalent } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const example = async (name) => JSON.parse(await Deno.readTextFile(new URL(`../../shared/src/logic/model/examples/fsm/${name}.json`, import.meta.url)));

const counter = () => ({
  schema: "fsm/0.1", id: "c3", kind: "moore", inputs: ["E"], outputs: ["z"], reset: "S0",
  states: [...Array(8)].map((_, i) => ({ id: `S${i}`, outputs: { z: i === 7 ? "1" : "0" } })),
  transitions: [...Array(8)].flatMap((_, i) => [{ from: `S${i}`, to: `S${(i + 1) % 8}`, when: "E" }, { from: `S${i}`, to: `S${i}`, when: "E'" }]),
});
// overlap: S0 on A=1 goes to S0 and to S1 (differently); S0 on A=0 stays. Also a repeated, agreeing pair on S1.
const overlapping = () => ({
  schema: "fsm/0.1", id: "ov", kind: "mealy", inputs: ["A"], outputs: ["Y"], reset: "S0",
  states: [{ id: "S0" }, { id: "S1" }],
  transitions: [
    { from: "S0", to: "S0", when: "A'", outputs: { Y: "0" } }, { from: "S0", to: "S0", when: ["1"], outputs: { Y: "0" } }, { from: "S0", to: "S1", when: "A", outputs: { Y: "1" } },
    { from: "S1", to: "S0", when: ["-"], outputs: { Y: "0" } }, { from: "S1", to: "S0", when: "A", outputs: { Y: "0" } },
  ],
});
// gap: S0 has an arc only for A=1; S1 has none for B=1 given A=0 (two inputs).
const gappy = () => ({
  schema: "fsm/0.1", id: "gap", kind: "moore", inputs: ["A", "B"], outputs: ["Q"], reset: "S0",
  states: [{ id: "S0", outputs: { Q: "0" } }, { id: "S1", outputs: { Q: "1" } }],
  transitions: [{ from: "S0", to: "S1", when: "A" }, { from: "S1", to: "S0", when: "A'B'" }, { from: "S1", to: "S1", when: "A" }],
});
const fixtures = async () => ({ detector_1011: await example("detector_1011"), traffic_light: await example("traffic_light"), counter: counter() });
const incomplete = () => ({ overlapping: overlapping(), gappy: gappy() });

// ---- FSM2.1 ----

Deno.test("0.1 file loads with default options and diagram source; saves as 0.2 and loads again equal", async () => {
  const d1 = D.fromFsm(await example("traffic_light"));
  const old = JSON.parse(D.serialize(d1));
  old.format = "fsm-diagram/0.1"; delete old.source; delete old.machine.options;
  const loaded = D.parse(JSON.stringify(old));
  eq(loaded.format, "fsm-diagram/0.2");
  eq(loaded.machine.options, D.defaultOptions());
  eq(loaded.source, { kind: "diagram", edited: false });
  const text = D.serialize(loaded);
  eq(JSON.parse(text).format, "fsm-diagram/0.2");
  eq(D.parse(text), loaded);
  eq(D.readAny(JSON.stringify(old)), loaded, "readAny takes 0.1 too");
});

Deno.test("round trip with options, source, label mode and don't cares", async () => {
  let d = D.fromFsm(await example("detector_1011"));
  d = D.setOptions(d, { clockEdge: "falling", resetStyle: "async", resetLevel: "low", unused: "dontcare", registeredOutputs: ["Y"] });
  d = D.setSource(d, "table", true);
  d = D.setLabelMode(d, d.arcs[0].id, "vector");
  d = D.setArcDontCare(d, d.arcs[1].id, "Y", true);
  eq(d.machine.options.clockEdge, "falling");
  eq(d.arcs[1].outputs.Y, "-"); eq(d.arcs[1].dontCares, ["Y"]);
  eq(D.parse(D.serialize(d)), d);
  d = D.setArcDontCare(d, d.arcs[1].id, "Y", false);
  assert(!("dontCares" in d.arcs[1]) && d.arcs[1].outputs.Y === "0");
});

Deno.test("options never reach fsm/0.1; fsm-options text carries them", async () => {
  const d = D.setOption(D.fromFsm(await example("traffic_light")), "clockEdge", "falling");
  assert(!JSON.stringify(D.toFsm(d)).includes("falling") && !("options" in D.toFsm(d)));
  eq(JSON.parse(D.optionsText(d)), { schema: "fsm-options/0.1", ...d.machine.options });
});

Deno.test("bad options are refused: by the edits and by a file", async () => {
  const d = D.fromFsm(await example("detector_1011"));
  for (const patch of [{ clockEdge: "up" }, { resetStyle: 1 }, { nope: "x" }, { registeredOutputs: ["Q"] }, { registeredOutputs: "Y" }]) assert(D.setOptions(d, patch) === d, JSON.stringify(patch));
  assert(D.setOption(d, "resetLevel", "mid") === d);
  assert(D.setSource(d, "magic") === d && D.setLabelMode(d, d.arcs[0].id, "x") === d && D.setArcDontCare(d, "zz", "Y", true) === d && D.setArcDontCare(d, d.arcs[0].id, "Q", true) === d);
  const j = JSON.parse(D.serialize(d));
  for (const edit of [(x) => (x.machine.options = { clockEdge: "up" }), (x) => (x.machine.options = []), (x) => (x.source = { kind: "x" }), (x) => (x.arcs[0].labelMode = "x"), (x) => (x.arcs[0].dontCares = ["Q"]), (x) => (x.machine.options = { registeredOutputs: ["Q"] })]) {
    const c = JSON.parse(JSON.stringify(j)); edit(c);
    let refused = false; try { D.parse(JSON.stringify(c)); } catch { refused = true; }
    assert(refused, "a bad file was accepted");
  }
});

Deno.test("an option change is one undo step in the editor", () => {
  const p = page(), ed = createEditor(p.root, config, { actions: false, className: "fsm" });
  const before = ed.doc;
  ed.commit(D.setOptions(ed.doc, { clockEdge: "falling", resetStyle: "async" }), "Options.");
  eq(ed.doc.machine.options.clockEdge, "falling");
  ed.undo();
  eq(ed.doc.machine.options, before.machine.options);
  ed.destroy();
});

// ---- FSM2.2 ----

Deno.test("complete machines: transition table equals toTable on every fixture", async () => {
  for (const [name, fsm] of Object.entries(await fixtures())) {
    const doc = D.fromFsm(fsm), a = analyze(doc), want = toTable(D.toFsm(doc)), got = transitionTable(doc);
    eq([a.overlaps.length, a.unspecified.length, a.complete], [0, 0, true], `${name} flags`);
    eq(got.rows.map(({ state, code, inputs, next, next_code, outputs }) => ({ state, code, inputs, next, next_code, outputs })), want.rows, name);
    eq([got.bits, got.codes, got.inputs, got.outputs], [want.bits, want.codes, want.inputs, want.outputs], name);
    assert(got.rows.every((r) => r.status === "ok" && !r.dontCare.length), name);
  }
});

Deno.test("state table: codes, reset and Moore outputs", async () => {
  const t = stateTable(D.fromFsm(counter()));
  eq(t[0], { state: "S0", code: "000", reset: true, outputs: { z: "0" } });
  eq(t[7], { state: "S7", code: "111", reset: false, outputs: { z: "1" } });
  eq(stateTable(D.fromFsm(await example("detector_1011")))[1].outputs, {});
});

Deno.test("overlap flags, hand-checked", () => {
  const d = D.fromFsm(overlapping()), a = analyze(d);
  // S0, A=1: arcs 2 (S0, Y=0) and 3 (S1, Y=1) overlap and disagree. S1: both arcs take both combos and agree: A=0 arcs 4 only, A=1 arcs 4 and 5.
  eq(a.overlaps, [
    { state: "S0", inputs: "1", arcs: ["a2", "a3"], conflict: true },
    { state: "S1", inputs: "1", arcs: ["a4", "a5"], conflict: false },
  ]);
  eq(a.unspecified, []);
  const t = transitionTable(d);
  eq(t.rows.map((r) => [r.state, r.inputs, r.next, r.outputs.Y, r.status]), [["S0", "0", "S0", "0", "ok"], ["S0", "1", "S0", "0", "overlap"], ["S1", "0", "S0", "0", "ok"], ["S1", "1", "S0", "0", "overlap"]]);
  assert(flagText(d)[0].includes("S0") && flagText(d)[0].includes("disagree"));
});

Deno.test("unspecified flags, hand-checked; rows are don't care; unlisted stay covers a Moore gap", () => {
  const d = D.fromFsm(gappy()), a = analyze(d);
  // S0 takes only A=1 (AB 10, 11): gaps at 00, 01. S1: A'B' = 00 -> S0, A -> S1 (10, 11): gap at 01.
  eq(a.unspecified.map((u) => `${u.state}:${u.inputs}`), ["S0:00", "S0:01", "S1:01"]);
  assert(!a.complete && a.problems.length);
  const t = transitionTable(d), gap = t.rows.find((r) => r.state === "S1" && r.inputs === "01");
  eq([gap.next, gap.outputs, gap.status, gap.dontCare], ["-", { Q: "-" }, "unspecified", ["Q"]]);
  eq(t.rows.filter((r) => r.status === "ok").length, 5);
  const stay = D.fromFsm({ ...gappy(), unlisted: "stay" }), s = transitionTable(stay);
  eq(analyze(stay).unspecified.every((u) => u.stay), true);
  eq(s.rows.find((r) => r.state === "S0" && r.inputs === "00").next, "S0");
  eq(flagText(stay), []);
});

Deno.test("Mealy don't care only when marked (D7)", async () => {
  let d = D.fromFsm(await example("detector_1011"));
  d = D.setArcDontCare(d, d.arcs[0].id, "Y", true);
  const r = transitionTable(d).rows;
  eq([r[0].outputs.Y, r[0].dontCare], ["-", ["Y"]]);
  const raw = D.fromFsm(await example("detector_1011"));
  raw.arcs[1].outputs.Y = "-";   // a "-" level that is not marked is not counted
  eq(transitionTable(raw).rows[1].dontCare, []);
});

Deno.test("table edit round trip: unchanged table keeps the machine; an edited cell changes only that behaviour", async () => {
  for (const [name, fsm] of Object.entries(await fixtures())) {
    const d = D.fromFsm(fsm), back = tableToDoc(d, transitionTable(d).rows, Object.fromEntries(stateTable(d).map((s) => [s.state, s.outputs])));
    assert(equivalent(D.toFsm(d), D.toFsm(back)), name);
    eq(toTable(D.toFsm(back)).rows, toTable(D.toFsm(d)).rows, name);
    eq(back.source, { kind: "table", edited: true });
    eq(back.states.map((s) => [s.id, s.x, s.y]), d.states.map((s) => [s.id, s.x, s.y]), "places kept");
  }
  const d = D.fromFsm(await example("detector_1011")), rows = transitionTable(d).rows.map((r) => ({ ...r, outputs: { ...r.outputs } }));
  const i = rows.findIndex((r) => r.state === "Got1" && r.inputs === "0"); rows[i].next = "Idle";
  const e = tableToDoc(d, rows), t = toTable(D.toFsm(e)).rows;
  eq(t[2].next, "Idle"); eq(t.filter((r, k) => k !== 2).map((r) => r.next), toTable(D.toFsm(d)).rows.filter((r, k) => k !== 2).map((r) => r.next));
  rows[i].next = "Nowhere";
  let refused = false; try { tableToDoc(d, rows); } catch { refused = true; }
  assert(refused);
});

Deno.test("a gap row left as '-' stays unspecified after the round trip", () => {
  const d = D.fromFsm(gappy()), back = tableToDoc(d, transitionTable(d).rows, { S0: { Q: "0" }, S1: { Q: "1" } });
  eq(analyze(back).unspecified.map((u) => `${u.state}:${u.inputs}`), ["S0:00", "S0:01", "S1:01"]);
});

// ---- per-state don't-care list ----

Deno.test("state don't-care list: add, remove, round trip, hides the flag, shows in the table", () => {
  let d = D.fromFsm(gappy());
  assert(flagText(d).some((t) => t.startsWith("S0 has no transition for A=0 B=0")), "flagged first");
  d = D.addStateDontCare(d, "S0", "0-");
  eq(d.states[0].dontCares, ["0-"]);
  eq(D.addStateDontCare(d, "S0", "0"), d, "wrong length refused");
  eq(D.addStateDontCare(d, "S0", "0x"), d, "bad letters refused");
  eq(D.addStateDontCare(d, "S0", "0-").states[0].dontCares, ["0-"], "no duplicates");
  assert(!flagText(d).some((t) => t.startsWith("S0 ")), "S0 flags gone");
  assert(flagText(d).some((t) => t.startsWith("S1 ")), "S1 still flagged");
  const row = transitionTable(d).rows.find((r) => r.state === "S0" && r.inputs === "01");
  eq([row.status, row.next, row.outputs.Q], ["dontcare", "-", "-"]);
  eq(transitionTable(d).rows.find((r) => r.state === "S1" && r.inputs === "01").status, "unspecified");
  eq(D.parse(D.serialize(d)), d, "round trip");
  eq(D.removeStateDontCare(d, "S0", "0-").states[0].dontCares, undefined);
  eq(D.setMachine(d, "inputs", "A").states[0].dontCares, undefined, "patterns of the wrong length dropped");
  const bad = JSON.parse(D.serialize(d)); bad.states[0].dontCares = ["0"];
  let msg = ""; try { D.parse(JSON.stringify(bad)); } catch (e) { msg = e.message; }
  assert(msg.includes("don't care"), "bad file refused");
  const back = tableToDoc(D.fromFsm(gappy()), transitionTable(d).rows);
  eq(back.states[0].dontCares, ["00", "01"], "table rows with dontcare status re-enter the list");
});

// ---- FSM2.3 excitation and equations ----
import { FLIPFLOPS, apply, excitationRule, excitationTable } from "../src/excitation.js";
import { toEquations as docEquations, equationTexts } from "../src/equations.js";
import { toEquations as modelEquations } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { parse as parseExpr, evaluate } from "../../shared/src/logic/model/logic/index.mjs";

const toggle = () => ({
  schema: "fsm/0.1", id: "tg", kind: "moore", inputs: ["x"], outputs: ["z"], reset: "A",
  states: [{ id: "A", outputs: { z: "0" } }, { id: "B", outputs: { z: "1" } }],
  transitions: [{ from: "A", to: "B", when: "x" }, { from: "A", to: "A", when: "x'" }, { from: "B", to: "A", when: "x" }, { from: "B", to: "B", when: "x'" }],
});

Deno.test("excitation rules, hand-checked", () => {
  const r = (ff) => excitationRule(ff).map((x) => Object.values(x.pins).join(""));
  eq(r("d"), ["0", "1", "0", "1"]);
  eq(r("t"), ["0", "1", "1", "0"]);
  eq(r("jk"), ["0-", "1-", "-1", "-0"]);
  eq(r("sr"), ["0-", "10", "01", "-0"]);
});

Deno.test("SR never uses S=R=1 and every dash resolves to the right next state", () => {
  for (const x of excitationRule("sr")) assert(!(x.pins.S === "1" && x.pins.R === "1"), "S=R=1");
  for (const x of excitationRule("sr")) for (const S of x.pins.S === "-" ? ["0", "1"] : [x.pins.S]) for (const R of x.pins.R === "-" ? ["0", "1"] : [x.pins.R]) {
    if (S === "1" && R === "1") continue; // a dash may not be chosen as the forbidden pair
    eq(apply("sr", x.q, { S, R }), x.next, `q=${x.q} next=${x.next} S=${S} R=${R}`);
  }
  for (const ff of ["d", "jk", "t"]) for (const x of excitationRule(ff)) {
    const opts = (v) => (v === "-" ? ["0", "1"] : [v]);
    const [p1, p2] = Object.keys(x.pins);
    for (const a of opts(x.pins[p1])) for (const b of p2 ? opts(x.pins[p2]) : [null]) eq(apply(ff, x.q, { [p1]: a, ...(p2 ? { [p2]: b } : {}) }), x.next, `${ff} ${x.q}${x.next}`);
  }
});

Deno.test("toggle machine equations hand-checked for D, T, JK, SR", () => {
  const d = D.fromFsm(toggle());
  const t = (ff) => Object.fromEntries(equationTexts(docEquations(d, { flipflop: ff })).map((e) => [e.name, e.minimized]));
  eq(Object.keys(t("d")), ["S0_next", "z"]);
  eq(t("t"), { T_S0: "x", z: "S0" });
  eq(t("jk"), { J_S0: "x", K_S0: "x", z: "S0" });
  eq(t("sr"), { S_S0: "S0'x", R_S0: "S0x", z: "S0" });
  eq(t("d").S0_next === "S0'x + S0x'" || t("d").S0_next === "S0x' + S0'x", true, `D was ${t("d").S0_next}`);
  const e = docEquations(d, { flipflop: "sr" });
  eq(e.next.map((f) => f.table), ["01-0", "-001"]);
});

Deno.test("d, jk, t equal the suite's toEquations on complete machines", async () => {
  for (const f of [await example("detector_1011"), toggle(), counter()]) {
    const d = D.fromFsm(f);
    for (const ff of ["d", "jk", "t"]) {
      const mine = docEquations(d, { flipflop: ff, unused: "dontcare" }), ref = modelEquations(f, { flipflop: ff });
      eq(mine.next.map((x) => [x.output, x.table]), ref.next.map((x) => [x.output, x.table]), `${f.id} ${ff} next`);
      eq(mine.output_functions.map((x) => x.table), ref.output_functions.map((x) => x.table), `${f.id} ${ff} out`);
      eq(mine.bits, ref.bits);
    }
  }
});

Deno.test("minimized equals raw on every care row; don't cares shorten; 5-state machine uses unused codes", async () => {
  const f = await example("traffic_light");
  const d = D.fromFsm(f);
  for (const ff of FLIPFLOPS) {
    const e = docEquations(d, { flipflop: ff, unused: "dontcare" });
    for (const fn of [...e.next, ...e.output_functions]) {
      const raw = parseExpr(fn.sop), min = parseExpr(fn.minimal.sop[0]);
      [...fn.table].forEach((ch, r) => {
        if (ch === "-") return;
        const env = Object.fromEntries(fn.variables.map((n, i) => [n, (r >> (fn.variables.length - 1 - i)) & 1]));
        eq(evaluate(min, env), evaluate(raw, env), `${ff} ${fn.output} row ${r}`);
        eq(String(evaluate(min, env)), ch);
      });
    }
  }
  if (f.states.length & (f.states.length - 1)) {
    const dc = docEquations(d, { unused: "dontcare" }), rs = docEquations(d, { unused: "reset" });
    assert(dc.next.some((fn) => fn.table.includes("-")), "unused codes are dashes");
    assert(rs.next.every((fn, i) => [...fn.table].every((c, r) => dc.next[i].table[r] === "-" ? c !== "-" : c === dc.next[i].table[r])), "reset option fills only the dashes");
  }
});

Deno.test("don't-care list and unspecified rows become dashes; reset input; too many variables refused", () => {
  let d = D.fromFsm(gappy());
  d = D.addStateDontCare(d, "S0", "0-");
  const e = docEquations(d, { flipflop: "d" });
  const fn = e.next[0]; // vars S0 A B
  eq(fn.variables, ["S0", "A", "B"]);
  eq(fn.table[0b000], "-"); eq(fn.table[0b001], "-"); // S0 with A=0 is don't care
  eq(fn.table[0b010], "1"); // S0, A=1, B=0 -> S1
  eq(fn.table[0b100], "0"); // S1, A=0, B=0 -> S0, so D = 0
  const big = D.setMachine(D.fromFsm(counter()), "encoding", "one_hot");
  let msg = ""; try { docEquations(big); } catch (x) { msg = x.message; }
  assert(msg.includes("variables"), "refused");
});

// ---- FSM2.4 equations as entry ----
import { fromEquations as docFromEquations } from "../src/fromeq.js";

Deno.test("fromEquations(toEquations(f)) is equivalent to f, for every flip-flop type", async () => {
  for (const f of [await example("detector_1011"), toggle(), counter(), await example("traffic_light")]) {
    const d = D.fromFsm(f);
    for (const ff of FLIPFLOPS) for (const unused of ["dontcare", "reset"]) {
      const { doc, report } = docFromEquations(docEquations(d, { flipflop: ff, unused }));
      const r = equivalent(D.toFsm(doc), f);
      assert(r.equal, `${f.id} ${ff} ${unused}: ${r.reason}`);
      eq(doc.source, { kind: "equations", edited: true });
      eq(report.sr_conflicts, []);
      eq(D.toFsm(doc).states.map((s) => s.id).sort(), f.states.map((s) => s.id).sort(), "state names come back");
    }
  }
});

Deno.test("unreachable codes are reported in plain words; the model's walk fills the rest", async () => {
  const f = await example("traffic_light"), d = D.fromFsm(f), n = f.states.length;
  const e = docEquations(d, { flipflop: "jk", unused: "dontcare" });
  const bits = e.bits.length;
  if (n < 2 ** bits) {
    const { report } = docFromEquations(e);
    eq(report.unreachable.length, 2 ** bits - n);
    assert(report.unreachableText[0].includes("is not reached from reset"), report.unreachableText[0]);
  }
  // no names: states are named by code
  const noNames = { ...e, codes: undefined };
  const { doc } = docFromEquations(noNames);
  assert(doc.states.every((s) => /^S[01]+$/.test(s.id)), "default names S<code>");
  eq(D.toFsm(doc).states.length, n);
  // a 3-state machine in 2 bits has one unused code
  const three = D.fromFsm({ schema: "fsm/0.1", id: "t3", kind: "moore", inputs: ["x"], outputs: ["z"], reset: "A",
    states: [{ id: "A", outputs: { z: "0" } }, { id: "B", outputs: { z: "0" } }, { id: "C", outputs: { z: "1" } }],
    transitions: [{ from: "A", to: "B", when: "x" }, { from: "A", to: "A", when: "x'" }, { from: "B", to: "C", when: "1" }, { from: "C", to: "A", when: "1" }] });
  const r3 = docFromEquations(docEquations(three, { flipflop: "d", unused: "dontcare" }));
  eq(r3.report.unreachable, [{ code: "11", name: null }]);
  eq(r3.report.unreachableText, ["The code 11 is not reached from reset."]);
  assert(equivalent(D.toFsm(r3.doc), D.toFsm(three)).equal, "equivalent");
});

Deno.test("SR equations with S=R=1 on a reachable row are reported; junk input refused", () => {
  const d = D.fromFsm(toggle()), e = docEquations(d, { flipflop: "sr" });
  const bad = { ...e, next: e.next.map((f) => ({ ...f, table: "1111", minimal: { sop: ["1"] } })) };
  const { report } = docFromEquations(bad);
  assert(report.sr_conflicts.length > 0, "conflict reported");
  let msg = ""; try { docFromEquations({}); } catch (x) { msg = x.message; }
  assert(msg.includes("not equations"), msg);
});

// ---- FSM2.5 SystemVerilog ----
import { toSv, fromSv } from "../src/sv.js";

const goldenToggle = (head, regLines) => `module tg (
  input  logic clk,
  input  logic ${head},
  input  logic x,
  output logic z
);
  typedef enum logic [0:0] {
    A = 1'b0,
    B = 1'b1
  } state_t;
  state_t state, next_state;

  ${regLines[0]}
  always_ff @(${regLines[1]}) begin
    if (${regLines[2]}) state <= A;
    else state <= next_state;
  end

  // next state
  always_comb begin
    next_state = state;
    case (state)
      A: begin
        case ({x})
          1'b0: next_state = A;
          1'b1: next_state = B;
          default: ;
        endcase
      end
      B: begin
        case ({x})
          1'b0: next_state = B;
          1'b1: next_state = A;
          default: ;
        endcase
      end
    endcase
  end

  // outputs
  always_comb begin
    z = 1'bx;
    case (state)
      A: begin
        z = 1'b0;
      end
      B: begin
        z = 1'b1;
      end
      default: ;
    endcase
  end
endmodule
`;

Deno.test("SystemVerilog golden text per option", () => {
  const d = D.fromFsm(toggle());
  eq(toSv(d), goldenToggle("rst", ["// synchronous reset, active high, rising clock edge", "posedge clk", "rst"]));
  eq(toSv(d, { edge: "falling" }), goldenToggle("rst", ["// synchronous reset, active high, falling clock edge", "negedge clk", "rst"]));
  eq(toSv(d, { reset: "async" }), goldenToggle("rst", ["// asynchronous reset, active high, rising clock edge", "posedge clk or posedge rst", "rst"]));
  eq(toSv(d, { reset: "async", level: "low", edge: "falling" }), goldenToggle("rst_n", ["// asynchronous reset, active low, falling clock edge", "negedge clk or negedge rst_n", "!rst_n"]));
  eq(toSv(D.setOptions(d, { resetStyle: "async", resetLevel: "low" })), toSv(d, { reset: "async", level: "low" }), "doc options are the default");
});

Deno.test("SystemVerilog unused-state option: go to reset or don't care", () => {
  const three = D.fromFsm({ schema: "fsm/0.1", id: "t3", kind: "moore", inputs: ["x"], outputs: ["z"], reset: "A",
    states: [{ id: "A", outputs: { z: "0" } }, { id: "B", outputs: { z: "0" } }, { id: "C", outputs: { z: "1" } }],
    transitions: [{ from: "A", to: "B", when: "x" }, { from: "A", to: "A", when: "x'" }, { from: "B", to: "C", when: "1" }, { from: "C", to: "A", when: "1" }] });
  const tail = (s) => s.split("\n").filter((l) => l.includes("default: next_state"));
  eq(tail(toSv(three, { unused: "reset" })), ["      default: next_state = A;"]);
  eq(tail(toSv(three, { unused: "dontcare" })), ["      default: next_state = 'x;"]);
  eq(tail(toSv(D.fromFsm(toggle()))), [], "no unused codes, no default");
  assert(toSv(three).includes("C = 2'b10"), "enum codes");
});

Deno.test("SystemVerilog importer round trip is equivalent, for every option", async () => {
  for (const f of [await example("detector_1011"), toggle(), counter(), await example("traffic_light")]) {
    const d = D.fromFsm(f);
    for (const o of [{}, { edge: "falling", reset: "async", level: "low" }, { unused: "dontcare", reset: "async" }]) {
      const text = toSv(d, o), { doc, options } = fromSv(text);
      const r = equivalent(D.toFsm(doc), f);
      assert(r.equal, `${f.id} ${JSON.stringify(o)}: ${r.reason}`);
      eq(options.clockEdge, o.edge ?? "rising"); eq(options.resetStyle, o.reset ?? "sync"); eq(options.resetLevel, o.level ?? "high");
      eq(toSv(doc, o), text, `${f.id}: the text comes back byte for byte`);
    }
  }
});

Deno.test("SystemVerilog: don't-care rows survive; junk and unreadable machines are refused", () => {
  let d = D.fromFsm(gappy());
  d = D.addStateDontCare(D.addStateDontCare(d, "S0", "0-"), "S1", "01");
  const text = toSv(d);
  assert(text.includes("2'b00: next_state = 'x;"), "marked rows are 'x");
  assert(!text.includes("2'b10: next_state = 'x;"), "unmarked unspecified rows stay");
  const back = fromSv(text).doc;
  eq(back.states.find((s) => s.id === "S0").dontCares?.sort(), ["00", "01"]);
  let msg = ""; try { fromSv("module m;"); } catch (x) { msg = x.message; }
  assert(msg.startsWith("This is not SystemVerilog this tool wrote"), msg);
  let msg2 = ""; try { toSv(D.setWhen(D.fromFsm(toggle()), D.fromFsm(toggle()).arcs[0].id, "q &")); } catch (x) { msg2 = x.message; }
  assert(msg2.length > 0, "unreadable condition refused");
});
