// E3.4: moving changes, adding and removing steps, and arrows, as DOM-free rules (commands.js, hit.js). Expected values
// are worked by hand from the waves and from draw.js (see hit.test.js: one-letter names give x0 = 28, steps 40 wide,
// a change drawn from step x to x + 5 so hit at x + 2.5; lane i spans 5 + 30i to 35 + 30i).

import { apply, atFocus, changeAt, changeTarget, edgeChoices, edgeEnds, edgeOptions, intentForKey, perform, stepsAfterDrag } from "../src/commands.js";
import { drawTiming } from "../src/draw.js";
import { hitTest } from "../src/hit.js";
import { toWaveDrom } from "../src/model.js";
import { createHistory } from "../../shared/src/history.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const json = (v) => JSON.stringify(toWaveDrom(v));
const appHistory = () => createHistory({ same: (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b) });
const geo = (v, o) => drawTiming(v, o).geometry;
const V = () => ({ signal: [{ name: "D", wave: "0.1..0.." }, { name: "Q", wave: "x=.=..x.", data: ["A", "B"] }] });
const at = (lane, step, anchor = null) => ({ lane, step, anchor });

// ---- moving a change ----

Deno.test("changeAt: the change that begins the value a step shows (none for the first value)", () => {
  const v = V();
  eq([changeAt(v, 0, 2), changeAt(v, 0, 3), changeAt(v, 0, 4), changeAt(v, 0, 5), changeAt(v, 0, 7)], [2, 2, 2, 5, 5]);
  eq([changeAt(v, 0, 0), changeAt(v, 0, 1)], [null, null], "the first value has no change before it");
  eq([changeAt(v, 1, 1), changeAt(v, 1, 2), changeAt(v, 1, 4), changeAt(v, 1, 7)], [1, 1, 3, 6], "a data value's change; the X after it");
  eq(changeAt(v, 9, 0), null);
});

Deno.test("changeTarget: the step a dragged change is nearest to, from the pointer (slope, phase and delay undone)", () => {
  const g = geo({ signal: [{ name: "D", wave: "0.1." }] });
  eq([changeTarget(g, 0, 110.5), changeTarget(g, 0, 150.5), changeTarget(g, 0, 130.5), changeTarget(g, 0, 20)], [2, 3, 2, 0], "x = step start + 2.5; 130.5 is the middle: rounds down");
  const d = geo({ signal: [{ name: "D", wave: "0.1.", delay: 0.5 }] });
  eq([changeTarget(d, 0, 130.5), changeTarget(d, 0, 170.5)], [2, 3], "delay 0.5 moves the change 20 right");
  const c = geo({ signal: [{ name: "D", wave: "0.1." }] }, { centerTransitions: true });
  eq(changeTarget(c, 0, 108), 2, "centred changes sit on the step edge");
  eq(changeTarget(g, 5, 110), null, "no such lane");
});

Deno.test("a drag of a change: hit, target, one intent, one Undo step; held between its neighbours", () => {
  const v = V(), g = geo(v), h = appHistory();
  const hit = hitTest(g, { x: 110.5, y: 20 }), t = changeTarget(g, 0, 150.5);
  eq([hit.kind, hit.step, t], ["transition", 2, 3]);
  const r = perform(h, v, { op: "move", lane: hit.lane, step: hit.step, to: t });
  eq([r.value.signal[0].wave, r.status, h.size], ["0..1.0..", "Moved the change on D to step 4.", 1]);
  eq(apply(v, { op: "move", lane: 0, step: 2, to: 99 }).value.signal[0].wave, "0...10..", "kept before the change after it");
  eq(apply(v, { op: "move", lane: 0, step: 2, to: 0 }).value.signal[0].wave, "01...0..", "kept after the first step");
  const u = perform(h, r.value, { op: "undo" });
  eq([json(u.value), h.canUndo], [json(v), false], "one Undo returns the original bytes");
});

