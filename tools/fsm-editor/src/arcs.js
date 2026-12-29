// Where each arc runs. Only the corners the user clicked (arc.via) are stored; the rest is worked out from the state positions every time, with the
// rules of the suite's state diagram (shared/src/logic/fsmdiagram.js): an arc ends on the rim of its states, two arcs between
// the same states bend apart, a self-loop sits outside the machine. No DOM.
import { RADIUS, whenText } from "./doc.js";

const R2 = (v) => Math.round(v * 100) / 100;
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const quad = (S, C, E, t) => [(1 - t) ** 2 * S[0] + 2 * (1 - t) * t * C[0] + t * t * E[0], (1 - t) ** 2 * S[1] + 2 * (1 - t) * t * C[1] + t * t * E[1]];
const cubic = (P, Q, S, E, t) => { const k = 1 - t; return [0, 1].map((i) => k ** 3 * P[i] + 3 * k * k * t * Q[i] + 3 * k * t * t * S[i] + t ** 3 * E[i]); };
/** An arrowhead's three corners, tip first. */
export const arrowAt = (tip, dir, len = 10, half = 4.5) => {
  const bx = tip[0] - dir[0] * len, by = tip[1] - dir[1] * len;
  return [[R2(tip[0]), R2(tip[1])], [R2(bx - dir[1] * half), R2(by + dir[0] * half)], [R2(bx + dir[1] * half), R2(by - dir[0] * half)]];
};

export const LOOP = 44, LOOP_STEP = 34, SAMPLES = 20;
/** Label clearance: the least distance from a line to a label's centre, half a label's height, and the gap kept round its box (px). */
export const LABEL_OFF = 20, LABEL_HALF = 13, LABEL_GAP = 5;

/** Half the width of an arc's label in px, estimated from its text at 25 px, the thin space between factors included (the typeset size is not known here); never too small. */
export function labelHalf(doc, a) {
  const m = doc.machine, wide = (t) => [...t].reduce((w, ch) => w + (/[+|^]/.test(ch) ? 31 : /[A-Z]/.test(ch) ? 23 : /[\s'~!&*()]/.test(ch) ? 8 * /[()]/.test(ch) + 3 : 16), 0);
  const expr = Array.isArray(a.when) ? a.when.map((p) => [...p].map((ch, i) => (ch === "1" || ch === "0" ? m.inputs[i] ?? "" : "")).join("") || "1").join("+") : String(a.when);
  const out = m.kind === "mealy" && m.outputs.length ? 21 + 12.5 * m.outputs.length : 0;
  return Math.max(14, (wide(expr) + out) / 2, 6.25 * whenText(a.when).length);
}
/** How far a label's centre sits from a line whose normal is `v`, so its box stays clear of the line. */
const clear = (half, v) => Math.max(LABEL_OFF, Math.abs(v[0]) * half + Math.abs(v[1]) * LABEL_HALF + LABEL_GAP);

/**
 * The control points of a loop that goes round the loops inside it and their labels, in the loop's own frame [out, across].
 * boxes: each label's { near, far, half }, its extent out from the state's centre and to either side; prev: the next loop in, { H, W }.
 * Of a few heights, the least wide and tall one.
 */
function around(boxes, prev, r) {
  const h0 = r * Math.cos(0.42), p = r * Math.sin(0.42), far = Math.max(...boxes.map((b) => b.far));
  const inner = [0.2, 0.25, 0.3, 0.35, 0.4].map((t) => [h0 + (prev.H - h0) * 3 * t * (1 - t), p * ((1 - t) ** 3 - t ** 3) + 3 * prev.W * t * (1 - t) * (1 - 2 * t) + LABEL_GAP]);
  const walls = [...boxes.flatMap((b) => [[b.near, b.half], [b.far, b.half]]), ...inner];
  let best = null;
  for (let over = 10; over <= 120; over += 10) {
    const H = h0 + (far + over - h0) / 0.75;
    // At a given height the curve is at parameter t with 3t(1 - t) = q; its half-width there is linear in the control point's.
    // The first bound makes it leave the state no steeper than the loop inside it, so the two do not cross there.
    const W = Math.max(p, p + (prev.W - p) * (H - h0) / (prev.H - h0), ...walls.map(([h, half]) => {
      const q = Math.max(0.02, (h - h0) / (H - h0)), root = Math.sqrt(1 - q / 0.75), t = (1 - root) / 2;
      return (half - p * ((1 - t) ** 3 - t ** 3)) / (3 * t * (1 - t) * root);
    }));
    if (!best || H + W < best.H + best.W) best = { H, W };
  }
  return best;
}

/** An arc with corners: straight legs from the rim, through every corner, to the rim. */
function through(A, B, via, r, loop, half) {
  const turn = (v, k) => [v[0] * Math.cos(k) - v[1] * Math.sin(k), v[0] * Math.sin(k) + v[1] * Math.cos(k)];
  const rim = (c, to, k) => { const u = turn(norm(to[0] - c[0], to[1] - c[1]), k); return [c[0] + u[0] * r, c[1] + u[1] * r]; };
  // A loop leaves and returns a little to either side, so one corner does not fold it onto itself.
  const pts = [rim(A, via[0], loop ? -0.25 : 0), ...via.map((q) => [q[0], q[1]]), rim(B, via[via.length - 1], loop ? 0.25 : 0)];
  const legs = pts.slice(1).map((q, i) => [pts[i], q]);
  const lens = legs.map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]));
  let want = lens.reduce((t, v) => t + v, 0) / 2, i = 0;
  while (i < legs.length - 1 && want > lens[i]) want -= lens[i++];
  const [p, q] = legs[i], u = norm(q[0] - p[0], q[1] - p[1]), up = -u[0] > 0 || (u[0] === 0 && u[1] > 0) ? -1 : 1;
  const off = clear(half, [-u[1], u[0]]), end = pts[pts.length - 1], before = pts[pts.length - 2];
  return {
    kind: "corners", path: pts.map((v, n) => `${n ? "L" : "M"} ${R2(v[0])} ${R2(v[1])}`).join(" "),
    samples: legs.flatMap(([s, e]) => Array.from({ length: SAMPLES + 1 }, (_, n) => [s[0] + (e[0] - s[0]) * n / SAMPLES, s[1] + (e[1] - s[1]) * n / SAMPLES])),
    arrow: arrowAt(end, norm(end[0] - before[0], end[1] - before[1])),
    label: [R2(p[0] + u[0] * want - u[1] * up * off), R2(p[1] + u[1] * want + u[0] * up * off)],
  };
}

