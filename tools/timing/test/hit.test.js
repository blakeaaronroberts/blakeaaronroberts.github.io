// E3.1: hit testing on the drawing's own geometry. Expected positions are worked by hand from draw.js:
//   name column = ceil(chars * 12 * 0.6) + 8 (+ 18 per group level); x0 = name column + 12;
//   natural width = name column + 12 + steps * 40 * hscale + 10, natural height = lanes * 30 + 10;
//   step width = (width - x0 - 10) / steps; lane i spans 5 + 30i to 5 + 30(i + 1);
//   step i of a lane starts at x0 + (i - phase + delay) * step width * period;
//   a change is drawn from that x to x + slope, slope = min(slant, 0.15 * step width), so it is hit at x + slope / 2.
// Blake's click rule (2026-12-03): a left click cycles a step's level and a right click opens a menu of every level, so a
// cell hit carries the step and its value, not an upper or lower half.

import { drawTiming } from "../src/draw.js";
import { hitTest } from "../src/hit.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const geo = (v, o) => drawTiming(v, o).geometry;
const at = (g, x, y, o) => hitTest(g, { x, y }, o);
const pick = (h, ...keys) => h && Object.fromEntries(keys.map((k) => [k, h[k]]));

Deno.test("geometry: per-lane y and each step's x after period, phase and delay; the plot end; the drawing is unchanged", () => {
  const v = { signal: [{ name: "C", wave: "01", period: 2 }, { name: "D", wave: "0.1.", delay: 0.5 }] };
  const r = drawTiming(v), g = r.geometry;
  eq([g.x0, g.stepW, g.laneH, g.top, g.plotEnd, g.lanesTop, g.lanesBottom, g.slope, g.width, g.height], [28, 40, 30, 5, 188, 5, 65, 5, 198, 70]);
  eq(pick(g.lanes[0], "top", "bottom", "yh", "yl", "ym", "w", "xs"), { top: 5, bottom: 35, yh: 10.1, yl: 29.9, ym: 20, w: 80, xs: [28, 108, 188] });
  eq(pick(g.lanes[1], "top", "w", "xs", "delay"), { top: 35, w: 40, xs: [48, 88, 128, 168, 208], delay: 0.5 });
  assert(!r.svg.includes("NaN"));
});

Deno.test("hit: hscale 1, slant 5: a change, a cell, the name, the end handle, the ruler; nothing outside", () => {
  const g = geo({ signal: [{ name: "D", wave: "0.1." }] });
  eq(pick(at(g, 110.5, 20), "kind", "lane", "step"), { kind: "transition", lane: 0, step: 2 }, "the change from 0 to 1 at step 2, drawn from 108 to 113");
  eq(at(g, 114, 20).kind, "transition", "3.5 px away: within the 4 px tolerance");
  eq(pick(at(g, 115, 20), "kind", "lane", "step", "value", "held"), { kind: "cell", lane: 0, step: 2, value: "1", held: false });
  eq(pick(at(g, 50, 12), "kind", "step", "value"), { kind: "cell", step: 0, value: "0" });
  eq(pick(at(g, 150, 25), "kind", "step", "value", "held"), { kind: "cell", step: 3, value: "1", held: true });
  eq(at(g, 115, 20, { tolerance: 22 }).kind, "transition", "touch: a 44 px hit area");
  eq(at(g, 10, 20), { kind: "name", lane: 0 });
  eq(at(g, 185, 20).kind, "end", "the end of the last step, x = 188");
  eq(pick(at(g, 183, 20), "kind", "step"), { kind: "cell", step: 3 });
  eq(at(g, 100, 2), { kind: "ruler", step: 1, boundary: 2, band: "head" });
  eq(at(g, 100, 38), { kind: "ruler", step: 1, boundary: 2, band: "foot" });
  eq(at(g, 188, 2).step, 3, "the ruler's last step");
  eq([at(g, 300, 20), at(g, -1, 20)], [null, null]);
});

Deno.test("hit: hscale 2 doubles the step width; slant 0 puts the change on the step edge", () => {
  const h2 = geo({ signal: [{ name: "D", wave: "0.1." }], config: { hscale: 2 } });
  eq([h2.stepW, h2.plotEnd, h2.lanes[0].xs[2]], [80, 348, 188]);
  eq(pick(at(h2, 190.5, 20), "kind", "step"), { kind: "transition", step: 2 });
  eq(pick(at(h2, 150, 20), "kind", "step", "value", "held"), { kind: "cell", step: 1, value: "0", held: true });
  eq(at(h2, 346, 20).kind, "end");
  const s0 = geo({ signal: [{ name: "D", wave: "0.1." }], config: { slant: 0 } });
  eq(s0.slope, 0);
  eq(pick(at(s0, 108, 20), "kind", "step"), { kind: "transition", step: 2 });
  eq(at(s0, 111, 20).kind, "transition");
  eq(pick(at(s0, 113, 20), "kind", "step"), { kind: "cell", step: 2 });
  const s0h2 = geo({ signal: [{ name: "D", wave: "0.1." }], config: { slant: 0, hscale: 2 } });
  eq(pick(at(s0h2, 188, 20), "kind", "step"), { kind: "transition", step: 2 });
  eq(pick(geo({ signal: [{ name: "D", wave: "0.1." }] }, { centerTransitions: true }) && at(geo({ signal: [{ name: "D", wave: "0.1." }] }, { centerTransitions: true }), 108, 20), "kind", "step"), { kind: "transition", step: 2 }, "centred changes sit on the edge");
});