Deno.test("keys [ and ] move the change at the focus, and the focus keeps its step", () => {
  const v = V();
  eq(intentForKey({ key: "[" }), { op: "move", by: -1 });
  eq(atFocus({ op: "move", by: 1 }, at(0, 3), v), { op: "move", lane: 0, step: 2, by: 1 }, "step 4 is held by the change at 3");
  eq(apply(v, atFocus({ op: "move", by: 1 }, at(0, 3), v)).value.signal[0].wave, "0..1.0..");
  eq(apply(v, atFocus({ op: "move", by: -1 }, at(0, 2), v)).value.signal[0].wave, "01...0..");
  eq(atFocus({ op: "move", by: 1 }, at(0, 0), v), null, "the first value has no change to move");
  const tight = { signal: [{ name: "D", wave: "01" }] };
  eq(apply(tight, atFocus({ op: "move", by: 1 }, at(0, 1), tight)), { value: tight, status: "" }, "no room: nothing changes, nothing recorded");
});

// ---- steps: the end handle, the ruler, the keys ----

Deno.test("stepsAfterDrag: the end handle's pull, in whole steps, between 1 and 64", () => {
  const g = geo({ signal: [{ name: "D", wave: "0.1." }] });
  eq([stepsAfterDrag(g, 4, 85), stepsAfterDrag(g, 4, 59), stepsAfterDrag(g, 4, -45), stepsAfterDrag(g, 4, -500), stepsAfterDrag(g, 60, 300), stepsAfterDrag(g, 4, 0)], [6, 5, 3, 1, 64, 4]);
});

Deno.test("op steps: the end handle adds steps at the end or removes them from it", () => {
  const v = { signal: [{ name: "D", wave: "0.1." }, { name: "Q", wave: "01.0" }] };
  const more = apply(v, { op: "steps", count: 6 });
  eq([json(more.value), more.status], [JSON.stringify({ signal: [{ name: "D", wave: "0.1..." }, { name: "Q", wave: "01.0.." }] }), "Added 2 steps at step 5."]);
  const fewer = apply(v, { op: "steps", count: 3 });
  eq([json(fewer.value), fewer.status], [JSON.stringify({ signal: [{ name: "D", wave: "0.1" }, { name: "Q", wave: "01." }] }), "Removed 1 step at step 4."]);
  eq(apply(v, { op: "steps", count: 4 }), { value: v, status: "" }, "no change, no status");
  const h = appHistory(), r = perform(h, v, { op: "steps", count: 6 });
  eq(h.size, 1, "one entry");
  eq(json(perform(h, r.value, { op: "undo" }).value), json(v));
});

Deno.test("Ctrl+Insert and Ctrl+Delete act at the focus, or over a Shift range; the ruler's step is the focus step", () => {
  const v = V();
  eq(atFocus({ op: "insert", count: 1 }, at(0, 3), v), { op: "insert", at: 3, count: 1 });
  eq(atFocus({ op: "insert", count: 1 }, at(0, 0), v), { op: "insert", at: 1, count: 1 }, "a step cannot go before the first");
  eq(atFocus({ op: "insert", count: 1 }, at(0, 3, 1), v), { op: "insert", at: 1, count: 3 }, "a range of three steps adds three");
  eq(atFocus({ op: "delete", count: 1 }, at(0, 3, 5), v), { op: "delete", at: 3, count: 3 });
  const ins = apply(v, atFocus({ op: "insert", count: 1 }, at(0, 3), v));
  eq([ins.value.signal[0].wave, ins.value.signal[1].wave, ins.status], ["0.1...0..", "x=..=..x.", "Added 1 step at step 4."]);
  const del = apply(v, atFocus({ op: "delete", count: 1 }, at(0, 2), v));
  eq([del.value.signal[0].wave, del.value.signal[1].wave, del.status], ["0.1.0..", "x==..x.", "Removed 1 step at step 3."], "the later steps keep their values");
});

// ---- the delay key, stubbed since E3.1 ----

Deno.test("Shift+Alt+Left and Right change the focused lane's delay by 0.05 steps", () => {
  const v = V();
  eq(atFocus(intentForKey({ key: "ArrowRight", altKey: true, shiftKey: true }), at(0, 2), v), { op: "delay", by: 0.05, lane: 0 });
  const r = apply(v, atFocus({ op: "delay", by: 0.05 }, at(0, 2), v));
  eq([r.value.signal[0].delay, r.status], [0.05, "Delay of D: 0.05 steps."]);
});

