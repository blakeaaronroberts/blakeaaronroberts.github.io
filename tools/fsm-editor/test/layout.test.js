// BUG36/BUG37: arc default input, and the crossing-free layout.
import * as D from "../src/doc.js";
import { crossings, untangle } from "../src/layout.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function build(points, arcs) {
  let d = D.newDoc("T");
  d = D.moveState(d, "S0", points[0][0] - d.states[0].x, points[0][1] - d.states[0].y);
  const ids = ["S0"];
  for (const p of points.slice(1)) { const r = D.addState(d, p); d = r.doc; ids.push(r.id); }
  for (const [f, t] of arcs) d = D.addArc(d, ids[f], ids[t]).doc;
  return { d, ids };
}

Deno.test("first arc from a state defaults to input 1", () => {
  const { d, ids } = build([[0, 0], [300, 0]], [[0, 1]]);
  eq(d.arcs[0].when, "1");
  void ids;
});

Deno.test("a second arc from a state that already has 1 defaults to 0", () => {
  const { d } = build([[0, 0], [300, 0], [0, 300]], [[0, 1], [0, 2]]);
  eq(d.arcs.map((a) => a.when), ["1", "0"]);
});

Deno.test("a second arc after a 0 arc defaults to 1", () => {
  let { d, ids } = build([[0, 0], [300, 0], [0, 300]], [[0, 1]]);
  d = D.setWhen(d, d.arcs[0].id, "0");
  d = D.addArc(d, ids[0], ids[2]).doc;
  eq(d.arcs.map((a) => a.when), ["0", "1"]);
});

Deno.test("a crossing-free layout is returned unchanged", () => {
  const { d } = build([[0, 0], [300, 0], [0, 300]], [[0, 1], [1, 2], [2, 0]]);
  eq(crossings(d), 0);
  eq(untangle(d).states, d.states);
});

Deno.test("two crossing arcs are untangled with the fewest moves", () => {
  // a square with both diagonals crossing: S0-S3 and S1-S2
  const { d } = build([[0, 0], [400, 0], [0, 400], [400, 400]], [[0, 3], [1, 2]]);
  assert(crossings(d) > 0, "starts crossed");
  const u = untangle(d);
  eq(crossings(u), 0);
  const moved = u.states.filter((s, i) => s.x !== d.states[i].x || s.y !== d.states[i].y).length;
  assert(moved <= 2, `moved ${moved}`);
  eq(u.arcs, d.arcs);
});

Deno.test("an arc through a third state is cleared", () => {
  const { d } = build([[0, 0], [200, 0], [400, 0]], [[0, 2]]);
  assert(crossings(d) > 0, "passes through S1");
  eq(crossings(untangle(d)), 0);
});

Deno.test("untangle is pure", () => {
  const { d } = build([[0, 0], [400, 0], [0, 400], [400, 400]], [[0, 3], [1, 2]]);
  const before = JSON.stringify(d);
  untangle(d);
  eq(JSON.stringify(d), before);
});
