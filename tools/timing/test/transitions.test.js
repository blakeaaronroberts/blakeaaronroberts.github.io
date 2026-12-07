// TM1: every pair of states (0 1 X Z data, clocks) joins with one slope, centred on the step edge, with no spike, step or gap.
import { drawTiming } from "../src/draw.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const near = (a, b) => Math.abs(a - b) < 0.03;

/** The stroked wave segments of a one-lane drawing (level lines and bar outlines; not the hatch or the tint). */
function segments(svg) {
  const out = [];
  for (const [tag] of svg.matchAll(/<path\b[^>]*stroke-linejoin="round"[^>]*>/g)) {
    for (const sub of /\bd="([^"]+)"/.exec(tag)[1].split("M").filter(Boolean)) {
      const n = [...sub.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number), p = [];
      for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
      if (sub.includes("Z")) p.push(p[0]);
      for (let i = 1; i < p.length; i++) if (!near(p[i - 1][0], p[i][0]) || !near(p[i - 1][1], p[i][1])) out.push([p[i - 1], p[i]]);
    }
  }
  return out;
}
const onSeg = ([a, b], q) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (len * len);
  return t >= -0.005 && t <= 1.005 && Math.abs((q[0] - a[0]) * dy - (q[1] - a[1]) * dx) / len < 0.03;
};
const STATES = ["0", "1", "x", "z", "=", "p", "n"];
const BAR = (c) => c === "x" || c === "=";

for (const centerTransitions of [false, true]) for (const slant of [0, 5, 12]) {
  Deno.test(`all state pairs, slant ${slant}${centerTransitions ? ", centred" : ""}: one slope at the boundary, joined, within the rails`, () => {
    for (const a of STATES) for (const b of STATES) {
      const wave = a + b + ".", r = drawTiming({ signal: [{ name: "S", wave, data: ["d", "e"] }], config: { slant } }, { width: 400, height: 60, centerTransitions });
      const g = r.geometry, l = g.lanes[0], X = l.xs[1], s = l.slope, H = l.yl - l.yh, c = X + (centerTransitions ? 0 : s / 2);
      const segs = segments(r.svg), what = `${a}->${b}`;
      for (const [p, q] of segs) {
        assert(p[1] >= l.yh - 0.03 && p[1] <= l.yl + 0.03, `${what}: outside the rails`);
        const dx = Math.abs(q[0] - p[0]), dy = Math.abs(q[1] - p[1]);
        if (dy > 0.03 && p[0] > g.x0 + s + 0.1 && q[0] < g.plotEnd - 0.1) assert(Math.abs(dx - dy * s / H) < 0.05, `${what}: slope of ${JSON.stringify([p, q])}`);
      }
      // joined: every segment end near the boundary meets another segment
      segs.forEach((seg, i) => {
        for (const e of seg) if (Math.abs(e[0] - c) <= s + 0.1) assert(segs.some((o, j) => j !== i && onSeg(o, e)), `${what}: loose end at ${e}`);
      });
      // the change happens at the boundary, not before or after it
      const slants = segs.filter(([p, q]) => Math.abs(q[1] - p[1]) > 0.03 && Math.abs((p[0] + q[0]) / 2 - c) < l.w / 4);
      for (const [p, q] of slants) assert(Math.min(p[0], q[0]) >= c - s / 2 - 0.03 && Math.max(p[0], q[0]) <= c + s / 2 + 0.03, `${what}: edge off the boundary ${JSON.stringify([p, q])}`);
      // level to level: one edge, between the two levels only (no spike to the other rail)
      const y = { 0: l.yl, 1: l.yh, z: l.ym, p: l.yh, n: l.yl };
      if (!BAR(a) && !BAR(b) && a !== "p" && a !== "n") for (const [p, q] of slants) {
        assert(Math.min(p[1], q[1]) >= Math.min(y[a], y[b]) - 0.03 && Math.max(p[1], q[1]) <= Math.max(y[a], y[b]) + 0.03, `${what}: spike`);
      }
    }
  });
}
