// The Block Diagram document and every edit to it. No DOM. Every edit returns a new document; none changes one in place,
// so shared/src/history.js can keep whole values.
//
// A document (format "block-diagram/0.2"; 0.1 files open and gain empty props):
//   { format, title, seq, blocks: [Block], edges: [Edge] }
//   Block: { id, shape, x, y, w, h, name, tag, desc, link, ports: [{ id, side, t }] }
//     name  the text inside the shape       tag   the free label, drawn outside      desc  a small line under the name
//     link  the file name of a child diagram (not followed in v1; no nesting)
//     port  side "n" "e" "s" "w", t 0..1 along that side of the block's box (the point is where the outline is crossed)
//   Edge: { id, from: { block, port }, to: { block, port }, arrows: "none" | "start" | "end" | "both",
//           label: { text, mode: "text" | "tex", t } | null, props: { <name>: <string> } }
//     one label per edge, t along the route; props are the interface properties (set by interface-definition)
// Fields a later interface-definition tool fills go through fillFields(); nothing else is needed to feed them.

import { route } from "../../shared/src/editor/router.js";

export const FORMAT = "block-diagram/0.2";
export const OLD_FORMATS = Object.freeze(["block-diagram/0.1"]);   // read, then migrated forward (edges gain props: {})
export const SHAPES = Object.freeze(["square", "circle", "triangle", "rounded", "diamond"]);
export const SIDES = Object.freeze(["n", "e", "s", "w"]);
export const ARROWS = Object.freeze(["none", "start", "end", "both"]);
export const BLOCK_FIELDS = Object.freeze(["name", "tag", "desc", "link"]);
export const GRID = 10, MIN_SIZE = 30, PORT_PICK = 6;
const DEFAULT_SIZE = { square: [60, 60], circle: [60, 60], triangle: [70, 60], rounded: [80, 50], diamond: [80, 60] };
const OUT = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

const snap = (v) => Math.round(v / GRID) * GRID;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const text = (v, max = 400) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max);

export const newDoc = (title = "Block diagram") => ({ format: FORMAT, title: text(title, 80), seq: 0, blocks: [], edges: [] });
export const block = (doc, id) => doc.blocks.find((b) => b.id === id) ?? null;
export const edge = (doc, id) => doc.edges.find((e) => e.id === id) ?? null;
const replaceBlock = (doc, id, fn) => ({ ...doc, blocks: doc.blocks.map((b) => (b.id === id ? fn(b) : b)) });
const need = (doc, id) => block(doc, id) ?? (() => { throw new Error(`no block "${id}"`); })();
const next = (doc, prefix) => { const seq = doc.seq + 1; return [{ ...doc, seq }, `${prefix}${seq}`]; };

/** Whether this shape keeps equal width and height. */
export const keepsSquare = (shape) => shape === "square" || shape === "circle";

export function addBlock(doc, shape, at = [0, 0]) {
  if (!SHAPES.includes(shape)) throw new Error(`not a shape: ${shape}`);
  const [d, id] = next(doc, "b");
  const [w, h] = DEFAULT_SIZE[shape];
  const b = { id, shape, x: snap(at[0]), y: snap(at[1]), w, h, name: "", tag: "", desc: "", link: "", ports: [] };
  return { doc: { ...d, blocks: [...d.blocks, b] }, id };
}

export function moveBlock(doc, id, dx, dy) {
  need(doc, id);
  return replaceBlock(doc, id, (b) => ({ ...b, x: b.x + Math.round(dx), y: b.y + Math.round(dy) }));
}

/** Resize one block by dragging a handle ("n" "e" "s" "w" "ne" "nw" "se" "sw") by (dx, dy). The opposite side stays put. */
export function resizeBlock(doc, id, handle, dx, dy) {
  need(doc, id);
  return replaceBlock(doc, id, (b) => {
    let { x, y, w, h } = b;
    const right = x + w, bottom = y + h;
    if (handle.includes("e")) w = Math.max(MIN_SIZE, snap(w + dx));
    if (handle.includes("w")) { w = Math.max(MIN_SIZE, snap(w - dx)); x = right - w; }
    if (handle.includes("s")) h = Math.max(MIN_SIZE, snap(h + dy));
    if (handle.includes("n")) { h = Math.max(MIN_SIZE, snap(h - dy)); y = bottom - h; }
    if (keepsSquare(b.shape)) {
      const s = Math.max(w, h);
      if (handle.includes("w")) x = right - s;
      if (handle.includes("n")) y = bottom - s;
      w = h = s;
    }
    return { ...b, x, y, w, h };
  });
}

