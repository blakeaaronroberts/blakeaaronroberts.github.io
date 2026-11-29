// Junction dots and line-end joints, as the toolbox draws them. No DOM.
//
// A tap counts 2 (the tapped wire continues on both sides) and each wire that ends
// on the junction adds 1. At theme.json's junction.min_wires (4), a solder-dot choice
// controls whether the junction is connected. Dots (the toolbox's house rule, dot_min_wires):
// only where min_wires (4) wire directions meet in the drawing, so a T-junction has no dot;
// wires that merely cross share no junction and no dot.
//
// Joints (toolbox circuit.py, Circuit._line_end): lines have flat ends. Where two line
// ends meet at an angle, a round joint one line width across fills the notch; where
// they meet in a straight line, a smaller patch only covers the hairline seam. The patch's
// size is theme.json's line.straight_joint_frac (a fraction of the line width); the editor
// has no size of its own.

import { pinOf } from "./geometry.js";
import { isPoint, junctionConnected, wireCorners } from "./doc.js";
import { onPolyline } from "./router.js";

/** Wires meeting at each junction: 2 for the tap plus one per wire end on it. */
export function junctionCounts(doc) {
  const counts = new Map(doc.junctions.map((j) => [j.id, 2]));
  for (const w of doc.wires) {
    for (const end of [w.from, w.to]) if (!isPoint(end) && counts.has(end)) counts.set(end, counts.get(end) + 1);
  }
  return counts;
}

/**
 * Junction dots: a dot only where the pack's junction.min_wires (4) distinct wire directions meet, read from the drawing
 * itself, so a tee, a corner, wires laid along each other and a plain crossing never get one (2026-11-29: an imported
 * circuit had dots on corners). Every point a wire ends or turns on is checked: each wire passing through it adds two
 * directions, each wire or pin lead ending or turning on it adds its own, and the same direction counts once. A four-way
 * junction the user marked unconnected (the solder-dot choice) keeps no dot; a solder crossing keeps its dot.
 * Returns [{ id?, at, wires, on }]: `id` when a junction object sits there, `wires` the directions met, `on` a wire.
 */
export function dots(doc, pack) {
  const counts = junctionCounts(doc), min = pack.theme.junction.min_wires;
  const unconnected = new Set(doc.junctions.filter((j) => counts.get(j.id) >= pack.theme.junction.min_wires && !junctionConnected(doc, j.id)).map((j) => `${j.at[0]},${j.at[1]}`));
  const polylines = doc.wires.map((w) => [w.id, wireCorners(doc, pack, w)]).filter(([, c]) => c && c.length >= 2);
  const key = (p) => `${+p[0].toFixed(6)},${+p[1].toFixed(6)}`;
  const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
  const dirKey = (v) => { const n = Math.hypot(v[0], v[1]); return n < 1e-9 ? null : `${Math.round((v[0] / n) * 1000)},${Math.round((v[1] / n) * 1000)}`; };
  const leads = [];
  for (const el of doc.elements) {
    const def = pack.defFor(el);
    if (!def) continue;
    for (const name of Object.keys(def.pins)) { const { at, dir } = pinOf(el, def, name); leads.push({ at, into: [-dir[0], -dir[1]] }); }
  }
  const points = new Map();
  for (const [, c] of polylines) for (const p of c) points.set(key(p), p);   // every end and corner: a wire laid along another meets it at a corner
  const result = [];
  for (const [k, p] of points) {
    if (unconnected.has(`${p[0]},${p[1]}`)) continue;
    const dirs = new Set(), on = new Set();
    for (const [id, c] of polylines) {
      for (let i = 0; i + 1 < c.length; i++) {
        const a = c[i], b = c[i + 1];
        if (same(a, b)) continue;
        if (same(p, a)) { dirs.add(dirKey([b[0] - a[0], b[1] - a[1]])); on.add(id); }
        else if (same(p, b)) { dirs.add(dirKey([a[0] - b[0], a[1] - b[1]])); on.add(id); }
        else if (onPolyline(p, [a, b])) { dirs.add(dirKey([b[0] - a[0], b[1] - a[1]])); dirs.add(dirKey([a[0] - b[0], a[1] - b[1]])); on.add(id); }
      }
    }
    for (const l of leads) if (same(l.at, p)) dirs.add(dirKey(l.into));
    dirs.delete(null);
    if (dirs.size < min) continue;
    const j = doc.junctions.find((x) => same(x.at, p));
    result.push({ ...(j ? { id: j.id } : {}), at: p, wires: dirs.size, on: j?.on ?? [...on][0] });
  }
  for (const crossing of doc.groups?.solder_crossings ?? []) {
    const ids = crossing.wires.filter((id) => {
      const wire = doc.wires.find((item) => item.id === id);
      const corners = wire && wireCorners(doc, pack, wire);
      return corners && onPolyline(crossing.at, corners);
    });
    if (ids.length >= 2 && !result.some((dot) => same(dot.at, crossing.at))) result.push({ at: crossing.at, wires: ids.length, on: ids[0] });
  }
  return result;
}

