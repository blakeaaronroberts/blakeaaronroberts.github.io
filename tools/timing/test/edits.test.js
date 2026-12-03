// E3.1: the edits the drawn diagram will make, as pure functions on the WaveDrom value. Expected waves are worked by
// hand: a wave has one character per step; "." holds the step before; = and 2 to 9 start a data value labelled from
// `data` in order. Every edit writes compact waves, and an edit that changes nothing returns the very same value, so an
// unchanged diagram saves byte-identical (checked on every fixture at the end).

import { connect, deleteSteps, fromWaveDrom, insertSteps, isCalculatedCell, moveTransition, paintRange, renameSignal, segmentAt, setDataLabel, toWaveDrom, transitionLimits, transitionsOf } from "../src/model.js";
import { parseSource, tidy } from "../src/wave.js";
import { FIXTURES } from "./fixtures.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const one = (wave, extra = {}) => ({ signal: [{ name: "D", wave, ...extra }] });
const wave = (v, i = 0) => v.signal[i].wave;

Deno.test("transitionsOf: where a new value starts and differs, or a new data or X value starts; never inside a clock", () => {
  eq(transitionsOf({ wave: "0.1..0.." }), [2, 5]);
  eq(transitionsOf({ wave: "x=.=x" }), [1, 3, 4]);
  eq(transitionsOf({ wave: "1100" }), [2], "an explicit repeat of the same level is no change");
  eq(transitionsOf({ wave: "p..." }), []);
  eq(transitionsOf({ wave: "pp0." }), [2]);
  eq(transitionsOf({ wave: "x.x." }), [2], "two X values are drawn as two");
  eq(transitionsOf({ wave: ".01" }), [1, 2], "a leading hold is X");
  eq(transitionsOf({ wave: "0|.1" }), [3], "a gap is a hold");
  eq(transitionsOf({}), []);
});

Deno.test("segmentAt: the value a step shows, where it starts and ends, and its data label", () => {
  const sig = { wave: "x=..=x", data: ["A", "B"] };
  eq(segmentAt(sig, 2), { start: 1, end: 3, ch: "=", held: true, dataIndex: 0, label: "A" });
  eq(segmentAt(sig, 4), { start: 4, end: 4, ch: "=", held: false, dataIndex: 1, label: "B" });
  eq(segmentAt({ wave: ".1" }, 0), { start: -1, end: 0, ch: "x", held: true, dataIndex: -1, label: "" });
  eq(segmentAt({ wave: "01" }, 5), { start: 1, end: 5, ch: "1", held: true, dataIndex: -1, label: "" }, "past the end the last value holds");
  eq(segmentAt({ wave: "=.", data: "P Q" }, 1).label, "P", "data written as one string");
});

Deno.test("paintRange: one step, a run, and back again; the step after keeps its value", () => {
  let v = one("0.......");
  v = paintRange(v, 0, 3, 3, "1");
  eq(wave(v), "0..10...", "a one-step pulse: step 4 must say 0 again");
  eq(wave(paintRange(v, 0, 3, 3, "0")), "0.......", "painting it back writes the compact wave");
  eq(wave(paintRange(one("0......."), 0, 2, 5, "1")), "0.1...0.");
  eq(wave(paintRange(one("0.1...0."), 0, 0, 7, "1")), "1.......");
  eq(wave(paintRange(one("x.0.x"), 0, 2, 3, "x")), "x....", "X next to X merges");
  eq(wave(paintRange(one("0.1."), 0, 2, 2, ".")), "0..1", "a hold continues the step before");
  const held = one("0.1.");
  assert(paintRange(held, 0, 1, 1, ".") === held, "a held step painted with a hold");
  eq(wave(paintRange({ signal: [{ name: "A", wave: "0..." }, { name: "B", wave: "01" }] }, 1, 3, 3, "0"), 1), "01.0", "a short wave is padded");
});