/** Scale every block's position (about `about`) and size by `factor`, so the whole diagram grows or shrinks together. */
export function scaleAll(doc, factor, about = [0, 0]) {
  if (!(factor > 0)) throw new Error("the scale factor must be positive");
  const s = (v, o) => Math.round(o + (v - o) * factor);
  return { ...doc, blocks: doc.blocks.map((b) => ({ ...b, x: s(b.x, about[0]), y: s(b.y, about[1]), w: Math.max(MIN_SIZE, Math.round(b.w * factor)), h: Math.max(MIN_SIZE, Math.round(b.h * factor)) })) };
}

export function setBlockField(doc, id, field, value) {
  if (!BLOCK_FIELDS.includes(field)) throw new Error(`not a block field: ${field}`);
  need(doc, id);
  return replaceBlock(doc, id, (b) => ({ ...b, [field]: text(value, field === "desc" ? 200 : 120) }));
}

// ---- ports and the outline ----

/** The outline point of a block for a side and t (0..1 along that side of the box): where a line along the box side meets the shape. */
export function outlinePoint(b, side, t) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  if (side === "n" || side === "s") {
    const x = b.x + t * b.w, u = Math.abs((x - cx) / (b.w / 2));   // 0 at the middle, 1 at the sides
    const up = side === "n";
    switch (b.shape) {
      case "circle": { const r = Math.sqrt(Math.max(0, 1 - u * u)); return [x, cy + (up ? -1 : 1) * (b.h / 2) * r]; }
      case "diamond": return [x, cy + (up ? -1 : 1) * (b.h / 2) * (1 - u)];
      case "triangle": return [x, up ? b.y + b.h * u : b.y + b.h];   // apex up
      default: return [x, up ? b.y : b.y + b.h];
    }
  }
  const y = b.y + t * b.h, v = Math.abs((y - cy) / (b.h / 2));
  const east = side === "e";
  switch (b.shape) {
    case "circle": { const r = Math.sqrt(Math.max(0, 1 - v * v)); return [cx + (east ? 1 : -1) * (b.w / 2) * r, y]; }
    case "diamond": return [cx + (east ? 1 : -1) * (b.w / 2) * (1 - v), y];
    case "triangle": { const half = (b.w / 2) * t; return [cx + (east ? 1 : -1) * half, y]; }
    default: return [east ? b.x + b.w : b.x, y];
  }
}

/** Distance from the outline polygon (sampled) to p is at most `tol`. */
export function onOutline(b, p, tol = 2) {
  return outlineSamples(b).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) <= tol) || distToOutline(b, p) <= tol;
}
function outlineSamples(b) {
  const out = [];
  for (const side of SIDES) for (let i = 0; i <= 20; i++) out.push(outlinePoint(b, side, i / 20));
  return out;
}
function distToOutline(b, p) {
  // Nearest sampled point is enough for picking: the samples are 1/20 of a side apart.
  return Math.min(...outlineSamples(b).map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])));
}

/** For a click at p: the side and t of the nearest outline point within PORT_PICK px, or null. */
export function nearestEdge(b, p, pick = PORT_PICK) {
  let best = null;
  for (const side of SIDES) {
    for (let i = 1; i <= 19; i++) {
      const t = i / 20, q = outlinePoint(b, side, t), d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d <= pick && (!best || d < best.d)) best = { side, t, d };
    }
  }
  return best ? { side: best.side, t: Math.round(best.t * 100) / 100 } : null;
}

export function addPort(doc, id, side, t = 0.5) {
  if (!SIDES.includes(side)) throw new Error(`not a side: ${side}`);
  need(doc, id);
  const [d, port] = next(doc, "p");
  const nd = replaceBlock(d, id, (b) => ({ ...b, ports: [...b.ports, { id: port, side, t: clamp(Math.round(t * 100) / 100, 0.05, 0.95) }] }));
  return { doc: nd, port };
}

export function removePort(doc, id, port) {
  need(doc, id);
  const nd = replaceBlock(doc, id, (b) => ({ ...b, ports: b.ports.filter((p) => p.id !== port) }));
  return { ...nd, edges: nd.edges.filter((e) => !touches(e, id, port)) };
}
const touches = (e, id, port) => (e.from.block === id && (!port || e.from.port === port)) || (e.to.block === id && (!port || e.to.port === port));

export function removeBlock(doc, id) {
  need(doc, id);
  return { ...doc, blocks: doc.blocks.filter((b) => b.id !== id), edges: doc.edges.filter((e) => !touches(e, id)) };
}