// ---- arrows ----

const A = () => ({ signal: [{ name: "D", wave: "0.1.", node: "..a" }, { name: "Q", wave: "0..1", node: "...b" }], edge: ["a~>b tpd"] });

Deno.test("edgeEnds, edgeChoices and edgeOptions read an arrow from its node letters", () => {
  const v = A();
  eq(edgeEnds(v, 0), { from: { lane: 0, step: 2 }, to: { lane: 1, step: 3 } });
  eq(edgeEnds(v, 4), null);
  eq(edgeEnds({ signal: [{ name: "D", wave: "0" }], edge: ["a->b"] }, 0), null, "a letter no lane has");
  eq(edgeChoices(v), [{ edge: 0, label: "1: D to Q" }]);
  eq(edgeOptions(v, 0), { edge: 0, shape: "~>", label: "tpd", from: "D", to: "Q" });
  eq(edgeOptions(v, 3), null);
  eq(edgeChoices({ signal: [] }), []);
});

Deno.test("an arrow dragged from one step to another is one intent and one Undo step; same step draws nothing", () => {
  const v = { signal: [{ name: "D", wave: "0.1." }, { name: "Q", wave: "0..1" }] }, h = appHistory();
  const r = perform(h, v, { op: "connect", from: { lane: 0, step: 2 }, to: { lane: 1, step: 3 } });
  eq([r.value.edge, r.value.signal[0].node, r.value.signal[1].node, r.status, h.size], [["a->b"], "..a", "...b", "Added an arrow from D to Q.", 1]);
  eq(perform(h, v, { op: "connect", from: { lane: 0, step: 2 }, to: { lane: 0, step: 2 } }), { value: v, status: "" });
  eq(h.size, 1, "an arrow from a step to itself records nothing");
  eq(json(perform(h, r.value, { op: "undo" }).value), json(v));
});

Deno.test("arrow shape, label and removal: strip edits, each one step, with a status", () => {
  const v = A(), h = appHistory();
  const shape = perform(h, v, { op: "edge", edge: 0, shape: "-|>" });
  eq([shape.value.edge, shape.status], [["a-|>b tpd"], "Arrow from D to Q: square (across, then up or down)."]);
  const label = perform(h, shape.value, { op: "edge", edge: 0, label: " t_su " });
  eq([label.value.edge, label.status], [["a-|>b t_su"], "Labelled the arrow from D to Q."]);
  const clear = apply(label.value, { op: "edge", edge: 0, label: "" });
  eq([clear.value.edge, clear.status], [["a-|>b"], "Cleared the label of the arrow from D to Q."]);
  eq(apply(v, { op: "edge", edge: 0, shape: "~>" }), { value: v, status: "" }, "the same shape: nothing");
  eq(apply(v, { op: "edge", edge: 0, label: "tpd" }), { value: v, status: "" }, "the same label: nothing");
  eq(apply(v, { op: "edge", edge: 0, shape: "??" }), { value: v, status: "" }, "not a shape");
  eq(apply(v, { op: "edge", edge: 3, label: "x" }), { value: v, status: "" }, "no such arrow");
  const gone = perform(h, label.value, { op: "edge-remove", edge: 0 });
  eq([gone.value.edge, gone.status, h.size], [undefined, "Removed the arrow from D to Q.", 3]);
  eq(apply(v, { op: "edge-remove", edge: 2 }), { value: v, status: "" });
});

Deno.test("a press on an arrow's line, away from any change, hits that arrow (index 0); with a tolerance of 0 it does not", () => {
  const v = A(), g = geo(v), pts = g.edges[0].points, k = Math.floor(pts.length / 2);
  const mid = [(pts[k - 1][0] + pts[k][0]) / 2, (pts[k - 1][1] + pts[k][1]) / 2];
  const h = hitTest(g, { x: mid[0], y: mid[1] }, { tolerance: 4 });
  eq([h.kind, h.edge], ["arrow", 0]);
  assert(hitTest(g, { x: mid[0] + 3, y: mid[1] + 3 }, { tolerance: 0 })?.kind !== "arrow", "a touch press (tolerance 0) still reaches the step under it");
});
