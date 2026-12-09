// E3.3: text typed on the drawing (names, data labels), adding, reordering and removing lanes, the lane options of the
// context strip, and the "+ Signal" menu. DOM-free (commands.js, model.js); the strip's markup is in shell.test.js.
// Expected boxes are worked by hand from draw.js (see hit.test.js): one-letter names give x0 = 28, steps 40 wide, lane i
// spans 5 + 30i to 35 + 30i.

import { apply, fieldIntent, laneAtY, laneChoices, laneOptions, perform, signalMenu, stepBox, textField } from "../src/commands.js";
import { drawTiming } from "../src/draw.js";
import { fromWaveDrom, moveLane, setCalculatedLevels, setLevelsAt, toWaveDrom } from "../src/model.js";
import { createHistory } from "../../shared/src/history.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const json = (v) => JSON.stringify(toWaveDrom(v));
// The app's own history (app.js): two values are the same edit when their JSON is.
const appHistory = () => createHistory({ same: (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b) });
// Lanes: 0 D, 1 a spacer, 2 Q (hidden wave, in group "bus"), 3 C (a clock), 4 B (data).
const V = () => ({ signal: [
  { name: "D", wave: "0.1..0.." },
  {},
  { name: "Q", wave: "0..1....", hidden: true, group: "bus" },
  { name: "C", wave: "p......." },
  { name: "B", wave: "x=.=..x.", data: ["A", "B"] },
] });

// ---- in-place text: rename and label round trips ----

Deno.test("rename round trip: typed on the drawing, one Undo step, and back to the same bytes", () => {
  const h = appHistory(), v0 = V(), before = json(v0);
  const r = perform(h, v0, fieldIntent({ kind: "name", lane: 0 }, "  Din "));
  eq([r.value.signal[0].name, r.status, h.size], ["Din", "Renamed D to Din.", 1]);
  eq(json(fromWaveDrom(toWaveDrom(r.value))), json(r.value), "the new name saves and loads unchanged");
  const back = perform(h, r.value, fieldIntent({ kind: "name", lane: 0 }, "D"));
  eq([json(back.value), back.status, h.size], [before, "Renamed Din to D.", 2], "renamed back: byte-identical");
  const u = perform(h, perform(h, back.value, { op: "undo" }).value, { op: "undo" });
  eq([json(u.value), h.canUndo], [before, false], "two undos: the original");
});

Deno.test("rename: the same name, a name in use and an empty field change nothing and record nothing", () => {
  const h = appHistory(), v = V();
  const same = perform(h, v, fieldIntent({ kind: "name", lane: 0 }, "D"));
  const used = perform(h, v, fieldIntent({ kind: "name", lane: 0 }, "C"));
  eq([same.value === v, same.status, used.value === v, used.status, h.size], [true, "", true, "C is already a signal name.", 0]);
  eq(fieldIntent({ kind: "name", lane: 0 }, "   "), null, "an empty name is a cancel: a lane keeps its name");
  eq(fieldIntent(null, "x"), null);
});

Deno.test("label round trip: the data value under a held step is labelled, one Undo step, and back to the same bytes", () => {
  const h = appHistory(), v0 = V(), before = json(v0);
  const f = textField(v0, drawTiming(v0).geometry, { op: "label-start", lane: 4, step: 2 });
  eq([f.kind, f.lane, f.step, f.text], ["label", 4, 1, "A"], "step 3 holds the value that starts at step 2");
  const r = perform(h, v0, fieldIntent(f, "A_{1}"));
  eq([r.value.signal[4].data, r.status, h.size], [["A_{1}", "B"], "Labelled the value on B at step 2.", 1]);
  eq(json(fromWaveDrom(toWaveDrom(r.value))), json(r.value), "the label saves and loads unchanged");
  const back = perform(h, r.value, fieldIntent(f, "A"));
  eq([json(back.value), h.size], [before, 2], "labelled back: byte-identical");
  const empty = perform(h, back.value, fieldIntent(f, ""));
  eq(empty.value.signal[4].data, ["", "B"], "an empty label is allowed: the value keeps its place");
});