/** The arcs of a document as a Map from arc id to { kind: "line" | "bend" | "loop" | "corners", path, samples, arrow, label }. `labels: false` skips moving labels off other lines (for a caller that only reads the paths). */
export function geometry(doc, r = RADIUS, { labels = true } = {}) {
  const keep = labels && r === RADIUS;
  if (keep && made.has(doc)) return made.get(doc);
  const out = work(doc, r, labels);
  if (keep) made.set(doc, out);
  return out;
}
/** The last answers: a document never changes in place, so pointing and drawing share one. */
const made = new WeakMap();

function work(doc, r, labels) {
  const at = new Map(doc.states.map((s) => [s.id, [s.x, s.y]]));
  const cx = doc.states.reduce((t, s) => t + s.x, 0) / doc.states.length, cy = doc.states.reduce((t, s) => t + s.y, 0) / doc.states.length;
  const pairKey = (a) => [a.from, a.to].sort().join("\u0000");
  const pairs = new Map();
  for (const a of doc.arcs) {
    if (a.from === a.to || a.via?.length) continue;   // an arc with corners leaves the others alone
    const g = pairs.get(pairKey(a)) ?? [];
    g.push(a); pairs.set(pairKey(a), g);
  }
  const out = new Map(), loops = new Map(), inside = new Map();
  for (const a of doc.arcs) {
    const A = at.get(a.from), B = at.get(a.to);
    if (!A || !B) continue;
    if (a.via?.length) { out.set(a.id, through(A, B, a.via, r, a.from === a.to, labelHalf(doc, a))); continue; }
    if (a.from === a.to) {
      const j = loops.get(a.from) ?? 0; loops.set(a.from, j + 1);
      const away = doc.states.length > 1 && Math.hypot(A[0] - cx, A[1] - cy) > 1 ? Math.atan2(A[1] - cy, A[0] - cx) : -Math.PI / 2, loop = LOOP + LOOP_STEP * j;
      const out1 = [Math.cos(away), Math.sin(away)], pt = (o, w) => [A[0] + o * out1[0] - w * out1[1], A[1] + o * out1[1] + w * out1[0]];
      let H = (r + loop) * Math.cos(0.62), W = (r + loop) * Math.sin(0.62);
      const inner = inside.get(a.from);   // the loops inside this one: go round them and their labels
      if (inner) { const c = around(inner.boxes, inner, r); H = Math.max(H, c.H); W = Math.max(W, c.W); }
      const P1 = pt(r * Math.cos(0.42), -r * Math.sin(0.42)), P2 = pt(r * Math.cos(0.42), r * Math.sin(0.42)), C1 = pt(H, -W), C2 = pt(H, W);
      const half = labelHalf(doc, a), apex = (inner ? 0.25 * r * Math.cos(0.42) + 0.75 * H : 0.839 * r + 0.6105 * loop) + clear(half, out1);
      const deep = Math.abs(out1[0]) * half + Math.abs(out1[1]) * LABEL_HALF, side = Math.abs(out1[1]) * half + Math.abs(out1[0]) * LABEL_HALF;
      inside.set(a.from, { H, W, boxes: [...(inner?.boxes ?? []), { near: apex - deep - LABEL_GAP, far: apex + deep + LABEL_GAP, half: side + LABEL_GAP }] });
      out.set(a.id, {
        kind: "loop", path: `M ${R2(P1[0])} ${R2(P1[1])} C ${R2(C1[0])} ${R2(C1[1])} ${R2(C2[0])} ${R2(C2[1])} ${R2(P2[0])} ${R2(P2[1])}`,
        samples: Array.from({ length: SAMPLES + 1 }, (_, i) => cubic(P1, C1, C2, P2, i / SAMPLES)),
        arrow: arrowAt(P2, norm(P2[0] - C2[0], P2[1] - C2[1])), label: [R2(A[0] + apex * Math.cos(away)), R2(A[1] + apex * Math.sin(away))],
      });
      continue;
    }
    const group = pairs.get(pairKey(a)), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L], nrm = [-u[1], u[0]];
    const off = clear(labelHalf(doc, a), nrm);
    const set = Number.isFinite(a.curve);   // the user's own bend (a handle on the arc): it replaces the worked-out one
    if (group.length === 1 && !(set && a.curve !== 0)) {   // alone: a straight line rim to rim
      const S = [A[0] + u[0] * r, A[1] + u[1] * r], E = [B[0] - u[0] * r, B[1] - u[1] * r], up = nrm[1] > 0 || (nrm[1] === 0 && nrm[0] < 0) ? -1 : 1;
      out.set(a.id, {
        kind: "line", path: `M ${R2(S[0])} ${R2(S[1])} L ${R2(E[0])} ${R2(E[1])}`,
        samples: Array.from({ length: SAMPLES + 1 }, (_, i) => [S[0] + (E[0] - S[0]) * i / SAMPLES, S[1] + (E[1] - S[1]) * i / SAMPLES]),
        arrow: arrowAt(E, u), label: [R2((S[0] + E[0]) / 2 + nrm[0] * up * off), R2((S[1] + E[1]) / 2 + nrm[1] * up * off)],
        handle: [R2((S[0] + E[0]) / 2), R2((S[1] + E[1]) / 2)], peak: 0, nrm,
      });
      continue;
    }
    // Several arcs between these two states: the ones that run the same way are nested; a reverse arc bends the other way
    // for free, because the bend is measured to the left of the direction of travel.
    const same = group.filter((g) => g.from === a.from), k = same.indexOf(a), both = group.some((g) => g.from !== a.from);
    const sign = both ? 1 : k % 2 === 0 ? 1 : -1;
    // Each bend clears the label of the one inside it on the same side.
    const base = Math.min(90, Math.max(40, 0.22 * L)), nested = same.slice(0, k).filter((_, i) => both || i % 2 === k % 2);
    const auto = nested.reduce((p, g) => Math.max(p + base, p + 2 * clear(labelHalf(doc, g), nrm)), base);
    const peak = set ? a.curve : auto * sign;
    const C = [(A[0] + B[0]) / 2 + nrm[0] * 2 * peak, (A[1] + B[1]) / 2 + nrm[1] * 2 * peak];
    const d0 = norm(C[0] - A[0], C[1] - A[1]), d1 = norm(C[0] - B[0], C[1] - B[1]);
    const S = [A[0] + d0[0] * r, A[1] + d0[1] * r], E = [B[0] + d1[0] * r, B[1] + d1[1] * r];
    const mid = quad(S, C, E, 0.5), side = Math.sign(peak) || 1;
    out.set(a.id, {
      kind: "bend", path: `M ${R2(S[0])} ${R2(S[1])} Q ${R2(C[0])} ${R2(C[1])} ${R2(E[0])} ${R2(E[1])}`,
      samples: Array.from({ length: SAMPLES + 1 }, (_, i) => quad(S, C, E, i / SAMPLES)),
      arrow: arrowAt(E, norm(E[0] - C[0], E[1] - C[1])), label: [R2(mid[0] + nrm[0] * side * off), R2(mid[1] + nrm[1] * side * off)],
      handle: [R2(mid[0]), R2(mid[1])], peak: R2(peak), nrm,
    });
  }
  if (labels) slideLabels(doc, out, r);
  return out;
}

