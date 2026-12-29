// Arc geometry: where each arc runs, from the states alone (no stored ports).
import * as D from "../src/doc.js";
import { distToArc, geometry, labelHalf } from "../src/arcs.js";
import { crossings } from "../src/layout.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

/** Two states, a at (0,0), b at (200,0), arcs as given as [from, to]. */
function machine(...arcs) {
  let d = D.moveState(D.newDoc("T"), "S0", -120, -120), b;
  ({ doc: d, id: b } = D.addState(d, [200, 0]));
  const ids = [];
  for (const [f, t] of arcs) { const r = D.addArc(d, f === "a" ? "S0" : b, t === "a" ? "S0" : b); d = r.doc; ids.push(r.id); }
  return { d, ids, b };
}
const kinds = (d) => [...geometry(d).values()].map((g) => g.kind);

Deno.test("one arc between two states is a straight line that starts and ends on the rims", () => {
  const { d, ids } = machine(["a", "b"]);
  const g = geometry(d).get(ids[0]);
  eq(g.kind, "line");
  const [p0, p1] = [g.samples[0], g.samples.at(-1)];
  assert(Math.abs(Math.hypot(...p0) - D.RADIUS) < 1e-6, "starts on a's rim");
  assert(Math.abs(Math.hypot(p1[0] - 200, p1[1]) - D.RADIUS) < 1e-6, "ends on b's rim");
  assert(g.arrow && g.label, "an arrow head and a label spot");
});

Deno.test("a pair of arcs, one each way, bends apart: they do not share a path", () => {
  const { d, ids } = machine(["a", "b"], ["b", "a"]);
  eq(kinds(d), ["bend", "bend"]);
  const [g1, g2] = ids.map((i) => geometry(d).get(i));
  const mid = (g) => g.samples[Math.floor(g.samples.length / 2)];
  assert(Math.abs(mid(g1)[1] - mid(g2)[1]) > 10, "mid points sit on opposite sides");
});

Deno.test("two arcs the same way bend to different sides; a third has its own path", () => {
  const { d, ids } = machine(["a", "b"], ["a", "b"], ["a", "b"]);
  const ys = ids.map((i) => { const s = geometry(d).get(i).samples; return Math.round(s[Math.floor(s.length / 2)][1]); });
  assert(new Set(ys).size === 3, `three distinct paths: ${ys}`);
});

Deno.test("a self-loop sits outside the state, away from the others; loops stack outward", () => {
  const { d, ids } = machine(["a", "a"], ["a", "a"]);
  const [g1, g2] = ids.map((i) => geometry(d).get(i));
  eq(kinds(d), ["loop", "loop"]);
  assert(g1.label[0] < -D.RADIUS && g2.label[0] < g1.label[0], `loops sit left, away from b: ${g1.label} ${g2.label}`);
});

Deno.test("distToArc: zero on the path, large far from it", () => {
  const { d, ids } = machine(["a", "b"]);
  const g = geometry(d).get(ids[0]);
  assert(distToArc(g, g.samples[3]) === 0);
  assert(distToArc(g, [100, 80]) > 60);
});

Deno.test("geometry follows the states: move one and the arc moves with it", () => {
  const { d, ids } = machine(["a", "b"]);
  const moved = D.moveState(d, "S1", 0, 100);
  assert(geometry(moved).get(ids[0]).samples.at(-1)[1] > 10, "the end is lower now");
});

