// Where each arc runs. Only the corners the user clicked (arc.via) are stored; the rest is worked out from the state positions every time, with the
// rules of the suite's state diagram (shared/src/logic/fsmdiagram.js): an arc ends on the rim of its states, two arcs between
// the same states bend apart, a self-loop sits outside the machine. No DOM.
import { RADIUS } from "./doc.js";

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

/** An arc with corners: straight legs from the rim, through every corner, to the rim. */
function through(A, B, via, r, loop) {
  const turn = (v, k) => [v[0] * Math.cos(k) - v[1] * Math.sin(k), v[0] * Math.sin(k) + v[1] * Math.cos(k)];
  const rim = (c, to, k) => { const u = turn(norm(to[0] - c[0], to[1] - c[1]), k); return [c[0] + u[0] * r, c[1] + u[1] * r]; };
  // A loop leaves and returns a little to either side, so one corner does not fold it onto itself.
  const pts = [rim(A, via[0], loop ? -0.25 : 0), ...via.map((q) => [q[0], q[1]]), rim(B, via[via.length - 1], loop ? 0.25 : 0)];
  const legs = pts.slice(1).map((q, i) => [pts[i], q]);
  const lens = legs.map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]));
  let want = lens.reduce((t, v) => t + v, 0) / 2, i = 0;
  while (i < legs.length - 1 && want > lens[i]) want -= lens[i++];
  const [p, q] = legs[i], u = norm(q[0] - p[0], q[1] - p[1]), up = -u[0] > 0 || (u[0] === 0 && u[1] > 0) ? -1 : 1;
  const end = pts[pts.length - 1], before = pts[pts.length - 2];
  return {
    kind: "corners", path: pts.map((v, n) => `${n ? "L" : "M"} ${R2(v[0])} ${R2(v[1])}`).join(" "),
    samples: legs.flatMap(([s, e]) => Array.from({ length: SAMPLES + 1 }, (_, n) => [s[0] + (e[0] - s[0]) * n / SAMPLES, s[1] + (e[1] - s[1]) * n / SAMPLES])),
    arrow: arrowAt(end, norm(end[0] - before[0], end[1] - before[1])),
    label: [R2(p[0] + u[0] * want - u[1] * up * 20), R2(p[1] + u[1] * want + u[0] * up * 20)],
  };
}

