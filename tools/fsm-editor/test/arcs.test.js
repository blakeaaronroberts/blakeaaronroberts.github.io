// Arc geometry: where each arc runs, from the states alone (no stored ports).
import * as D from "../src/doc.js";
import { distToArc, geometry } from "../src/arcs.js";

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