Deno.test("hit: period 2 lanes count their own steps; delay 0.5 shifts a lane half a step right", () => {
  const g = geo({ signal: [{ name: "C", wave: "01", period: 2 }, { name: "D", wave: "0.1." }] });
  eq(pick(at(g, 110.5, 20), "kind", "lane", "step"), { kind: "transition", lane: 0, step: 1 }, "C changes at its step 1, x = 108");
  eq(pick(at(g, 110.5, 50), "kind", "lane", "step"), { kind: "transition", lane: 1, step: 2 });
  eq(pick(at(g, 150, 20), "kind", "lane", "step"), { kind: "cell", lane: 0, step: 1 }, "(150 - 28) / 80 = 1.5");
  eq(pick(at(g, 150, 50), "kind", "lane", "step"), { kind: "cell", lane: 1, step: 3 }, "(150 - 28) / 40 = 3.05");
  eq(pick(at(g, 60, 20), "kind", "step"), { kind: "cell", step: 0 });
  const d = geo({ signal: [{ name: "D", wave: "0.1.", delay: 0.5 }] });
  eq(pick(at(d, 130.5, 20), "kind", "step"), { kind: "transition", step: 2 }, "128 + 2.5");
  eq([60, 40, 180].map((x) => at(d, x, 20).step), [0, 0, 3], "0.8 - 0.5; before the first step: step 0; 3.8 - 0.5");
  const all = geo({ signal: [{ name: "C", wave: "01", period: 2, delay: 0.5 }], config: { slant: 0, hscale: 2 } });
  eq([all.stepW, all.lanes[0].xs], [80, [108, 268, 428]]);
  eq(pick(at(all, 268, 20), "kind", "step"), { kind: "transition", step: 1 });
  eq([200, 300].map((x) => at(all, x, 20).step), [0, 1]);
});

Deno.test("hit: data values, groups, spacers and hidden lanes", () => {
  const b = geo({ signal: [{ name: "B", wave: "x=.=", data: ["A", "B"] }] });
  eq(pick(at(b, 125, 20), "kind", "step", "value", "held", "data"), { kind: "cell", step: 2, value: "=", held: true, data: { index: 0, from: 1, to: 2, label: "A" } });
  eq(at(b, 50, 20).data, null);
  const gr = geo({ signal: [["G", { name: "A", wave: "01" }]] });
  eq([gr.groupWidth, gr.x0], [18, 46]);
  eq([at(gr, 10, 20), at(gr, 25, 20)], [null, { kind: "name", lane: 0 }]);
  const sp = geo({ signal: [{ name: "A", wave: "01" }, {}, { name: "H", wave: "10", hidden: true }] });
  eq([at(sp, 60, 50), at(sp, 10, 50), at(sp, 60, 80), at(sp, 10, 80)], [{ kind: "lane", lane: 1 }, { kind: "lane", lane: 1 }, { kind: "lane", lane: 2 }, { kind: "name", lane: 2 }]);
});

Deno.test("hit: arrows by their line and by their label; a change under an arrow end wins", () => {
  // a sits on A's change at step 1: (28 + 40 + 2.5, 20); b on B's change at step 3: (28 + 120 + 2.5, 50).
  const v = { signal: [{ name: "A", wave: "01..", node: ".a.." }, { name: "B", wave: "0..1", node: "...b" }], edge: ["a->b"] };
  const g = geo(v);
  eq(g.nodes, { a: [70.5, 20], b: [150.5, 50] });
  eq(pick(g.edges[0], "index", "from", "to", "type", "points"), { index: 0, from: "a", to: "b", type: "straight", points: [[70.5, 20], [150.5, 50]] });
  eq(at(g, 110.5, 35), { kind: "arrow", edge: 0, part: "line" });
  eq(pick(at(g, 110.5, 45), "kind", "lane", "step"), { kind: "cell", lane: 1, step: 2 }, "9.4 px from the line");
  eq(pick(at(g, 72, 20), "kind", "step"), { kind: "transition", step: 1 });
  // The label "t" is 1 * 10 * 0.55 + 4 = 9.5 wide and 13 high, centred 7.5 above the middle of the arrow: (110.5, 27.5).
  const lg = geo({ ...v, edge: ["a->b t"] });
  eq(lg.edges[0].label, { x: 110.5, y: 27.5, w: 9.5, h: 13 });
  eq(at(lg, 113, 23), { kind: "arrow", edge: 0, part: "label" });
  eq(pick(at(g, 113, 23), "kind", "step"), { kind: "cell", step: 2 }, "12 px from the line, no label");
  const sq = geo({ ...v, edge: ["a-|b"] });
  eq(sq.edges[0].points, [[70.5, 20], [150.5, 20], [150.5, 50]]);
  eq(at(sq, 110.5, 21).kind, "arrow");
  const cu = geo({ ...v, edge: ["a~>b"] });
  eq(cu.edges[0].points.length, 17);
  eq([cu.edges[0].points[0], cu.edges[0].points[16]], [[70.5, 20], [150.5, 50]]);
  eq(at(cu, 110.5, 35).kind, "arrow", "the curve passes through its middle");
});