Deno.test("the field: over the name column for a rename, over the whole data value for a label; nothing for other steps", () => {
  const v = { signal: [{ name: "D", wave: "0.1." }, { name: "B", wave: "x=.=", data: ["A", "B"] }] }, g = drawTiming(v).geometry;
  eq(textField(v, g, { op: "rename-start", lane: 1 }), { kind: "name", lane: 1, step: null, text: "B", box: { x: g.groupWidth, y: 35, w: 28 - g.groupWidth, h: 30 } });
  eq(textField(v, g, { op: "label-start", lane: 1, step: 2 }), { kind: "label", lane: 1, step: 1, text: "A", box: { x: 68, y: 35, w: 80, h: 30 } });
  eq(textField(v, g, { op: "label-start", lane: 1, step: 3 }).box, { x: 148, y: 35, w: 40, h: 30 }, "the last value runs to the end");
  eq(textField(v, g, { op: "label-start", lane: 0, step: 2 }), null, "a level has no label");
  eq(textField(v, g, { op: "rename-start", lane: 5 }), null);
  eq(textField(v, null, { op: "rename-start", lane: 0 }), null, "no drawing: no field");
  eq(stepBox(g, 0, 1), { x: 68, y: 5, w: 40, h: 30 });
});

// ---- add, reorder, remove, lane options ----

Deno.test("add from the + Signal menu: one node, every node, a spacer; a name already there changes nothing", () => {
  const h = appHistory(), v = V();
  const one = perform(h, v, { op: "add", names: ["Cout"] });
  eq([one.value.signal.at(-1), one.status, h.size], [{ name: "Cout", wave: "0......." }, "Added Cout.", 1]);
  const clk = apply(v, { op: "add", names: ["clk"] });
  eq(clk.value.signal.at(-1).wave, "p.......", "a clock's name gets a clock wave");
  const all = apply(v, { op: "add", names: ["D", "A", "Q", "S"], all: true });
  eq([all.value.signal.slice(5).map((s) => s.name), all.status], [["A", "S"], "Added every node."]);
  const had = perform(h, v, { op: "add", names: ["D"] });
  eq([had.value === v, had.status, h.size], [true, "D is already a signal.", 1]);
  const sp = apply(v, { op: "add-spacer" });
  eq([sp.value.signal.length, sp.value.signal.at(-1), sp.status], [6, {}, "Added a spacer."]);
  eq(apply(v, { op: "add", names: [" "] }).value === v, true, "a blank name adds nothing");
});

Deno.test("the + Signal menu lists the circuit's nodes and marks the ones already in the diagram", () => {
  eq(signalMenu(V(), ["A", "D", "C", "A"]), [{ name: "A", present: false }, { name: "D", present: true }, { name: "C", present: true }]);
  eq(signalMenu(V(), []), []);
  eq(signalMenu(null, ["X"]), [{ name: "X", present: false }]);
});

Deno.test("reorder: Alt+arrows move a lane one place; a drag of its grip moves it to the lane dropped on; the ends hold", () => {
  const v = V();
  const up = apply(v, { op: "reorder", lane: 3, by: -1 });
  eq([up.value.signal.map((s) => s.name ?? "-"), up.status], [["D", "-", "C", "Q", "B"], "Moved C up."]);
  eq(apply(v, { op: "reorder", lane: 0, by: -1 }).value === v, true, "the first lane holds");
  const drag = apply(v, { op: "reorder", lane: 4, to: 0 });
  eq([drag.value.signal.map((s) => s.name ?? "-"), drag.status], [["B", "D", "-", "Q", "C"], "Moved B up."], "a move, not a swap");
  eq(apply(v, { op: "reorder", lane: 0, to: 3 }).value.signal.map((s) => s.name ?? "-"), ["-", "Q", "C", "D", "B"]);
  eq(apply(v, { op: "reorder", lane: 2, to: 2 }).value === v, true, "dropped where it was: nothing");
  eq(moveLane(v, 1, 9) === v && moveLane(v, 9, 0) === v, true, "out of range: the same value");
  const g = drawTiming(v).geometry;
  eq([laneAtY(g, 0), laneAtY(g, 20), laneAtY(g, 36), laneAtY(g, 140), laneAtY(g, 999)], [0, 0, 1, 4, 4], "the lane under a point, clamped to the first and last");
});

Deno.test("remove: a signal or a spacer, one Undo step", () => {
  const h = appHistory(), v = V();
  const r = perform(h, v, { op: "remove", lane: 0 });
  eq([r.value.signal.length, r.value.signal[0], r.status, h.size], [4, {}, "Removed D.", 1]);
  eq(apply(v, { op: "remove", lane: 1 }).status, "Removed the spacer.");
  eq(apply(v, { op: "remove", lane: 9 }).value === v, true);
  eq(json(perform(h, r.value, { op: "undo" }).value), json(v));
});