/** Where a port is, and which way it points out of the block. */
export function portPoint(doc, id, port) {
  const b = need(doc, id), p = b.ports.find((q) => q.id === port);
  if (!p) throw new Error(`no port "${port}" on ${id}`);
  const [x, y] = outlinePoint(b, p.side, p.t);
  return { at: [Math.round(x), Math.round(y)], dir: OUT[p.side] };
}

// ---- edges ----

export function addEdge(doc, from, to, arrows = "end") {
  for (const end of [from, to]) portPoint(doc, end.block, end.port);   // both ends must exist
  if (from.block === to.block && from.port === to.port) throw new Error("an edge needs two different ports");
  if (!ARROWS.includes(arrows)) throw new Error(`not an arrow mode: ${arrows}`);
  const [d, id] = next(doc, "e");
  return { doc: { ...d, edges: [...d.edges, { id, from: { ...from }, to: { ...to }, arrows, label: null, props: {} }] }, id };
}

export function setEdge(doc, id, patch) {
  if (!edge(doc, id)) throw new Error(`no edge "${id}"`);
  if (patch.arrows !== undefined && !ARROWS.includes(patch.arrows)) throw new Error(`not an arrow mode: ${patch.arrows}`);
  return { ...doc, edges: doc.edges.map((e) => (e.id === id ? { ...e, ...(patch.arrows ? { arrows: patch.arrows } : {}) } : e)) };
}

export const removeEdge = (doc, id) => ({ ...doc, edges: doc.edges.filter((e) => e.id !== id) });

/** The single label of an edge: a patch of { text, mode, t }. Empty text removes the label. */
export function setEdgeLabel(doc, id, patch) {
  const e = edge(doc, id);
  if (!e) throw new Error(`no edge "${id}"`);
  const cur = e.label ?? { text: "", mode: "text", t: 0.5 };
  const mode = patch.mode ?? cur.mode;
  if (mode !== "text" && mode !== "tex") throw new Error(`not a label mode: ${mode}`);
  const label = { text: patch.text === undefined ? cur.text : text(patch.text, 200), mode, t: clamp(Number.isFinite(patch.t) ? patch.t : cur.t, 0, 1) };
  return { ...doc, edges: doc.edges.map((x) => (x.id === id ? { ...x, label: label.text ? label : null } : x)) };
}

const cleanProps = (o) => { const r = {}; if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { const n = text(k, 80).trim(); if (n) r[n] = text(v, 200); } return r; };

/** Replace the interface properties of an edge: { name: value } (all strings). */
export function setEdgeProps(doc, id, props) {
  if (!edge(doc, id)) throw new Error(`no edge "${id}"`);
  return { ...doc, edges: doc.edges.map((e) => (e.id === id ? { ...e, props: cleanProps(props) } : e)) };
}

/** The corners of an edge: right angles only, leaving and entering each port along its side's normal. */
export function edgePath(doc, e) {
  const a = portPoint(doc, e.from.block, e.from.port), b = portPoint(doc, e.to.block, e.to.port);
  const pts = route({ at: a.at, dir: a.dir }, { at: b.at, dir: b.dir });
  return pts.length < 2 ? [a.at, b.at] : pts;
}

/** The point at fraction t of a polyline's length. */
export function pointAlong(path, t) {
  const lens = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1]));
  const total = lens.reduce((s, v) => s + v, 0);
  if (!total) return [...path[0]];
  let want = clamp(t, 0, 1) * total;
  for (let i = 0; i < lens.length; i++) {
    if (want <= lens[i] || i === lens.length - 1) { const f = lens[i] ? want / lens[i] : 0; return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f]; }
    want -= lens[i];
  }
  return [...path[path.length - 1]];
}

/** The fraction t of the polyline's length nearest to p (used to drag a label along its edge). */
export function nearestT(path, p) {
  const lens = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1]));
  const total = lens.reduce((s, v) => s + v, 0);
  if (!total) return 0;
  let best = { d: Infinity, at: 0 }, run = 0;
  path.slice(1).forEach((q, i) => {
    const a = path[i], dx = q[0] - a[0], dy = q[1] - a[1], l2 = dx * dx + dy * dy;
    const f = l2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1) : 0;
    const d = Math.hypot(a[0] + dx * f - p[0], a[1] + dy * f - p[1]);
    if (d < best.d) best = { d, at: run + lens[i] * f };
    run += lens[i];
  });
  return best.at / total;
}

// ---- fields from another tool ----

/**
 * Fill fields from a patch, as an interface-definition tool would: { blocks: { <id>: { name, tag, desc, link } },
 * edges: { <id>: { label: { text, mode, t }, arrows } } }. Unknown ids and unknown fields are skipped, never an error.
 */
