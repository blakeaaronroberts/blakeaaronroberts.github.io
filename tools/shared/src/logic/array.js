// The logic-array drawing of a two-level function, as a figure shows it (ARR1, Blake 2026-12-03). No DOM.
//
//   A   B   C        input ports on top, one vertical rail each, in the order of the variables;
//   |   |\  |        a complemented rail beside its true rail, its inverter at the rail's top
//   |   | ▽ ▽        (in line with the port when only the complement is used);
//   +---|-|-|--[ ]   one row per term, top to bottom in the order of the minimal form: one wide gate
//   |   +-|-|--[ ]-  (as many inputs as the term has literals) tapping the rails, a dot at each tap;
//         ...    |   each term's output runs right, then down into one wide gate below, whose
//               [ ]  output F leaves downwards. A one-literal term is a wire from its rail.
//                F
//
// sop: AND terms into an OR; pos: OR terms into an AND; nand: NAND terms into a NAND (NAND-NAND), its inverters NANDs
// with both inputs on one net. Gates come from the symbol pack's 2 to 8 input family (params.n); more than 8 terms are
// summed in groups of at most 8, and the groups' gates feed the last one. Grid steps, y up, every wire straight legs.

/** Input pin tips (x; the same for every pin, or one per pin) and the output tip (x) of each gate, n = 2 to 8 (symbols-v0.5). */
export const TIPS = {
  and_gate: [[-4, 5], [-6, 6], [-7, 7], [-8, 9], [-9, 10], [-11, 11], [-12, 12]],
  or_gate: [[-5, 5], [-6, 6], [-7, 8], [-9, 9], [-10, 10], [[-12, -12, -12, -11, -12, -12, -12], 11], [[-13, -13, -12, -12, -12, -12, -13, -13], 13]],
  nand_gate: [[-4, 6], [-6, 7], [-7, 9], [-8, 10], [-9, 12], [-11, 13], [-12, 15]],
};
export const NOT_TIPS = { A: [-4, 0], Y: [5, 0] };
/** The widest gate in the pack. */
export const MOST_INPUTS = 8;
const LETTERS = "ABCDEFGH";
const GAP = 2;        // between the boxes of neighbouring rows
const TO_GATE = 4;    // from the last rail to the term gates' inputs

/** Pin `i`'s tip of an unrotated `type` gate with n inputs, relative to its origin: [x, y]. */
function inTip(type, n, i) {
  const [x] = TIPS[type][n - 2];
  return [Array.isArray(x) ? x[i] : x, n - 1 - 2 * i];
}
const outTip = (type, n) => TIPS[type][n - 2][1];
const rot = ([x, y], deg) => ({ 0: [x, y], 270: [y, -x] }[deg]);
const at = (e, d) => { const [dx, dy] = rot(d, e.rotation ?? 0); return [e.at[0] + dx, e.at[1] + dy]; };
const same = (p, q) => p[0] === q[0] && p[1] === q[1];

/** About how wide a port's label is drawn, in grid steps (as svlayout.js reckons it). */
function labelWidth(name) {
  const [head = "", ...rest] = name.split("_").filter(Boolean);
  return (head.length * 0.75 + rest.join(",").length * 0.45) * 2.53;
}
const latexName = (name) => name.replace(/^([A-Za-z])([0-9]+)$/, "$1_{$2}");

/**
 * The circuit (without schema, id or title) of `outputs`, each { name, terms: [[{ v, neg }]] } over `variables`, drawn
 * as a logic array in `style` ("sop", "pos" or "nand"). A literal list is in the order of `variables`.
 */
