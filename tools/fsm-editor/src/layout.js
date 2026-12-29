// Crossing-free layout (BUG37). Pure: a document in, a document out. Counts arcs that cross each other and arcs that run through a
// state that is not theirs, and moves as few states as it can, as little as it can, to bring the count to zero. No DOM.
import { geometry } from "./arcs.js";
import { GRID, RADIUS } from "./doc.js";

const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const cross = (p, q, r, s) => side(p, q, r) * side(p, q, s) <= 0 && side(r, s, p) * side(r, s, q) <= 0 && !(side(p, q, r) === 0 && side(p, q, s) === 0);

/** How many pairs of arcs cross, plus how many arcs run through a state that is not their own. */
export function crossings(doc) {
  const g = geometry(doc, RADIUS, { labels: false }), list = doc.arcs.filter((a) => g.has(a.id));
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    const A = g.get(list[i].id).samples;
    for (let j = i + 1; j < list.length; j++) {
      const B = g.get(list[j].id).samples;
      let hit = false;
      for (let p = 0; p < A.length - 1 && !hit; p++) for (let q = 0; q < B.length - 1 && !hit; q++) hit = cross(A[p], A[p + 1], B[q], B[q + 1]);
      if (hit) n++;
    }
    for (const s of doc.states) {
      if (s.id === list[i].from || s.id === list[i].to) continue;
      if (A.some((p) => Math.hypot(p[0] - s.x, p[1] - s.y) < RADIUS)) n++;
    }
  }
  return n;
}

const move = (doc, id, x, y) => ({ ...doc, states: doc.states.map((s) => (s.id === id ? { ...s, x, y } : s)) });
const apart = (doc, id, x, y) => doc.states.every((s) => s.id === id || Math.hypot(s.x - x, s.y - y) >= 2 * RADIUS + GRID);

/**
 * Move states until nothing crosses. Greedy: take the states on a crossing, try grid points in rings of growing distance from where the
 * user put each, and keep the nearest one that lowers the count. States not on a crossing never move. Returns the same document when
 * nothing crosses.
 */
export function untangle(doc, { maxSteps = 24, reach = 12 } = {}) {
  let d = doc, n = crossings(d);
  for (let step = 0; n > 0 && step < maxSteps; step++) {
    let best = null;
    const ids = new Set(d.arcs.flatMap((a) => [a.from, a.to]));
    for (const id of ids) {
      const s = d.states.find((v) => v.id === id), home = doc.states.find((v) => v.id === id);
      if (!s || !home) continue;
      for (let ring = 1; ring <= reach && !(best && best.n < n && best.ring < ring); ring++) {
        for (let dx = -ring; dx <= ring; dx++) for (let dy = -ring; dy <= ring; dy++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const x = s.x + dx * 4 * GRID, y = s.y + dy * 4 * GRID;
          if (!apart(d, id, x, y)) continue;
          const m = crossings(move(d, id, x, y));
          const cost = Math.hypot(x - home.x, y - home.y);
          if (m < n && (!best || m < best.n || (m === best.n && cost < best.cost))) best = { id, x, y, n: m, cost, ring };
        }
      }
    }
    if (!best) break;
    d = move(d, best.id, best.x, best.y); n = best.n;
  }
  return n < crossings(doc) ? d : doc;
}