// FSMLBL: no line runs through a label. The box is the label's own: 25 px tall, as wide as its drawn text.
const example = async (p) => D.readAny(await Deno.readTextFile(new URL(`../../${p}`, import.meta.url)));
/** Labels a line runs through, as "label on line"; lines are checked every px. `half` gives a label's half-width. */
function crossed(d, half) {
  const g = geometry(d), bad = [];
  const dense = (pts) => pts.slice(1).flatMap((q, i) => { const p = pts[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])) || 1; return Array.from({ length: n + 1 }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
  const lines = new Map([...g].map(([id, v]) => [id, dense(v.samples)]));
  for (const a of d.arcs) {
    const [x, y] = g.get(a.id).label, w = half(a);
    for (const [id, pts] of lines) if (pts.some((p) => Math.abs(p[0] - x) <= w && Math.abs(p[1] - y) <= 12.5)) bad.push(`${a.id} on ${id}`);
    for (const s of d.states) if (Math.hypot(Math.max(0, Math.abs(s.x - x) - w), Math.max(0, Math.abs(s.y - y) - 12.5)) < D.RADIUS) bad.push(`${a.id} on ${s.id}`);
    for (const b of d.arcs) if (b.id > a.id && Math.abs(g.get(b.id).label[0] - x) < w + half(b) && Math.abs(g.get(b.id).label[1] - y) < 25) bad.push(`${a.id} on label ${b.id}`);
  }
  return bad;
}
/** Typeset half-widths of the serial adder's labels at 25 px: "A'B' / 0", "A'B + AB' / 1", "AB / 0". */
const SERIAL_HALF = { a1: 37, a2: 71, a3: 37, a4: 37, a5: 71, a6: 37 };

Deno.test("serial adder with no layout file: no line runs through a label, loops and side labels alike", async () => {
  const d = await example("logic/adder-flagship/examples/serial-adder.fsm.json");
  eq(d.arcs.map((a) => a.id), Object.keys(SERIAL_HALF), "arcs");
  eq(crossed(d, (a) => SERIAL_HALF[a.id]), []);
});

Deno.test("the 1011 detector: a side label in another line's way slides clear", async () => {
  eq(crossed(await example("shared/src/logic/model/examples/fsm/detector_1011.json"), () => 26), []);
});

Deno.test("two loops on a state and two nested bends keep their labels clear, whichever way they point", () => {
  for (let k = 0; k < 12; k++) {
    const t = k * Math.PI / 6, at = [Math.round(400 * Math.cos(t)), Math.round(400 * Math.sin(t))];
    let d = D.newDoc("T"), b;
    d = D.moveState(d, "S0", -d.states[0].x, -d.states[0].y);
    ({ doc: d, id: b } = D.addState(d, at));
    for (const [f, to] of [["S0", "S0"], ["S0", "S0"], [b, b], [b, b], ["S0", b], ["S0", b], [b, "S0"]]) d = D.addArc(d, f, to).doc;
    d = { ...d, arcs: d.arcs.map((a) => ({ ...a, when: "AB + CD" })) };
    eq(crossed(d, () => 55), [], `direction ${k * 30} degrees:`);
  }
});

/** States at `points` (S0 first) and arcs as [from, to, when, via?]. */
function build(points, arcs) {
  let d = D.newDoc("T"); const ids = ["S0"];
  d = D.moveState(d, "S0", points[0][0] - d.states[0].x, points[0][1] - d.states[0].y);
  for (const p of points.slice(1)) { const r = D.addState(d, p); d = r.doc; ids.push(r.id); }
  for (const [f, t, , via] of arcs) d = D.addArc(d, ids[f], ids[t], via ?? []).doc;
  return { ...d, arcs: d.arcs.map((a, i) => ({ ...a, when: arcs[i][2] })) };
}

Deno.test("an arc with corners keeps its label clear on an upright leg, and its path is the stored corners", () => {
  const d = build([[0, 0], [0, 600]], [[0, 1, "AB + CD", [[300, 0], [300, 600]]]]);
  eq(crossed(d, () => 55), []);
  eq(geometry(d).get(d.arcs[0].id).path, "M 70 0 L 300 0 L 300 600 L 70 600");
  eq(crossed(build([[0, 0], [600, 0]], [[0, 0, "AB + CD", [[-200, -100], [-200, 100]]]]), () => 55), [], "a loop with corners:");
});

Deno.test("three loops with unequal labels: each goes round every label and loop inside it", () => {
  const W = { "AB' + CD + A'C": 90, A: 14, B: 14 };
  for (const whens of [["AB' + CD + A'C", "A", "B"], ["A", "AB' + CD + A'C", "B"], ["A", "B", "AB' + CD + A'C"]]) for (let k = 0; k < 12; k++) {
    const t = k * Math.PI / 6, p = [Math.round(300 * Math.cos(t)), Math.round(300 * Math.sin(t))];
    const d = build([p, [-p[0], -p[1]]], whens.map((w) => [0, 0, w]));
    eq(crossed(d, (a) => W[a.when]), [], `${whens[0]} first, ${k * 30} degrees:`);
    eq(crossings(d), 3, "only their shared ends touch");
  }
});

Deno.test("label width: XOR signs and the space between factors are counted", () => {
  const d = build([[0, 0], [0, 400]], [[0, 1, "A^B^C"]]);
  assert(labelHalf(d, d.arcs[0]) >= 59, "A^B^C");
  const six = { ...d, machine: { ...d.machine, inputs: ["A", "B", "C", "D", "E", "F"] } };
  assert(labelHalf(six, { ...d.arcs[0], when: ["000000"] }) >= 68, "six inputs");
});