export function fillFields(doc, patch = {}) {
  let d = doc;
  for (const [id, f] of Object.entries(patch.blocks ?? {})) {
    if (!block(d, id)) continue;
    for (const k of BLOCK_FIELDS) if (typeof f?.[k] === "string") d = setBlockField(d, id, k, f[k]);
  }
  for (const [id, f] of Object.entries(patch.edges ?? {})) {
    if (!edge(d, id)) continue;
    if (f?.label) d = setEdgeLabel(d, id, f.label);
    if (ARROWS.includes(f?.arrows)) d = setEdge(d, id, { arrows: f.arrows });
    if (f?.props) d = setEdgeProps(d, id, f.props);
  }
  return d;
}

// ---- file ----

export const serialize = (doc) => JSON.stringify(doc, null, 2);

/** Read a document from text; throws a sentence saying what is wrong. */
export function parse(source) {
  let o;
  try { o = JSON.parse(source); } catch (e) { throw new Error(`Not a block diagram file: ${e.message}`); }
  if (!o || ![FORMAT, ...OLD_FORMATS].includes(o.format)) throw new Error(`Not a block diagram file: its format is ${JSON.stringify(o?.format)}, not "${FORMAT}"`);
  if (!Array.isArray(o.blocks) || !Array.isArray(o.edges)) throw new Error("Not a block diagram file: blocks and edges are missing");
  const num = (v) => Number.isFinite(v);
  for (const b of o.blocks) {
    if (!SHAPES.includes(b.shape)) throw new Error(`Block ${b.id}: "${b.shape}" is not a shape`);
    if (![b.x, b.y, b.w, b.h].every(num)) throw new Error(`Block ${b.id}: its position or size is not a number`);
    for (const p of b.ports ?? []) if (!SIDES.includes(p.side)) throw new Error(`Port ${p.id}: "${p.side}" is not a side`);
  }
  const doc = { format: FORMAT, title: text(o.title, 80), seq: Number.isInteger(o.seq) ? o.seq : o.blocks.length + o.edges.length, blocks: o.blocks.map((b) => ({ id: String(b.id), shape: b.shape, x: b.x, y: b.y, w: b.w, h: b.h, name: text(b.name, 120), tag: text(b.tag, 120), desc: text(b.desc, 200), link: text(b.link, 120), ports: (b.ports ?? []).map((p) => ({ id: String(p.id), side: p.side, t: clamp(Number(p.t) || 0.5, 0, 1) })) })), edges: [] };
  for (const e of o.edges) {
    try { portPoint(doc, e.from?.block, e.from?.port); portPoint(doc, e.to?.block, e.to?.port); } catch { throw new Error(`Edge ${e.id}: it joins a port that does not exist`); }
    const label = e.label?.text ? { text: text(e.label.text, 200), mode: e.label.mode === "tex" ? "tex" : "text", t: clamp(Number(e.label.t) || 0.5, 0, 1) } : null;
    doc.edges.push({ id: String(e.id), from: { block: e.from.block, port: e.from.port }, to: { block: e.to.block, port: e.to.port }, arrows: ARROWS.includes(e.arrows) ? e.arrows : "end", label, props: cleanProps(e.props) });
  }
  return doc;
}

/** Copy blocks: the blocks and the edges whose both ends are among them, as plain data (ids are renumbered on paste). */
export function copyBlocks(doc, ids) {
  const set = new Set(ids), blocks = doc.blocks.filter((b) => set.has(b.id));
  return { blocks: structuredClone(blocks), edges: structuredClone(doc.edges.filter((e) => set.has(e.from.block) && set.has(e.to.block))) };
}

/** Paste a copy shifted by `offset`: fresh ids, edges between the pasted blocks kept. Returns { doc, blocks, edges } (the new ids). */
export function pasteBlocks(doc, clip, offset = [0, 0]) {
  let d = doc;
  const map = new Map(), blocks = [], edges = [];
  for (const b of clip.blocks) {
    let id; [d, id] = next(d, "b");
    map.set(b.id, id); blocks.push(id);
    d = { ...d, blocks: [...d.blocks, { ...structuredClone(b), id, x: b.x + offset[0], y: b.y + offset[1] }] };
  }
  for (const e of clip.edges) {
    let id; [d, id] = next(d, "e");
    edges.push(id);
    d = { ...d, edges: [...d.edges, { ...structuredClone(e), id, from: { ...e.from, block: map.get(e.from.block) }, to: { ...e.to, block: map.get(e.to.block) } }] };
  }
  return { doc: d, blocks, edges };
}