/** The arcs of a document as a Map from arc id to { kind: "line" | "bend" | "loop" | "corners", path, samples, arrow, label }. */
export function geometry(doc, r = RADIUS) {
  const at = new Map(doc.states.map((s) => [s.id, [s.x, s.y]]));
  const cx = doc.states.reduce((t, s) => t + s.x, 0) / doc.states.length, cy = doc.states.reduce((t, s) => t + s.y, 0) / doc.states.length;
  const pairKey = (a) => [a.from, a.to].sort().join("\u0000");
  const pairs = new Map();
  for (const a of doc.arcs) {
    if (a.from === a.to || a.via?.length) continue;   // an arc with corners leaves the others alone
    const g = pairs.get(pairKey(a)) ?? [];
    g.push(a); pairs.set(pairKey(a), g);
  }
  const out = new Map(), loops = new Map();
  for (const a of doc.arcs) {
    const A = at.get(a.from), B = at.get(a.to);
    if (!A || !B) continue;
    if (a.via?.length) { out.set(a.id, through(A, B, a.via, r, a.from === a.to)); continue; }
    if (a.from === a.to) {
      const j = loops.get(a.from) ?? 0; loops.set(a.from, j + 1);
      const away = doc.states.length > 1 && Math.hypot(A[0] - cx, A[1] - cy) > 1 ? Math.atan2(A[1] - cy, A[0] - cx) : -Math.PI / 2, loop = LOOP + LOOP_STEP * j;
      const pt = (rad, k) => [A[0] + rad * Math.cos(away + k), A[1] + rad * Math.sin(away + k)];
      const P1 = pt(r, -0.42), P2 = pt(r, 0.42), C1 = pt(r + loop, -0.62), C2 = pt(r + loop, 0.62);
      const apex = 0.839 * r + 0.6105 * loop + 20;
      out.set(a.id, {
        kind: "loop", path: `M ${R2(P1[0])} ${R2(P1[1])} C ${R2(C1[0])} ${R2(C1[1])} ${R2(C2[0])} ${R2(C2[1])} ${R2(P2[0])} ${R2(P2[1])}`,
        samples: Array.from({ length: SAMPLES + 1 }, (_, i) => cubic(P1, C1, C2, P2, i / SAMPLES)),
        arrow: arrowAt(P2, norm(P2[0] - C2[0], P2[1] - C2[1])), label: [R2(A[0] + apex * Math.cos(away)), R2(A[1] + apex * Math.sin(away))],
      });
      continue;
    }
    const group = pairs.get(pairKey(a)), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L], nrm = [-u[1], u[0]];
    const set = Number.isFinite(a.curve);   // the user's own bend (a handle on the arc): it replaces the worked-out one
    if (group.length === 1 && !(set && a.curve !== 0)) {   // alone: a straight line rim to rim
      const S = [A[0] + u[0] * r, A[1] + u[1] * r], E = [B[0] - u[0] * r, B[1] - u[1] * r], up = nrm[1] > 0 || (nrm[1] === 0 && nrm[0] < 0) ? -1 : 1;
      out.set(a.id, {
        kind: "line", path: `M ${R2(S[0])} ${R2(S[1])} L ${R2(E[0])} ${R2(E[1])}`,
        samples: Array.from({ length: SAMPLES + 1 }, (_, i) => [S[0] + (E[0] - S[0]) * i / SAMPLES, S[1] + (E[1] - S[1]) * i / SAMPLES]),
        arrow: arrowAt(E, u), label: [R2((S[0] + E[0]) / 2 + nrm[0] * up * 20), R2((S[1] + E[1]) / 2 + nrm[1] * up * 20)],
        handle: [R2((S[0] + E[0]) / 2), R2((S[1] + E[1]) / 2)], peak: 0, nrm,
      });
      continue;
    }
    // Several arcs between these two states: the ones that run the same way are nested; a reverse arc bends the other way
    // for free, because the bend is measured to the left of the direction of travel.
    const same = group.filter((g) => g.from === a.from), k = same.indexOf(a), both = group.some((g) => g.from !== a.from);
    const sign = both ? 1 : k % 2 === 0 ? 1 : -1, mult = both ? 1 + k : Math.floor(k / 2) + 1;
    const peak = set ? a.curve : Math.min(90, Math.max(40, 0.22 * L)) * mult * sign;
    const C = [(A[0] + B[0]) / 2 + nrm[0] * 2 * peak, (A[1] + B[1]) / 2 + nrm[1] * 2 * peak];
    const d0 = norm(C[0] - A[0], C[1] - A[1]), d1 = norm(C[0] - B[0], C[1] - B[1]);
    const S = [A[0] + d0[0] * r, A[1] + d0[1] * r], E = [B[0] + d1[0] * r, B[1] + d1[1] * r];
    const mid = quad(S, C, E, 0.5), side = Math.sign(peak) || 1;
    out.set(a.id, {
      kind: "bend", path: `M ${R2(S[0])} ${R2(S[1])} Q ${R2(C[0])} ${R2(C[1])} ${R2(E[0])} ${R2(E[1])}`,
      samples: Array.from({ length: SAMPLES + 1 }, (_, i) => quad(S, C, E, i / SAMPLES)),
      arrow: arrowAt(E, norm(E[0] - C[0], E[1] - C[1])), label: [R2(mid[0] + nrm[0] * side * 20), R2(mid[1] + nrm[1] * side * 20)],
      handle: [R2(mid[0]), R2(mid[1])], peak: R2(peak), nrm,
    });
  }
  return out;
}

/** The entry arrow into the reset state: from the left, 60 px long. */
export function entryArrow(doc, r = RADIUS) {
  const s = doc.states.find((x) => x.id === doc.machine.reset);
  if (!s) return null;
  return { path: `M ${s.x - r - 60} ${s.y} L ${s.x - r} ${s.y}`, arrow: arrowAt([s.x - r, s.y], [1, 0]), from: [s.x - r - 60, s.y] };
}

/** Distance from p to the nearest sample of an arc. */
export const distToArc = (g, p) => Math.min(...g.samples.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])));
