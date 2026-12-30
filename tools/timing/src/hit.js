// E3.1: what a point on the drawn timing diagram is over. DOM-free; reads only drawTiming's geometry, so hit testing
// cannot drift from the drawing (period, phase, delay, hscale and slant are already in the geometry).
//
//   hitTest(geometry, {x, y}, {tolerance = 4}) -> a target or null:
//     {kind: "end"}                                  the end of the last step (drag to add or remove steps)
//     {kind: "arrow", edge, part: "label" | "line"}  an arrow (edge is its index in value.edge)
//     {kind: "transition", lane, step, x}            the change that starts step `step` of a lane
//     {kind: "cell", lane, step, value, held, data}  a step: its wave character (2 reads as =), whether it holds the
//                                                    step before, and for a data value {index, from, to, label} (else null)
//     {kind: "lane", lane}                           a spacer or a hidden wave (nothing to edit there)
//     {kind: "name", lane}                           a signal's name
//     {kind: "ruler", step, boundary, band}          above ("head") or below ("foot") the lanes, over the plot
//
// Blake's click rule (2026-12-03): a left click on a cell cycles its level, a right click opens a menu of every level.
// So a cell carries no upper or lower half: commands.js turns the target and the button into an intent.
// Order, when targets overlap: the end handle, an arrow's label, a change (within the tolerance), an arrow's line,
// then the cell, the name, the ruler. Steps are the lane's own wave characters, as in model.js.

import { segmentAt, transitionsOf } from "./model.js";

const DATA = /^[=2-9]$/;

/** The distance from p to the segment a-b. */
function toSegment(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const toPolyline = (p, pts) => Math.min(Infinity, ...pts.slice(1).map((q, i) => toSegment(p, pts[i], q)));

/** The step of a lane under x, kept to the steps whose start is inside the plot (step 0 before the first). */
function stepAt(g, lane, x) {
  const raw = (x - g.x0) / lane.w + lane.phase - lane.delay;
  const last = Math.max(0, Math.ceil((g.plotEnd - g.x0) / lane.w + lane.phase - lane.delay - 1e-9) - 1);
  return Math.max(0, Math.min(last, Math.floor(raw + 1e-9)));
}

/** The target under a point, or null. `g` is drawTiming's geometry. */
export function hitTest(g, { x, y }, { tolerance = 4 } = {}) {
  if (!g || !(x >= 0 && y >= 0 && x <= g.width && y <= g.height)) return null;
  const tol = Math.max(0, tolerance), p = [x, y];
  const inLanes = y >= g.lanesTop && y < g.lanesBottom;
  const li = inLanes ? Math.floor((y - g.lanesTop) / g.laneH) : -1, lane = g.lanes?.[li] ?? null;
  const inPlot = x >= g.x0 && x <= g.plotEnd;

  if (inLanes && Math.abs(x - g.plotEnd) <= tol) return { kind: "end" };
  for (const e of g.edges ?? []) {
    const b = e.label;
    if (b && Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2) return { kind: "arrow", edge: e.index, part: "label" };
  }
  if (lane && !lane.spacer && !lane.hidden) {
    let best = null;
    for (const step of transitionsOf(lane)) {
      const tx = lane.xs[step] + lane.slope / 2, d = Math.abs(x - tx);
      if (tx >= g.x0 && tx <= g.plotEnd && d <= tol && (!best || d < best.d)) best = { step, x: tx, d };
    }
    if (best) return { kind: "transition", lane: li, step: best.step, x: best.x };
  }
  let near = null;
  for (const e of g.edges ?? []) {
    const d = toPolyline(p, e.points);
    if (d <= tol && (!near || d < near.d)) near = { index: e.index, d };
  }
  if (near) return { kind: "arrow", edge: near.index, part: "line" };
  if (lane && inPlot) {
    if (lane.spacer || lane.hidden) return { kind: "lane", lane: li };
    const step = stepAt(g, lane, x), seg = segmentAt(lane, step), value = seg.ch === "2" ? "=" : seg.ch;
    const data = DATA.test(seg.ch) ? { index: seg.dataIndex, from: seg.start, to: Math.min(seg.end, Math.max(seg.start, lane.wave.length - 1)), label: seg.label } : null;
    return { kind: "cell", lane: li, step, value, held: seg.held, data };
  }
  if (lane && x < g.x0 && x >= g.groupWidth) return lane.spacer ? { kind: "lane", lane: li } : { kind: "name", lane: li };
  if (!inLanes && inPlot) {
    const s = (x - g.x0) / g.stepW;
    return { kind: "ruler", step: Math.max(0, Math.min(g.steps - 1, Math.floor(s))), boundary: Math.max(0, Math.min(g.steps, Math.round(s))), band: y < g.lanesTop ? "head" : "foot" };
  }
  return null;
}

/**
 * TM7b: the dotted guide of an arrow being placed, as {x1, y1, x2, y2}. It starts at the left edge of the first step (where the
 * arrow attaches), and ends there too on another step under the pointer, so nothing snaps on placement; else on the pointer.
 */
export function arrowGuide(g, from, pointer) {
  const edge = (lane, step) => { const l = g?.lanes?.[lane], x = l?.xs?.[step]; return Number.isFinite(x) ? { x: Math.max(g.x0, x), y: l.ym } : null; };
  const a = edge(from.lane, from.step);
  if (!a || !pointer) return a && { x1: a.x, y1: a.y, x2: a.x, y2: a.y };
  const h = hitTest(g, pointer, { tolerance: 0 }), t = h?.kind === "cell" && !(h.lane === from.lane && h.step === from.step) ? edge(h.lane, h.step) : null;
  return { x1: a.x, y1: a.y, x2: t ? t.x : pointer.x, y2: t ? t.y : pointer.y };
}