Deno.test("paintRange: data labels stay in step with the data characters", () => {
  const two = one("x=.=x", { data: ["A", "B"] }), long = one("x=..x", { data: ["A"] });
  eq([wave(paintRange(two, 0, 2, 2, "0")), paintRange(two, 0, 2, 2, "0").signal[0].data], ["x=0=x", ["A", "B"]]);
  const split = paintRange(long, 0, 2, 2, "0");
  eq([wave(split), split.signal[0].data], ["x=0=x", ["A", "A"]], "the tail of a split value keeps its label");
  const head = paintRange(long, 0, 1, 1, "0");
  eq([wave(head), head.signal[0].data], ["x0=.x", ["A"]], "the value starts one step later, same label");
  const added = paintRange(one("0...."), 0, 1, 2, "=", "B");
  eq([wave(added), added.signal[0].data], ["0=.0.", ["B"]]);
  eq(paintRange(one("0...."), 0, 1, 2, "=").signal[0].data, undefined, "no labels, no data key");
  const over = paintRange(one("x=.=.", { data: ["A", "B"] }), 0, 2, 3, "=", "C");
  eq([wave(over), over.signal[0].data], ["x==.=", ["A", "C", "B"]]);
  const str = paintRange(one("x=.=x", { data: "A B" }), 0, 1, 1, "0");
  eq([wave(str), str.signal[0].data], ["x0==x", "A B"], "string data is read as a list and written back as a string");
  eq(paintRange(one("x=.0x", { data: "A" }), 0, 3, 3, "=").signal[0].data, ["A", ""], "an empty label needs the list form");
});

Deno.test("paintRange: calculated cells under the paint are cleared, others kept; nothing to change returns the same value", () => {
  const v = { signal: [{ name: "Q", wave: "010", calculated: { 0: "0", 1: "1", 2: "0" } }] };
  const p = paintRange(v, 0, 1, 1, "0");
  eq([wave(p), p.signal[0].calculated], ["0.0", { 0: "0", 2: "0" }], "a calculated step after the paint stays explicit");
  assert(isCalculatedCell(p.signal[0], 2));
  const r = one("1100");
  assert(paintRange(r, 0, 1, 1, "1") === r, "same level");
  const d = one("x=..x", { data: ["A"] });
  assert(paintRange(d, 0, 2, 3, "=") === d, "inside one data value");
  assert(paintRange(d, 0, 2, 3, "=", "A") === d, "same label");
  eq(paintRange(d, 0, 2, 2, "=", "Q").signal[0].data, ["Q"], "inside one value with a new label: relabels it");
  assert(paintRange(r, 0, 5, 9, "0") === r && paintRange(r, 3, 0, 0, "0") === r && paintRange({ signal: [{}] }, 0, 0, 0, "1").signal[0].wave === undefined, "out of range, no lane, a spacer");
});

Deno.test("moveTransition: the change moves to another step boundary, kept between its neighbours", () => {
  const v = one("0.1..0..");
  eq(wave(moveTransition(v, 0, 2, 4)), "0...10..");
  eq(wave(moveTransition(v, 0, 2, 6)), "0...10..", "never past the next change");
  eq(wave(moveTransition(v, 0, 2, 1)), "01...0..");
  eq(wave(moveTransition(v, 0, 2, 0)), "01...0..", "never onto the start");
  eq(transitionLimits(v.signal[0], 2), { min: 1, max: 4 });
  eq(transitionLimits(v.signal[0], 5), { min: 3, max: 7 });
  eq(wave(moveTransition(one("0.1."), 0, 2, 9)), "0..1", "the last value keeps one step");
  const d = moveTransition(one("x=.=x", { data: ["A", "B"] }), 0, 3, 2);
  eq([wave(d), d.signal[0].data], ["x==.x", ["A", "B"]], "labels stay with their values");
  const n = moveTransition(one("0.1.", { node: "..a" }), 0, 2, 3);
  eq([wave(n), n.signal[0].node], ["0..1", "...a"], "a node on the change moves with it, so its arrows follow");
  const c = moveTransition({ signal: [{ name: "Q", wave: "0.1.", calculated: { 1: "0", 3: "1" } }] }, 0, 2, 3);
  eq(c.signal[0].calculated, { 1: "0" }, "calculated steps the move touches are cleared");
  assert(moveTransition(v, 0, 1, 3) === v && moveTransition(v, 0, 2, 2) === v, "not a change, or not moved");
});