Deno.test("lane options: clock, period, phase, group, delay, hide wave and hide name, each one Undo step with a status", () => {
  const h = appHistory(), v = V();
  const steps = [
    [{ lane: 0, key: "clock", value: true }, (s) => s.wave === "p.......", "Made D a clock."],
    [{ lane: 3, key: "clock", value: false }, (s) => s.wave === "0.......", "Made C a plain signal."],
    [{ lane: 0, key: "period", value: "2" }, (s) => s.period === 2, "Period of D: 2."],
    [{ lane: 0, key: "phase", value: "0.5" }, (s) => s.phase === 0.5, "Phase of D: 0.5."],
    [{ lane: 0, key: "group", value: " bus " }, (s) => s.group === "bus", "Group of D: bus."],
    [{ lane: 0, key: "delay", value: "0.25" }, (s) => s.delay === 0.25, "Delay of D: 0.25 steps."],
    [{ lane: 0, key: "hidden", value: true }, (s) => s.hidden === true, "Hid the wave of D."],
    [{ lane: 2, key: "hidden", value: false }, (s) => s.hidden === undefined, "Showed the wave of Q."],
    [{ lane: 0, key: "hideName", value: true }, (s) => s.hideName === true, "Hid the name of D."],
    [{ lane: 2, key: "group", value: "" }, (s) => s.group === undefined, "Group of Q: none."],
  ];
  for (const [i, ok, status] of steps) {
    const before = h.size, r = perform(h, v, { op: "prop", ...i });
    assert(ok(r.value.signal[i.lane]), `${status} changed the lane: ${JSON.stringify(r.value.signal[i.lane])}`);
    eq([r.status, h.size], [status, before + 1], status);
  }
  for (const i of [{ lane: 3, key: "clock", value: true }, { lane: 0, key: "period", value: "1" }, { lane: 0, key: "hidden", value: false }, { lane: 1, key: "period", value: "2" }, { lane: 0, key: "colour", value: "red" }]) {
    const r = perform(h, v, { op: "prop", ...i });
    eq([r.value === v, r.status], [true, ""], `unchanged: ${JSON.stringify(i)}`);
  }
});

Deno.test("the strip's state for a lane: its options, and whether it can move; a spacer has only move and remove", () => {
  const v = V();
  eq(laneOptions(v, 3), { lane: 3, kind: "signal", name: "C", clock: true, period: 1, phase: 0, group: "", delay: 0, hidden: false, hideName: false, data: false, plain: false, first: false, last: false });
  eq([laneOptions(v, 2).hidden, laneOptions(v, 2).group], [true, "bus"]);
  eq(laneOptions(v, 4).data, true, "a lane with data values: Label is offered");
  eq(laneOptions(v, 1), { lane: 1, kind: "spacer", name: "", first: false, last: false });
  eq([laneOptions(v, 0).first, laneOptions(v, 4).last], [true, true]);
  eq(laneOptions(v, 9), null);
  eq(laneChoices(v), [{ lane: 0, label: "1: D" }, { lane: 1, label: "2: spacer" }, { lane: 2, label: "3: Q" }, { lane: 3, label: "4: C" }, { lane: 4, label: "5: B" }]);
});

// ---- Blake's decision (2026-12-03): levels the schematic pushes are Undo steps in the timing pane ----

Deno.test("levels pushed from the schematic (a frame's levels, calculated levels) are one Undo step each in the timing history", () => {
  const h = appHistory(), v0 = { signal: [{ name: "D", wave: "0..." }, { name: "Q", wave: "x...", calculated: { 0: "x", 1: "x", 2: "x", 3: "x" } }] };
  // A frame edit in the schematic: setSignalLevels(step, levels) in app.js.
  const frame = setLevelsAt(v0, 2, { D: "1", Q: "0", Nope: "1", Bad: "?" });
  eq([frame.value.signal[0].wave, frame.updated, frame.missing], ["0.1.", 1 + 1, ["Nope"]], "the step is set as before E3.3 (setCell)");
  assert(h.record(v0, frame.value), "the app's commit records it");
  // Calculated levels: setCalculatedLevels(updates) in app.js.
  const calc = setCalculatedLevels(frame.value, { Q: { 0: "0", 1: "1" } });
  assert(h.record(frame.value, calc), "recorded");
  assert(!h.record(calc, setCalculatedLevels(calc, { Q: { 0: "0", 1: "1" } })), "the same levels again: no empty Undo step");
  eq(h.size, 2);
  eq(json(h.undo(calc)), json(frame.value), "Undo: the calculated levels go");
  eq(json(h.undo(frame.value)), json(v0), "Undo again: the frame's levels go");
  eq(setLevelsAt(v0, 1, { Nope: "1" }), { value: v0, updated: 0, missing: ["Nope"] }, "nothing matched: the same value");
  eq(setLevelsAt(v0, 5, { D: "1" }).value.signal[0].wave, "0....1", "a step past the end adds steps");
});