export function logicArray({ variables, outputs, style }) {
  const nand = style === "nand";
  const termType = { sop: "and_gate", pos: "or_gate", nand: "nand_gate" }[style];
  const sumType = { sop: "or_gate", pos: "and_gate", nand: "nand_gate" }[style];
  const elements = [], ports = [], wires = [], junctions = [], solder = [], nets = new Map();
  const netName = (source) => (source.includes(".") ? `n_${source.split(".")[0]}` : source);
  const reads = (source, ref) => { const n = netName(source); if (!nets.has(n)) nets.set(n, [source]); nets.get(n).push(ref); };

  // Wires: a polyline from `a` to `b` (points), its corners in `via`, with no repeated or collinear corner.
  const wire = (from, to, a, via, b) => {
    const pts = [a, ...via, b].filter((p, i, all) => i === 0 || !same(p, all[i - 1]));
    const corners = pts.filter((p, i) => i > 0 && i < pts.length - 1 && !((pts[i - 1][0] === p[0] && p[0] === pts[i + 1][0]) || (pts[i - 1][1] === p[1] && p[1] === pts[i + 1][1])));
    const w = { id: `w${wires.length + 1}`, from, to, ...(corners.length ? { via: corners } : {}), route: Array(corners.length + 1).fill("straight") };
    wires.push(w);
    return w.id;
  };
  const count = new Map();
  /** A junction on wire `on` at `p` (a tap: the dot is kept by the editor's solder mark, since a tee has none of its own). */
  const tap = (net, on, p, draw) => {
    const n = (count.get(net) ?? 0) + 1;
    count.set(net, n);
    const id = `j_${net}_${n}`;
    junctions.push({ id, on, at: p });
    const w = draw(id);
    solder.push({ at: p, wires: [on, w] });
    return w;
  };
  const place = (id, type, p, n, rotation) => {
    const e = { id, type, at: p, ...(rotation ? { rotation } : {}), ...(n > 2 ? { params: { n } } : {}) };
    elements.push(e);
    return e;
  };
  const pinOf = (e, n, i) => at(e, inTip(e.type, n, i));
  const outOf = (e, n) => at(e, [e.type === "not_gate" ? NOT_TIPS.Y[0] : outTip(e.type, n), 0]);

  // Which rails are needed: a literal into a term gate as it is; a one-literal term into the last gate as it is, but
  // complemented in NAND-NAND (the last NAND complements its inputs); a function of one literal as it is.
  const need = new Map(variables.map((v) => [v, { t: false, c: false }]));
  const railOf = (lit, flip = false) => (lit.neg !== flip ? "c" : "t");
  for (const o of outputs) {
    for (const lits of o.terms) {
      if (lits.length > MOST_INPUTS) throw new Error(`A term of ${o.name} has ${lits.length} literals; the widest gate has ${MOST_INPUTS} inputs.`);
      if (lits.length > 1) for (const l of lits) need.get(l.v)[railOf(l)] = true;
      else need.get(lits[0].v)[railOf(lits[0], nand && o.terms.length > 1)] = true;
    }
  }

  // Rails and inverters. A rail is { x, source, start, taps: [{ y, ref, to, via, then }] }.
  const RAIL = nand ? 5 : 4;
  const rails = new Map();
  const invId = (v) => `${nand ? "inv" : "not"}_${v}`;
  const inverters = [];
  let x = 0, lastRail = 0;
  variables.forEach((v, i) => {
    const { t, c } = need.get(v);
    ports.push({ id: v, dir: "in", at: [x, 0], label: `$${latexName(v)}$`, side: "up" });
    let right = x;
    if (t || c) rails.set(`${v}.t`, { x, source: v, start: [x, 0], taps: [] });
    if (c) {
      const ix = t ? x + RAIL : x;
      right = ix;
      const id = invId(v);
      const e = place(id, nand ? "nand_gate" : "not_gate", [ix, -9], 2, 270);
      const out = nand ? outOf(e, 2) : at(e, NOT_TIPS.Y);
      rails.set(`${v}.c`, { x: ix, source: `${id}.Y`, start: out, taps: [] });
      inverters.push(e);
      // The inverter's input: from the port straight down, or a branch off the true rail 2 below the port. A NAND's
      // two inputs share it: the wire turns at a tee one step above them, and B branches off there.
      const a = nand ? pinOf(e, 2, 0) : at(e, NOT_TIPS.A), tee = [ix, a[1] + 1];
      const into = nand ? [tee, [a[0], tee[1]]] : [];
      const then = nand ? (w) => tap(v, w, tee, (j) => { const b = pinOf(e, 2, 1); reads(v, `${id}.B`); return wire(j, `${id}.B`, tee, [[b[0], tee[1]]], b); }) : null;
      rails.get(`${v}.t`).taps.push(t ? { y: -2, ref: `${id}.A`, to: a, via: [[ix, -2], ...into], then } : { y: tee[1], ref: `${id}.A`, to: a, via: into, then });
    }
    lastRail = right;
    const next = variables[i + 1];
    const clear = next ? Math.ceil((labelWidth(v) + labelWidth(next)) / 2 + 0.5) : 0;
    x = Math.max(right + RAIL, x + clear);
  });
  const railFor = (lit, flip = false) => rails.get(`${lit.v}.${railOf(lit, flip)}`);

  // Rows and the gates they feed, one output after another.
  const inX = lastRail + TO_GATE;
  let top = (inverters.length ? Math.min(...inverters.map((e) => outOf(e, 2)[1])) : 0) - 3;
  outputs.forEach((o, k) => {
    const pre = outputs.length > 1 ? `o${k + 1}_` : "";
    if (o.constant !== undefined) {
      // A constant: a VDD above its port (its wire leaves the symbol downward) or a ground below it (its wire leaves upward).
      const one = o.constant === 1, id = `${pre}${one ? "vdd" : "gnd"}`;
      place(id, one ? "vdd" : "ground", [inX, top - (one ? 2 : 6)], 2);
      const pin = [inX, top - (one ? 3 : 5)], port = { id: o.name, dir: "out", label: `$${latexName(o.name)}$`, at: [inX, top - (one ? 6 : 2)], side: one ? "down" : "up" };
      ports.push(port);
      reads(`${id}.1`, port.id);
      if (one) wire(`${id}.1`, port.id, pin, [], port.at); else wire(port.id, `${id}.1`, port.at, [], pin);
      top -= 9;
      return;
    }
    const m = o.terms.length;
    const rows = o.terms.map((lits, r) => {
      const n = lits.length, half = n > 1 ? n : 1, y = top - half;
      top = y - half - GAP;
      if (n === 1) return { lits, y, out: null };
      const g = place(`${pre}t${r + 1}`, termType, [inX - Math.min(...lits.map((_, i) => inTip(termType, n, i)[0])), y], n);
      lits.forEach((l, i) => railFor(l).taps.push({ y: pinOf(g, n, i)[1], ref: `${g.id}.${LETTERS[i]}`, to: pinOf(g, n, i), via: [] }));
      return { lits, y, gate: g, out: outOf(g, n) };
    });
    const outX = Math.max(inX, ...rows.map((r) => r.out?.[0] ?? inX));
    const port = { id: o.name, dir: "out", label: `$${latexName(o.name)}$` };
    ports.push(port);
    // A row into a pin: from its gate, or from its rail (a one-literal term), with `via` before the pin.
    const feed = (row, ref, to, via, flip) => {
      if (row.gate) { reads(`${row.gate.id}.Y`, ref); wire(`${row.gate.id}.Y`, ref, row.out, via, to); }
      else railFor(row.lits[0], flip).taps.push({ y: row.y, ref, to, via });
    };

    if (m === 1) {
      const row = rows[0];
      if (nand && row.gate) {
        // NAND-NAND of one term: the term's NAND, then a NAND with both inputs on its output.
        const cx = row.out[0] + 6, inv = place(`${pre}inv`, "nand_gate", [cx, row.y], 2), tee = [cx - 5, row.y];
        const a = pinOf(inv, 2, 0), b = pinOf(inv, 2, 1), src = `${row.gate.id}.Y`;
        reads(src, `${inv.id}.A`); reads(src, `${inv.id}.B`);
        const w = wire(src, `${inv.id}.A`, row.out, [tee, [tee[0], a[1]]], a);
        tap(netName(src), w, tee, (j) => wire(j, `${inv.id}.B`, tee, [[tee[0], b[1]]], b));
        const y = outOf(inv, 2);
        Object.assign(port, { at: [y[0] + 3, y[1]], side: "right" });
        reads(`${inv.id}.Y`, port.id);
        wire(`${inv.id}.Y`, port.id, y, [], port.at);
      } else {
        Object.assign(port, { at: [outX + 3, row.y], side: "right" });
        feed(row, port.id, port.at, [], false);
      }
      top = row.y - 6;
      return;
    }

    // Groups of at most 8 terms, the first group rightmost, so no row's wire crosses another's.
    const g = Math.ceil(m / MOST_INPUTS), size = Math.ceil(m / g);
    const groups = Array.from({ length: g }, (_, j) => rows.slice(j * size, (j + 1) * size));
    if (g > MOST_INPUTS) throw new Error(`${o.name} has ${m} terms; at most ${MOST_INPUTS * MOST_INPUTS} can be drawn.`);
    const rowsBottom = rows.at(-1).y - (rows.at(-1).gate ? rows.at(-1).lits.length : 1);
    const lowestTip = Math.min(...groups.map((rs) => Math.min(...rs.map((_, i) => (rs.length > 1 ? inTip(sumType, rs.length, i)[0] : 0)))));
    const fy = rowsBottom - GAP + lowestTip;
    let cursor = outX + 2;
    const sums = [];   // per group: { source, at } of what it gives the last gate
    let last = null;
    for (let j = g - 1; j >= 0; j--) {
      const rs = groups[j], n = rs.length;
      const gate = place(g === 1 ? `${pre}out` : `${pre}s${j + 1}`, sumType, [cursor + n - 1, fy], n, 270);
      if (g === 1) last = { id: gate.id, n, e: gate };
      rs.forEach((row, i) => { const p = pinOf(gate, n, i); feed(row, `${gate.id}.${LETTERS[i]}`, p, [[p[0], row.y]], nand); });
      cursor = gate.at[0] + n + 2;
      sums[j] = { source: `${gate.id}.Y`, at: outOf(gate, n) };
      if (nand && g > 1) {
        // A group's NAND gives the OR of its terms; the last NAND wants its complement: a NAND with both inputs on it.
        const tee = [gate.at[0], sums[j].at[1] - 2];
        const inv = place(`${pre}inv${j + 1}`, "nand_gate", [tee[0], tee[1] - 5], 2, 270);
        const a = pinOf(inv, 2, 0), b = pinOf(inv, 2, 1), src = sums[j].source;
        reads(src, `${inv.id}.A`); reads(src, `${inv.id}.B`);
        const w = wire(src, `${inv.id}.A`, sums[j].at, [tee, [a[0], tee[1]]], a);
        tap(netName(src), w, tee, (jn) => wire(jn, `${inv.id}.B`, tee, [[b[0], tee[1]]], b));
        sums[j] = { source: `${inv.id}.Y`, at: outOf(inv, 2) };
      }
    }
    if (g > 1) {
      // The groups' outputs step down to levels of their own, then right into the last gate below them.
      const bottom = Math.min(...sums.map((s) => s.at[1]));
      const fx = Math.max(...sums.map((s) => s.at[0])) + 1 + g;
      const levels = sums.map((_, j) => bottom - 2 - 2 * j);
      const e = place(`${pre}out`, sumType, [fx, Math.min(...levels) - GAP + Math.min(...sums.map((_, i) => inTip(sumType, g, i)[0]))], g, 270);
      sums.forEach((s, j) => {
        const p = pinOf(e, g, j);
        reads(s.source, `${e.id}.${LETTERS[j]}`);
        wire(s.source, `${e.id}.${LETTERS[j]}`, s.at, [[s.at[0], levels[j]], [p[0], levels[j]]], p);
      });
      last = { id: e.id, n: g, e };
    }
    const y = outOf(last.e, last.n);
    Object.assign(port, { at: [y[0], y[1] - 3], side: "down" });
    reads(`${last.id}.Y`, port.id);
    wire(`${last.id}.Y`, port.id, y, [], port.at);
    top = port.at[1] - 6;
  });

  // The rails, each from its source down to its last tap; the taps above it branch off at a dot.
  for (const [, rail] of rails) {
    if (!rail.taps.length) continue;
    const taps = rail.taps.sort((a, b) => b.y - a.y), end = taps.at(-1), net = netName(rail.source);
    for (const t of taps) reads(rail.source, t.ref);
    const id = wire(rail.source, end.ref, rail.start, [[rail.x, end.y], ...end.via], end.to);
    end.then?.(id);
    for (const t of taps.slice(0, -1)) {
      const p = [rail.x, t.y];
      const w = tap(net, id, p, (j) => wire(j, t.ref, p, t.via, t.to));
      t.then?.(w);
    }
  }
  // (An input no output uses has no wire, so it has no net: the editor reads none either.)
  return { elements, ports, wires, junctions, nets: Object.fromEntries(nets), solder };
}