Deno.test("insertSteps: held steps go in at a step in every lane; nodes and calculated steps shift", () => {
  const v = { signal: [{ name: "A", wave: "0.1.", node: ".a..", calculated: { 2: "1" } }, { name: "B", wave: "p..." }, {}], config: { steps: 4 } };
  const d = insertSteps(v, 2, 1);
  eq(d.signal.map((s) => s.wave), ["0..1.", "p....", undefined]);
  eq([d.signal[0].node, d.signal[0].calculated, d.config.steps], [".a...", { 3: "1" }, 5]);
  eq(insertSteps(v, 0, 2).signal[0].wave, "0...1.", "at the start: after the first step, holding its value");
  eq(insertSteps(v, 4, 1).signal[0].wave, "0.1..", "at the end");
  eq(insertSteps(one("0"), 1, 99).signal[0].wave.length, 64, "64 steps at most");
  assert(insertSteps(v, 2, 0) === v);
});

Deno.test("deleteSteps: later steps keep their values; labels, nodes and arrows of removed steps go", () => {
  eq(wave(deleteSteps(one("0.1..0.."), 2, 1)), "0.1.0..");
  eq(wave(deleteSteps(one("0.1..0.."), 1, 2)), "01.0..");
  eq(wave(deleteSteps(one("0.1..0.."), 0, 3)), "1.0..", "removed from the start: the first step is explicit");
  const a = deleteSteps(one("x=..x", { data: ["A"] }), 1, 1);
  eq([wave(a), a.signal[0].data], ["x=.x", ["A"]]);
  const b = deleteSteps(one("x=.=x", { data: ["A", "B"] }), 1, 2);
  eq([wave(b), b.signal[0].data], ["x=x", ["B"]], "a value removed whole loses its label");
  const e = deleteSteps({ signal: [{ name: "A", wave: "0.1.", node: ".a.b", calculated: { 1: "0", 3: "1" } }], edge: ["a->b", "b~>b"], config: { steps: 4 } }, 1, 1);
  eq([e.signal[0].node, e.edge, e.signal[0].calculated, e.config.steps], ["..b", ["b~>b"], { 2: "1" }, 3]);
  eq(deleteSteps({ signal: [{ name: "A", wave: "0.1.", node: ".a" }], edge: ["a->a"] }, 1, 1).edge, undefined, "no arrows left, no edge key");
  eq(wave(deleteSteps(one("0.1."), 0, 9)), "1", "one step always stays (here the last, which is 1)");
  const v = one("01");
  assert(deleteSteps(v, 5, 1) === v && deleteSteps(v, 0, 0) === v);
});

Deno.test("renameSignal and setDataLabel", () => {
  const v = { signal: [{ name: "D", wave: "x=.=x", data: ["A", "B"] }, { name: "Q", wave: "0" }] };
  eq(renameSignal(v, 0, "  Din ").signal[0].name, "Din");
  assert(renameSignal(v, 0, "D") === v && renameSignal(v, 0, "Q") === v && renameSignal(v, 7, "E") === v, "same name, a name in use, no lane");
  eq(setDataLabel(v, 0, 2, "C").signal[0].data, ["C", "B"]);
  eq(setDataLabel({ signal: [{ name: "D", wave: "=.=", data: "A B" }] }, 0, 2, "Q").signal[0].data, "A Q");
  eq(setDataLabel({ signal: [{ name: "D", wave: "=.=", data: "A B" }] }, 0, 2, "Q R").signal[0].data, ["A", "Q R"]);
  assert(setDataLabel(v, 0, 0, "C") === v && setDataLabel(v, 0, 1, "A") === v, "not a data value, the same label");
});

