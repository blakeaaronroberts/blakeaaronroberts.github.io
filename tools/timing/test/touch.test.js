// E3.5: the DOM-free rules behind the 375 px layout and touch: where a touch grip sits on each change and on the end, and
// where a press lands when the name column stays in view over a scrolled drawing. Values worked by hand from draw.js
// (one-letter names give x0 = 28; steps are 40 wide; lane i spans 5 + 30i to 35 + 30i; a change at step s is drawn from
// x0 + 40 s, its middle 2.5 further on, as in changes.test.js).

import { gripsOf, stickyX } from "../src/commands.js";
import { drawTiming } from "../src/draw.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const geo = (v, o) => drawTiming(v, o).geometry;
const V = () => ({ signal: [{ name: "D", wave: "0.1..0.." }, { name: "Q", wave: "x=.=..x." }] });

Deno.test("gripsOf: one grip on each change of each editable lane, and one on the end", () => {
  const v = V(), g = geo(v), grips = gripsOf(v, g);
  const changes = grips.filter((q) => q.kind === "transition");
  eq(changes.map((q) => [q.lane, q.step]), [[0, 2], [0, 5], [1, 1], [1, 3], [1, 6]], "lane then step");
  eq(changes[0], { kind: "transition", lane: 0, step: 2, x: 28 + 80 + 2.5, y0: g.lanes[0].top, y1: g.lanes[0].bottom }, "D's change at step 3 sits where hitTest finds it");
  const end = grips.filter((q) => q.kind === "end");
  eq(end.length, 1);
  eq([end[0].x, end[0].y0, end[0].y1], [g.plotEnd, g.lanesTop, g.lanesBottom], "the end handle spans every lane");
});

Deno.test("gripsOf: spacers and hidden waves have none; a centred change sits on the step edge; no drawing, no grips", () => {
  const v = { signal: [{ name: "D", wave: "0.1." }, {}, { name: "H", wave: "0.1.", hidden: true }, { name: "Q", wave: "0.1." }] };
  const g = geo(v);
  eq(gripsOf(v, g).filter((q) => q.kind === "transition").map((q) => q.lane), [0, 3], "only lanes with a wave to edit");
  const c = geo({ signal: [{ name: "D", wave: "0.1." }] }, { centerTransitions: true });
  eq(gripsOf({ signal: [{ name: "D", wave: "0.1." }] }, c)[0].x, 28 + 80, "centred: no half slope");
  eq(gripsOf(V(), null), []);
  eq(gripsOf({ signal: [] }, g), []);
});

Deno.test("gripsOf: a delayed or period-2 lane puts its grips where the drawing puts the change", () => {
  const v = { signal: [{ name: "D", wave: "0.1.", delay: 0.5 }, { name: "Q", wave: "0.1.", period: 2 }] };
  const g = geo(v), grips = gripsOf(v, g).filter((q) => q.kind === "transition");
  eq(grips.map((q) => q.x), [28 + 20 + 80 + 2.5, 28 + 160 + 2.5], "delay 0.5 shifts 20 right; period 2 doubles the step width");
});

Deno.test("stickyX: over the name column that stays in view, a press means the drawing's name column", () => {
  const g = geo(V());   // x0 = 28
  // Not scrolled: the point is the pointer less the grid's left edge.
  eq(stickyX(g, { clientX: 150, gridLeft: 20, scrollerLeft: 20, scrollLeft: 0, scale: 1 }), 130);
  // Scrolled 100: the grid's left edge is 100 left of the scroller's. A press 10 px in is the name column (x 10), not x 110.
  eq(stickyX(g, { clientX: 30, gridLeft: -80, scrollerLeft: 20, scrollLeft: 100, scale: 1 }), 10, "inside the sticky names");
  eq(stickyX(g, { clientX: 70, gridLeft: -80, scrollerLeft: 20, scrollLeft: 100, scale: 1 }), 150, "past the names: the drawing, as scrolled");
  eq(stickyX(g, { clientX: 47, gridLeft: -80, scrollerLeft: 20, scrollLeft: 100, scale: 1 }), 27, "27 px in is still the names");
  eq(stickyX(g, { clientX: 48, gridLeft: -80, scrollerLeft: 20, scrollLeft: 100, scale: 1 }), 128, "28 px in is the drawing, as scrolled");
});

Deno.test("stickyX: a scaled drawing keeps the same rule in drawing units", () => {
  const g = geo(V());
  eq(stickyX(g, { clientX: 70, gridLeft: -100, scrollerLeft: 0, scrollLeft: 100, scale: 2 }), 85, "the name column is 28 units = 56 px; 70 px is outside it: (70 + 100) / 2");
  eq(stickyX(g, { clientX: 40, gridLeft: -100, scrollerLeft: 0, scrollLeft: 100, scale: 2 }), 20, "40 px = 20 units: inside the names");
});
