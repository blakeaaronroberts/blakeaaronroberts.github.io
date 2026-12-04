// WB1.3: the layout of a state diagram, from an fsm/0.1 object alone. No DOM, no colours, no text measuring that needs a page.
// States sit on a circle in breadth-first order from the start state (which is at the top); one arrow per (from, to) pair,
// its label one line per transition (`when`, and for a Mealy machine ` / outputs`); two-way pairs are two bent arcs, a
// self-loop sits outside the circle, and an entry arrow leads into the start state. The same fsm and options give the same
// numbers: there is no randomness and no clock. fsmview.js draws what this returns.

import { parse } from "./model/logic/index.mjs";
import { encode } from "./model/fsm/fsm.mjs";
import { latexExpr, plainExpr } from "./forms.js";

/** Most states a diagram is drawn for; above this the table is the view. */
export const MAX_DIAGRAM_STATES = 16;

const R2 = (n) => Math.round(n * 100) / 100;
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** TeX for plain text (a state's name, a code): upright, with TeX's special characters escaped. */
export const texText = (s) => `\\mathrm{${String(s).replace(/[\\{}#%&_^~$]/g, (c) => (c === "\\" ? "\\backslash " : c === "~" ? "\\sim " : c === "^" ? "\\wedge " : `\\${c}`))}}`;

/** A transition's `when` as an expression tree: a string is parsed; a list of input patterns ("01-") becomes a sum of products. */
function conditionExpr(when, inputs) {
  if (!Array.isArray(when)) return parse(when);
  const one = (xs, t) => (xs.length === 1 ? xs[0] : { t, args: xs });
  const terms = when.map((p) => {
    const lits = [...p].flatMap((ch, i) => (ch === "1" ? [{ t: "var", name: inputs[i] }] : ch === "0" ? [{ t: "not", a: { t: "var", name: inputs[i] } }] : []));
    return lits.length ? one(lits, "and") : { t: "const", v: 1 };
  });
  return terms.length ? one(terms, "or") : { t: "const", v: 0 };
}

/** The label of one transition: { tex, plain } (outputs after a slash for a Mealy machine). */
function labelOf(fsm, t, names) {
  let tex, plain;
  try { const e = conditionExpr(t.when, fsm.inputs); tex = latexExpr(e, names); plain = plainExpr(e, names); }
  catch { plain = Array.isArray(t.when) ? t.when.join(", ") : String(t.when); tex = texText(plain); }
  if (fsm.kind === "mealy" && fsm.outputs.length) {
    const bits = fsm.outputs.map((n) => t.outputs?.[n] ?? "-").join("");
    tex += ` \\,/\\, ${texText(bits)}`; plain += ` / ${bits}`;
  }
  return { tex, plain };
}

/** States in breadth-first order from the start state, then any state the start cannot reach, in file order. */
export function stateOrder(fsm) {
  const ids = fsm.states.map((s) => s.id), start = ids.includes(fsm.reset) ? fsm.reset : ids[0];
  const order = [], seen = new Set();
  const visit = (s) => {
    if (seen.has(s)) return;
    seen.add(s); order.push(s);
    for (let i = 0; i < order.length; i++) for (const t of fsm.transitions) if (t.from === order[i] && !seen.has(t.to)) { seen.add(t.to); order.push(t.to); }
  };
  if (start !== undefined) visit(start);
  for (const id of ids) visit(id);
  return order;
}

const quad = (S, C, E, t) => [(1 - t) ** 2 * S[0] + 2 * (1 - t) * t * C[0] + t * t * E[0], (1 - t) ** 2 * S[1] + 2 * (1 - t) * t * C[1] + t * t * E[1]];
const quadTan = (S, C, E, t) => norm(2 * (1 - t) * (C[0] - S[0]) + 2 * t * (E[0] - C[0]), 2 * (1 - t) * (C[1] - S[1]) + 2 * t * (E[1] - C[1]));
const arrowAt = (tip, dir, len = 10, half = 4.5) => {
  const [dx, dy] = dir, bx = tip[0] - dx * len, by = tip[1] - dy * len;
  return [[R2(tip[0]), R2(tip[1])], [R2(bx - dy * half), R2(by + dx * half)], [R2(bx + dy * half), R2(by - dx * half)]];
};
const overlap = (a, b, pad = 2) => a.x - pad < b.x + b.w && b.x - pad < a.x + a.w && a.y - pad < b.y + b.h && b.y - pad < a.y + a.h;
const hitsCircle = (box, c, pad = 3) => {
  const nx = Math.max(box.x, Math.min(c.x, box.x + box.w)), ny = Math.max(box.y, Math.min(c.y, box.y + box.h));
  return Math.hypot(nx - c.x, ny - c.y) < c.r + pad;
};

/**
 * Lay out a machine. options: { names: { id: { text, tex } } (the circuit's labels), em (px, 14), measure(plain) -> px (text width;
 * the default is a character count), max (most states) }. Returns { tooMany, count } above `max` states, else
 * { width, height, em, order, states, edges, entry } as described in the file header; every x and y is in px, origin top left.
 */
export function layoutFsm(fsm, { names, em = 14, measure, max = MAX_DIAGRAM_STATES } = {}) {
  const n = fsm.states.length;
  if (n > max) return { tooMany: true, count: n, max };
  const width = measure ?? ((plain) => plain.length * em * 0.6);
  const lineH = em * 1.4, order = stateOrder(fsm);
  let codes = null;
  try { codes = encode(fsm).codes; } catch { codes = null; }
  const byId = new Map(fsm.states.map((s) => [s.id, s]));

  // Nodes: the name, the code (muted), and for a Moore machine the output levels, each on its own line.
  const nodeLines = (s) => {
    const lines = [{ text: s.id, tex: texText(s.id), role: "name" }];
    if (codes?.[s.id]) lines.push({ text: codes[s.id], tex: texText(codes[s.id]), role: "code" });
    if (fsm.kind === "moore" && fsm.outputs.length) {
      const bits = fsm.outputs.map((o) => s.outputs?.[o] ?? "-").join("");
      lines.push({ text: bits, tex: texText(bits), role: "out" });
    }
    return lines;
  };
  const lines = new Map(fsm.states.map((s) => [s.id, nodeLines(s)]));
  const boxW = Math.max(...[...lines.values()].flat().map((l) => width(l.text)));
  const boxH = Math.max(...[...lines.values()].map((l) => l.length)) * lineH;
  const r = Math.max(22, Math.ceil(Math.hypot(boxW / 2, boxH / 2) + 7));

  // Positions: on a circle, the start at the top, clockwise.
  const R = n === 1 ? 0 : Math.max(n === 2 ? 0 : 110, (2 * r + 96) / (2 * Math.sin(Math.PI / n)));
  const pos = new Map(order.map((id, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [id, { x: R * Math.cos(a), y: R * Math.sin(a), a }];
  }));
  const states = order.map((id) => ({ id, x: R2(pos.get(id).x), y: R2(pos.get(id).y), r, start: id === order[0], lines: lines.get(id), title: byId.get(id).title ?? null }));
  const circles = states.map((s) => ({ x: pos.get(s.id).x, y: pos.get(s.id).y, r }));
  const placed = [];

  // Edges: one per (from, to), a line of label per transition.
  const groups = new Map();
  fsm.transitions.forEach((t, i) => {
    const key = `${t.from}\u0000${t.to}`;
    if (!groups.has(key)) groups.set(key, { from: t.from, to: t.to, items: [] });
    groups.get(key).items.push({ ...labelOf(fsm, t, names), transition: i });
  });

  /** The first free place for a label box of size w by h among `cands` ({cx, cy}); the least bad one when none is free. */
  const place = (cands, w, h, own = null) => {
    let best = null;
    const others = edges.filter((e) => e !== own).flatMap((e) => e.samples);
    for (const c of cands) {
      const box = { x: c.cx - w / 2, y: c.cy - h / 2, w, h };
      const bad = 100 * (placed.filter((p) => overlap(box, p)).length + circles.filter((k) => hitsCircle(box, k)).length) + 0.5 * others.filter((p) => p[0] > box.x - 1 && p[0] < box.x + w + 1 && p[1] > box.y - 1 && p[1] < box.y + h + 1).length;
      if (bad === 0) return box;
      if (!best || bad < best.bad) best = { bad, box };
    }
    return best.box;
  };
  const sizeOf = (items) => ({ w: Math.max(...items.map((l) => width(l.plain))) + 8, h: items.length * lineH + 2 });
  const edges = [];

  for (const g of groups.values()) {
    const { w, h } = sizeOf(g.items), A = pos.get(g.from), B = pos.get(g.to);
    let edge;
    if (g.from === g.to) {
      const a = n === 1 ? Math.PI / 2 : A.a, d = [Math.cos(a), Math.sin(a)], loop = 36;
      const pt = (rad, k) => [A.x + rad * Math.cos(a + k), A.y + rad * Math.sin(a + k)];
      const P1 = pt(r, -0.42), P2 = pt(r, 0.42), C1 = pt(r + loop, -0.62), C2 = pt(r + loop, 0.62);
      const tan = norm(P2[0] - C2[0], P2[1] - C2[1]), arrow = arrowAt(P2, tan);
      const base = [A.x + d[0] * (r + loop * 0.8), A.y + d[1] * (r + loop * 0.8)], reach = Math.abs(d[0]) * w / 2 + Math.abs(d[1]) * h / 2 + 4;
      const cands = [];
      const tg = [-d[1], d[0]], span = Math.abs(tg[0]) * w / 2 + Math.abs(tg[1]) * h / 2 + 6;
      for (const push of [0, 12, 26, 44, 66]) for (const slide of [0, -1, 1, -2, 2, -3, 3]) {
        cands.push({ cx: base[0] + d[0] * (reach + push) + tg[0] * slide * span, cy: base[1] + d[1] * (reach + push) + tg[1] * slide * span });
      }
      const cubic = (t) => { const k = 1 - t; return [k ** 3 * P1[0] + 3 * k * k * t * C1[0] + 3 * k * t * t * C2[0] + t ** 3 * P2[0], k ** 3 * P1[1] + 3 * k * k * t * C1[1] + 3 * k * t * t * C2[1] + t ** 3 * P2[1]]; };
      edge = { kind: "loop", path: `M ${R2(P1[0])} ${R2(P1[1])} C ${R2(C1[0])} ${R2(C1[1])} ${R2(C2[0])} ${R2(C2[1])} ${R2(P2[0])} ${R2(P2[1])}`, arrow, cands, samples: Array.from({ length: 21 }, (_, i) => cubic(i / 20)), points: [P1, C1, C2, P2] };
    } else {
      const two = groups.has(`${g.to}\u0000${g.from}`);
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), u = [dx / L, dy / L], nrm = [-u[1], u[0]];
      const peak = two ? Math.min(60, Math.max(24, 0.22 * L)) : 0;
      const C = [(A.x + B.x) / 2 + nrm[0] * 2 * peak, (A.y + B.y) / 2 + nrm[1] * 2 * peak];
      const d0 = two ? norm(C[0] - A.x, C[1] - A.y) : u, d1 = two ? norm(C[0] - B.x, C[1] - B.y) : [-u[0], -u[1]];
      const S = [A.x + d0[0] * r, A.y + d0[1] * r], E = [B.x + d1[0] * r, B.y + d1[1] * r];
      const arrow = arrowAt(E, two ? quadTan(S, C, E, 1) : u);
      const at = (t) => (two ? quad(S, C, E, t) : [S[0] + (E[0] - S[0]) * t, S[1] + (E[1] - S[1]) * t]);
      const tanAt = (t) => (two ? quadTan(S, C, E, t) : u);
      const away = two ? 1 : ((A.x + B.x) / 2) * nrm[0] + ((A.y + B.y) / 2) * nrm[1] >= 0 ? 1 : -1;   // the bend side, or away from the middle
      const cands = [];
      for (const extra of [0, 12, 24, 40, 60, 84]) for (const t of [0.5, 0.38, 0.62, 0.26, 0.74, 0.15, 0.85]) for (const side of [away, -away]) {
        const p = at(t), tn = tanAt(t), nm = [-tn[1], tn[0]], dist = Math.abs(nm[0]) * w / 2 + Math.abs(nm[1]) * h / 2 + 5 + extra;
        cands.push({ cx: p[0] + nm[0] * side * dist, cy: p[1] + nm[1] * side * dist });
      }
      edge = { kind: two ? "arc" : "line", path: two ? `M ${R2(S[0])} ${R2(S[1])} Q ${R2(C[0])} ${R2(C[1])} ${R2(E[0])} ${R2(E[1])}` : `M ${R2(S[0])} ${R2(S[1])} L ${R2(E[0])} ${R2(E[1])}`, arrow, cands, samples: Array.from({ length: 21 }, (_, i) => at(i / 20)), points: two ? [S, C, E] : [S, E] };
    }
    edges.push({ from: g.from, to: g.to, kind: edge.kind, path: edge.path, arrow: edge.arrow, label: null, lines: g.items, points: edge.points, cands: edge.cands, samples: edge.samples, w, h });
  }
  // Labels, after every arrow is known, so a label also keeps off the other arrows.
  for (const e of edges) { e.label = place(e.cands, e.w, e.h, e); placed.push(e.label); }

  // The entry arrow into the start state, from the left; "reset" above it when the machine has a reset input.
  const S0 = pos.get(order[0]);
  const entry = { path: `M ${R2(S0.x - r - 46)} ${R2(S0.y)} L ${R2(S0.x - r)} ${R2(S0.y)}`, arrow: arrowAt([S0.x - r, S0.y], [1, 0]), label: null, points: [[S0.x - r - 46, S0.y]] };
  if (fsm.reset_input !== undefined) {
    const w = width("reset") + 8, h = lineH + 2;
    entry.label = place([{ cx: S0.x - r - 23, cy: S0.y - h / 2 - 4 }, { cx: S0.x - r - 23, cy: S0.y + h / 2 + 4 }], w, h);
    placed.push(entry.label);
  }

  // Shift everything so the drawing starts at the margin.
  const xs = [], ys = [], margin = 14;
  for (const s of states) xs.push(s.x - r - 2, s.x + r + 2), ys.push(s.y - r - 2, s.y + r + 2);
  for (const b of placed) xs.push(b.x, b.x + b.w), ys.push(b.y, b.y + b.h);
  for (const e of [...edges, entry]) for (const p of e.points) xs.push(p[0]), ys.push(p[1]);
  const x0 = Math.min(...xs) - margin, y0 = Math.min(...ys) - margin;
  const W = Math.max(...xs) + margin - x0, H = Math.max(...ys) + margin - y0;
  const shiftPath = (p) => p.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${R2(+x - x0)} ${R2(+y - y0)}`);
  const shiftBox = (b) => (b ? { x: R2(b.x - x0), y: R2(b.y - y0), w: R2(b.w), h: R2(b.h) } : null);
  const shiftPts = (a) => a.map((p) => [R2(p[0] - x0), R2(p[1] - y0)]);
  return {
    tooMany: false, width: R2(W), height: R2(H), em, lineH, order,
    states: states.map((s) => ({ ...s, x: R2(s.x - x0), y: R2(s.y - y0) })),
    edges: edges.map(({ points, cands, samples, w, h, ...e }) => ({ ...e, path: shiftPath(e.path), arrow: shiftPts(e.arrow), label: shiftBox(e.label) })),
    entry: { path: shiftPath(entry.path), arrow: shiftPts(entry.arrow), label: shiftBox(entry.label) },
  };
}