// ---- FX2: renaming a lane that is a circuit node renames the circuit's net label (one name everywhere) ----

// A stand-in for the editor's net rename: it records the calls, refuses a name the circuit already has.
const circuit = (names) => {
  const calls = [];
  return { calls, nodes: names, rename: (from, to) => { calls.push([from, to]); if (names.includes(to)) return { error: `${to} is already a signal name.` }; names.splice(names.indexOf(from), 1, to); return { ok: true }; } };
};

Deno.test("linked rename: a lane that is a circuit node asks the circuit to rename its net, then renames the lane, one Undo step", () => {
  const h = appHistory(), c = circuit(["D", "C", "Q"]), v0 = V();
  const r = perform(h, v0, fieldIntent({ kind: "name", lane: 0 }, " X "), c);
  eq([r.value.signal[0].name, r.status, h.size, c.calls], ["X", "Renamed D to X.", 1, [["D", "X"]]]);
  eq(c.nodes, ["X", "C", "Q"], "the circuit has the new name and not the old one");
});

Deno.test("linked rename round trip: renamed and renamed back is byte-identical in the diagram and the circuit's names", () => {
  const h = appHistory(), c = circuit(["D", "C", "Q"]), v0 = V(), before = json(v0);
  const r = perform(h, v0, fieldIntent({ kind: "name", lane: 0 }, "X"), c);
  const back = perform(h, r.value, fieldIntent({ kind: "name", lane: 0 }, "D"), c);
  eq([json(back.value), c.nodes, c.calls], [before, ["D", "C", "Q"], [["D", "X"], ["X", "D"]]]);
});

Deno.test("linked rename: a name the circuit already has is refused with a status, and nothing changes or records", () => {
  const h = appHistory(), c = circuit(["D", "C", "Q", "Z"]), v0 = V();
  const used = perform(h, v0, fieldIntent({ kind: "name", lane: 0 }, "Z"), c);   // Z is a circuit node with no lane yet
  eq([used.value === v0, used.status, h.size, c.nodes], [true, "Z is already a signal name.", 0, ["D", "C", "Q", "Z"]]);
  const lane = perform(h, v0, fieldIntent({ kind: "name", lane: 0 }, "C"), c);   // C is another lane: refused by the diagram, the circuit is not asked
  eq([lane.value === v0, lane.status, c.calls.length], [true, "C is already a signal name.", 1]);
});

Deno.test("rename of a lane that is not a circuit node, or with no circuit linked, only renames the lane", () => {
  const c = circuit(["C", "Q"]);
  const r = perform(appHistory(), V(), fieldIntent({ kind: "name", lane: 0 }, "X"), c);
  eq([r.value.signal[0].name, c.calls], ["X", []]);
  const plain = perform(appHistory(), V(), fieldIntent({ kind: "name", lane: 0 }, "X"));
  eq(plain.value.signal[0].name, "X");
});

Deno.test("TM4: laneOptions says when a lane uses WaveDrom's <...> syntax, and the plain op rewrites it", () => {
  const v = { signal: [{ name: "D", wave: "0<1>0" }, { name: "C", wave: "p..." }] };
  eq(laneOptions(v, 0).plain, true);
  eq(laneOptions(v, 1).plain, false);
  const r = apply(v, { op: "plain", lane: 0 });
  eq(r.value.signal[0].wave, "0.10.");
  eq(r.value.signal[0].period, 0.5);
  eq(r.status, "D is now plain: period 0.5, one character per half step.");
  eq(apply(v, { op: "plain", lane: 1 }).value === v, true, "a lane without it is untouched");
  eq(apply({ signal: [{ name: "X", wave: "0<1>0", period: 0.3 }] }, { op: "plain", lane: 0 }).status, "X cannot be converted: its period is not a whole number of half steps.");
});
