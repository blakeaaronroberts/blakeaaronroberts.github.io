// Alignment while a drag moves boxes: which edges and centres line up, and the small pull onto them. Pure: no DOM.
// A box is { min: [x, y], max: [x, y] } in the tool's own units. An edge lines up with an edge, a centre with a centre.

const NEAR = 1e-6;
const middle = (b, k) => (b.min[k] + b.max[k]) / 2;
/** The offsets along axis k that would line `a` up with `b`. */
const offsets = (a, b, k) => [...[b.min[k], b.max[k]].flatMap((v) => [v - a.min[k], v - a.max[k]]), middle(b, k) - middle(a, k)];

/** The box round a list of boxes, or null for none. */
export const around = (boxes) => (boxes.length ? { min: [0, 1].map((k) => Math.min(...boxes.map((b) => b.min[k]))), max: [0, 1].map((k) => Math.max(...boxes.map((b) => b.max[k]))) } : null);

/** The move to make: on each axis the nearest offset within `reach` of the pointer's own move `raw`, else the grid's `snapped`. */
export function alignDelta(box, others, raw, snapped, reach) {
  return snapped.map((to, k) => {
    let best = null;
    for (const o of others) for (const v of offsets(box, o, k)) { const d = Math.abs(v - raw[k]); if (d <= reach && (!best || d < best.d)) best = { v, d }; }
    return best ? best.v : to;
  });
}

/** The lines to draw where `box` now lines up with any of `others`: [{ from: [x, y], to: [x, y] }], one per place, long enough to join the boxes. */
export function alignLines(box, others) {
  const lines = new Map();
  for (const o of others) for (const k of [0, 1]) {
    const j = 1 - k, lo = Math.min(box.min[j], o.min[j]), hi = Math.max(box.max[j], o.max[j]);
    const add = (v) => { const id = `${k}:${v}`, l = lines.get(id); lines.set(id, { k, v, lo: Math.min(l?.lo ?? lo, lo), hi: Math.max(l?.hi ?? hi, hi) }); };
    for (const v of [box.min[k], box.max[k]]) if ([o.min[k], o.max[k]].some((w) => Math.abs(v - w) < NEAR)) add(v);
    if (Math.abs(middle(box, k) - middle(o, k)) < NEAR) add(middle(box, k));
  }
  return [...lines.values()].map(({ k, v, lo, hi }) => (k ? { from: [lo, v], to: [hi, v] } : { from: [v, lo], to: [v, hi] }));
}