Deno.test("connect: node letters are placed for you (reusing one already on the step) and an arrow added", () => {
  const v = { signal: [{ name: "A", wave: "01.." }, { name: "B", wave: "0..1" }] };
  const d = connect(v, { lane: 0, step: 1 }, { lane: 1, step: 3 });
  eq([d.signal[0].node, d.signal[1].node, d.edge], [".a", "...b", ["a->b"]]);
  const r = connect({ signal: [{ name: "A", wave: "01..", node: ".x" }, v.signal[1]] }, { lane: 0, step: 1 }, { lane: 1, step: 3 }, { op: "~>", label: "t_{pd}" });
  eq([r.signal[0].node, r.signal[1].node, r.edge], [".x", "...a", ["x~>a t_{pd}"]]);
  eq(connect(v, { lane: 0, step: 1 }, { lane: 1, step: 3 }, { op: "nonsense" }).edge, ["a->b"], "an unknown shape is a straight arrow");
  const spaced = { signal: [{}, v.signal[0]] };
  assert(connect(v, { lane: 0, step: 1 }, { lane: 0, step: 1 }) === v && connect(spaced, { lane: 0, step: 0 }, { lane: 1, step: 1 }) === spaced, "to itself, from a spacer");
  const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const full = { signal: [{ name: "A", wave: "0" + ".".repeat(55), node: letters }] };
  assert(connect(full, { lane: 0, step: 52 }, { lane: 0, step: 53 }) === full, "52 letters in use: nothing changes");
});

// The save path: a loaded source becomes the flat value (fromWaveDrom) and is saved as tidy(toWaveDrom(value)).
Deno.test("save-identical: on every fixture, an edit that changes nothing saves byte-identical", () => {
  for (const [name, text] of Object.entries(FIXTURES)) {
    const v = fromWaveDrom(parseSource(text).value), saved = tidy(toWaveDrom(v));
    const same = (w, what) => assert(tidy(toWaveDrom(w)) === saved, `${name}: ${what} changed the saved text`);
    v.signal.forEach((sig, si) => {
      if (typeof sig.wave !== "string") return;
      for (let step = 0; step < sig.wave.length; step++) {
        const seg = segmentAt(sig, step);
        same(paintRange(v, si, step, step, seg.ch), `painting ${sig.name} step ${step} with its own value`);
        if (seg.dataIndex >= 0) same(setDataLabel(v, si, step, seg.label), `relabelling ${sig.name} step ${step}`);
      }
      for (const t of transitionsOf(sig)) same(moveTransition(v, si, t, t), `moving ${sig.name}'s change at ${t} onto itself`);
      if (sig.name) same(renameSignal(v, si, sig.name), `renaming ${sig.name} to itself`);
    });
    same(insertSteps(v, 1, 0), "inserting no steps");
    same(deleteSteps(v, 1, 0), "deleting no steps");
  }
});

// A compact wave writes a character only where the value changes (no "1100", no gap marks); moves keep it compact, so
// a change moved to either limit and back restores the saved text exactly. (Calculated marks the move touches are cleared.)
const compact = (sig) => !sig.wave.includes("|") && JSON.stringify([...sig.wave].flatMap((c, i) => (i > 0 && c !== "." ? [i] : []))) === JSON.stringify(transitionsOf(sig));

Deno.test("save-identical: a change moved to either limit and back, on every compact lane of every fixture", () => {
  let checked = 0;
  for (const [name, text] of Object.entries(FIXTURES)) {
    const v = fromWaveDrom(parseSource(text).value), saved = tidy(toWaveDrom(v));
    v.signal.forEach((sig, si) => {
      if (typeof sig.wave !== "string" || !compact(sig) || sig.calculated) return;
      for (const t of transitionsOf(sig)) {
        const { min, max } = transitionLimits(sig, t);
        for (const to of [min, max]) {
          if (/[^. ]/.test(sig.node?.[to] ?? ".")) continue;   // landing on another node letter: that letter travels with the change on the way back
          assert(tidy(toWaveDrom(moveTransition(moveTransition(v, si, t, to), si, to, t))) === saved, `${name}: ${sig.name} ${t} -> ${to} -> ${t}`);
          checked++;
        }
      }
    });
  }
  assert(checked > 40, `only ${checked} moves checked`);
});

Deno.test("save-identical: a one-step pulse painted and painted back, on every compact level lane", () => {
  const v = fromWaveDrom(parseSource(FIXTURES.demo).value), saved = tidy(toWaveDrom(v));
  v.signal.forEach((sig, si) => {
    if (typeof sig.wave !== "string") return;
    for (let step = 0; step < sig.wave.length; step++) {
      const own = segmentAt(sig, step).ch, other = own === "1" ? "0" : "1";
      assert(tidy(toWaveDrom(paintRange(paintRange(v, si, step, step, other), si, step, step, own))) === saved, `${sig.name} step ${step}`);
    }
  });
});