/** Slide a label along its arc, or to the other side, when a line, a state or another label is in its way. A clear label stays. */
function slideLabels(doc, geo, r) {
  const list = doc.arcs.filter((a) => geo.has(a.id)), half = new Map(list.map((a) => [a.id, labelHalf(doc, a)]));
  // Points at most 5 px apart, so no line slips past a box; the bounds skip a line that is nowhere near.
  const lines = list.map((a) => {
    const all = geo.get(a.id).samples, xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
    const pts = all.flatMap((q, i) => {
      const p = all[i - 1] ?? q, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5) || 1;
      return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n]);
    });
    return { pts, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  /** How many things are in the way at [x, y]; counting stops at `cap`. */
  const hits = (id, [x, y], cap = Infinity) => {
    const w = half.get(id) + 1, h = LABEL_HALF + 1;
    let n = 0;
    for (const s of doc.states) if (Math.hypot(Math.max(0, Math.abs(s.x - x) - w), Math.max(0, Math.abs(s.y - y) - h)) < r && ++n >= cap) return n;
    for (const b of list) { const l = geo.get(b.id).label; if (b.id !== id && Math.abs(l[0] - x) < w + half.get(b.id) && Math.abs(l[1] - y) < h + LABEL_HALF && ++n >= cap) return n; }
    for (const l of lines) if (l.x0 < x + w && l.x1 > x - w && l.y0 < y + h && l.y1 > y - h && l.pts.some((p) => Math.abs(p[0] - x) < w && Math.abs(p[1] - y) < h) && ++n >= cap) return n;
    return n;
  };
  for (const a of list) {
    const g = geo.get(a.id), S = g.samples;
    let best = hits(a.id, g.label);
    if (!best) continue;
    const from = S.reduce((m, q, i) => (Math.hypot(q[0] - g.label[0], q[1] - g.label[1]) < Math.hypot(S[m][0] - g.label[0], S[m][1] - g.label[1]) - 1e-6 ? i : m), 0);
    const dir = (i) => norm(S[i + 1][0] - S[i - 1][0], S[i + 1][1] - S[i - 1][1]), at = Math.min(Math.max(from, 1), S.length - 2), u0 = dir(at);
    const first = Math.sign((g.label[0] - S[at][0]) * -u0[1] + (g.label[1] - S[at][1]) * u0[0]) || 1;
    const spots = S.map((_, i) => i).slice(4, -4).sort((i, j) => Math.abs(i - at) - Math.abs(j - at) || i - j);
    for (const side of [first, -first]) for (const i of spots) {
      if (!best) break;
      const u = dir(i), v = [-u[1] * side, u[0] * side], off = clear(half.get(a.id), v);
      const spot = [R2(S[i][0] + v[0] * off), R2(S[i][1] + v[1] * off)], n = hits(a.id, spot, best);
      if (n < best) { best = n; g.label = spot; }
    }
  }
}

/** The entry arrow into the reset state: from the left, 60 px long. */
export function entryArrow(doc, r = RADIUS) {
  const s = doc.states.find((x) => x.id === doc.machine.reset);
  if (!s) return null;
  return { path: `M ${s.x - r - 60} ${s.y} L ${s.x - r} ${s.y}`, arrow: arrowAt([s.x - r, s.y], [1, 0]), from: [s.x - r - 60, s.y] };
}

/** Distance from p to the nearest sample of an arc. */
export const distToArc = (g, p) => Math.min(...g.samples.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])));
