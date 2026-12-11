// FSM2.1 (fsm-diagram/0.2, options, source) and FSM2.2 (analysis, tables). Pure, no DOM except the editor undo check.
import * as D from "../src/doc.js";
import { analyse, flagText } from "../src/analysis.js";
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
    const doc = D.fromFsm(fsm), a = analyse(doc), want = toTable(D.toFsm(doc)), got = transitionTable(doc);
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
  const d = D.fromFsm(overlapping()), a = analyse(d);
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
  const d = D.fromFsm(gappy()), a = analyse(d);
  // S0 takes only A=1 (AB 10, 11): gaps at 00, 01. S1: A'B' = 00 -> S0, A -> S1 (10, 11): gap at 01.
  eq(a.unspecified.map((u) => `${u.state}:${u.inputs}`), ["S0:00", "S0:01", "S1:01"]);
  assert(!a.complete && a.problems.length);
  const t = transitionTable(d), gap = t.rows.find((r) => r.state === "S1" && r.inputs === "01");
  eq([gap.next, gap.outputs, gap.status, gap.dontCare], ["-", { Q: "-" }, "unspecified", ["Q"]]);
  eq(t.rows.filter((r) => r.status === "ok").length, 5);
  const stay = D.fromFsm({ ...gappy(), unlisted: "stay" }), s = transitionTable(stay);
  eq(analyse(stay).unspecified.every((u) => u.stay), true);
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
  eq(analyse(back).unspecified.map((u) => `${u.state}:${u.inputs}`), ["S0:00", "S0:01", "S1:01"]);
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