const unit = (v) => { const n = Math.hypot(v[0], v[1]); return [v[0] / n, v[1] / n]; };

/** Every line end: pin leads (pointing into the lead) and both ends of every wire (pointing into the wire). */
export function lineEnds(doc, pack, corners) {
  const ends = [];
  for (const el of doc.elements) {
    const def = pack.defFor(el);
    if (!def) continue;
    for (const name of Object.keys(def.pins)) {
      if (def.pins[name].lead?.length === 0) continue;       // a block pin on its outline has no lead: the wire's end butts the outline
      const { at, dir } = pinOf(el, def, name);
      ends.push({ at, into: [-dir[0], -dir[1]], owner: `${el.id}.${name}` });
    }
  }
  const arrow = new Map(doc.wires.map((w) => [w.id, w.arrow]));
  for (const [id, c] of corners) {
    if (c.length < 2) continue;
    const n = c.length;
    // an end with an arrowhead is not a flat line end: the head's tip is the point it points at, and no joint belongs there
    const a = arrow.get(id), start = a !== "start" && a !== "both", end = a !== "end" && a !== "both";
    if (start) ends.push({ at: c[0], into: unit([c[1][0] - c[0][0], c[1][1] - c[0][1]]), owner: id });
    if (end) ends.push({ at: c[n - 1], into: unit([c[n - 2][0] - c[n - 1][0], c[n - 2][1] - c[n - 1][1]]), owner: id });
  }
  return ends;
}

/**
 * Joints where two or more line ends meet: {at, straight, owners}. Ends that all point the same
 * way (the same line twice) need nothing. If every end lies on one axis the joint is a
 * straight seam patch; otherwise it is a full round joint. `owners` names the lines that end
 * there: wire ids, and "element.pin" for a pin's lead.
 */
export function joints(doc, pack, corners) {
  const counts = junctionCounts(doc);
  const unconnected = new Set(doc.junctions
    .filter((j) => counts.get(j.id) >= pack.theme.junction.min_wires && !junctionConnected(doc, j.id))
    .map((j) => `${j.at[0]},${j.at[1]}`));
  const byPoint = new Map();
  for (const e of lineEnds(doc, pack, corners)) {
    const k = `${e.at[0]},${e.at[1]}`;
    if (!byPoint.has(k)) byPoint.set(k, []);
    byPoint.get(k).push(e);
  }
  const out = [];
  for (const ends of byPoint.values()) {
    if (unconnected.has(`${ends[0].at[0]},${ends[0].at[1]}`)) continue;
    if (ends.length < 2) continue;
    const d0 = ends[0].into;
    const dot = (e) => e.into[0] * d0[0] + e.into[1] * d0[1];
    if (ends.every((e) => dot(e) > 0.99)) continue;
    out.push({ at: ends[0].at, straight: ends.every((e) => Math.abs(dot(e)) > 0.99), owners: ends.map((e) => e.owner) });
  }
  return out;
}
