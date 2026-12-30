// The Block Diagram document and every edit to it. No DOM. Every edit returns a new document; none changes one in place,
// so shared/src/history.js can keep whole values.
//
// A document (format "block-diagram/0.7"; 0.7 adds open arrows: one end of an edge may be free on the canvas; 0.6 added an edge's optional interfaceId, the link to an interface definition; 0.1 to 0.6 files open and are migrated; 0.5 adds grid ports; 0.4 added an edge's optional
// corners, via: [[x, y], ...] in px, which the route passes through):
//   { format, title, seq, blocks: [Block], edges: [Edge] }
//   Block: { id, symbol: "block", x, y, params, name, tag, desc, link }   (SHELL1.7: the schematic's built-in block element)
//     x, y   the top-left corner, in px, on the 10 px grid
//     params { shape: rect | circle | triangle | diamond | chevron, w, h (whole modules), pins?: { left, right, top, bottom: [name | {name, label}] } }
//            the symbols module's block params, so a block draws and resizes exactly as in the schematic; a module is 20 px
//     w, h, ports   the size in px and the pins as { id, side n/e/s/w, t } (as old files had them), derived from params and kept on
//            the in-memory block for readers (the Interface Definition's views); never saved
//     name  the text inside the shape       tag   the free label, drawn outside      desc  a small line under the name
//     link  the file name of a child diagram (not followed in v1; no nesting)
//   Pins replace the old free ports: a pin is one module apart from the next on its side, centred; an edge joins pins by name.
//   Old files (0.1, 0.2: { shape, w, h in px, ports: [{ id, side n/e/s/w, t }] }) are read by migrateBlock: the shape maps
//   square/rounded -> rect, size rounds up to whole modules, a port becomes a pin on its side in the order of its t, keeping its id as name.
//   Edge: { id, from: { block, port }, to: { block, port }, arrows: "none" | "start" | "end" | "both",
//           label: { text, mode: "text" | "tex", t } | null, props: { <name>: <string> } }
//     port is a pin name, or a grid port "@<side><k>": the k-th 10 px grid mark along side n/e/s/w, from the left or the top
//     (BUG17: every mark on the border is a port, no pin needed; k past the end of a shrunken side is its last mark). One label per edge, t along the route; props are the interface properties (set by interface-definition)
//     One end (never both) may be free instead: { at: [x, y], name } in px (0.7). It is a system-level interface: what the name says is
//     outside the system. A free end moves with its block, and goes when the block or the pin goes.
// Fields a later interface-definition tool fills go through fillFields(); nothing else is needed to feed them.

import { route } from "../../shared/src/editor/router.js";
import { SHAPES as BLOCK_SHAPES, canonicalParams, geometryOf, leadEnd, minSize, normalizeBlock } from "../../shared/src/editor/symbols/block.js";
import { STRINGS } from "./strings.js";

/** The version written. parse also reads OLD_FORMATS and brings them forward. */
export const FORMAT = "block-diagram/0.7";
export const OLD_FORMATS = Object.freeze(["block-diagram/0.1", "block-diagram/0.2", "block-diagram/0.3", "block-diagram/0.4", "block-diagram/0.5", "block-diagram/0.6"]);   // read, then migrated forward
export const SHAPES = Object.freeze([...BLOCK_SHAPES]);
export const SIDES = Object.freeze(["n", "e", "s", "w"]);
export const ARROWS = Object.freeze(["none", "start", "end", "both"]);
/** The text fields of a block, which another tool may fill (fillFields). */
export const BLOCK_FIELDS = Object.freeze(["name", "tag", "desc", "link"]);
/** In px: the grid, one module, one pin step and how near a click must be to a port. */
export const GRID = 10, MODULE = 20, STEP = 10, PORT_PICK = 6;
export const MIN_SIZE = MODULE;
/** The shapes the place buttons offer (a square is a box of equal sides). */
export const PLACEABLE = Object.freeze(["square", "circle", "triangle", "box", "diamond", "chevron"]);
/** The sizes a family pop-over offers, as a factor on the shape's default size (SHELL1.8). */
export const SIZES = Object.freeze({ small: 0.75, medium: 1, large: 1.5 });
const LEGACY = { square: "rect", rounded: "rect", box: "rect", circle: "circle", triangle: "triangle", diamond: "diamond" };
// Defaults fit an 8-character name at LABEL_PX (25 px) with room: see FIT_FACTOR and the "default sizes fit" test. Stored sizes are never changed.
const DEFAULT_SIZE = { rect: [7, 4], box: [7, 4], square: [7, 7], rounded: [7, 4], circle: [10, 10], triangle: [10, 6], diamond: [10, 6], chevron: [8, 4] };
/** Text area of a shape as a multiple of the name's width (a point, a curve or a slant takes room from the text). */
export const FIT_FACTOR = Object.freeze({ rect: 1, box: 1, square: 1, rounded: 1, circle: 1.5, triangle: 1.5, diamond: 1.5, chevron: 1.25 });
const KEY = { n: "top", e: "right", s: "bottom", w: "left" };
const OUT = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };   // out of the block, y down

const snap = (v) => Math.round(v / GRID) * GRID;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const text = (v, max = 400) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max);

/** An empty diagram. */
export const newDoc = (title = STRINGS.newTitle) => ({ format: FORMAT, title: text(title, 80), seq: 0, blocks: [], edges: [] });
/** The block with this id, or null. */
export const block = (doc, id) => doc.blocks.find((b) => b.id === id) ?? null;
/** The arrow with this id, or null. */
export const edge = (doc, id) => doc.edges.find((e) => e.id === id) ?? null;
const replaceBlock = (doc, id, fn) => ({ ...doc, blocks: doc.blocks.map((b) => (b.id === id ? fn(S(b)) : b)) });
const need = (doc, id) => block(doc, id) ?? (() => { throw new Error(`no block "${id}"`); })();
const next = (doc, prefix) => { const seq = doc.seq + 1; return [{ ...doc, seq }, `${prefix}${seq}`]; };

/** A block in symbol form with its size in px. */
function make(b, params) {
  const p = canonicalParams(params);
  const w = p.w * MODULE, h = p.h * MODULE, ports = [];
  for (const [id, q] of Object.entries(geometryOf(p).pins)) {
    const side = { left: "w", right: "e", top: "n", bottom: "s" }[q.side], across = side === "w" || side === "e";
    ports.push({ id, side, t: Math.round((across ? (h / 2 - q.tip[1] * STEP) / h : (w / 2 + q.tip[0] * STEP) / w) * 100) / 100 });
  }
  return { id: String(b.id), symbol: "block", x: b.x, y: b.y, w, h, ports, params: p, name: b.name ?? "", tag: b.tag ?? "", desc: b.desc ?? "", link: b.link ?? "" };
}

/** Read an old block ({ shape, w, h in px, ports }) as a symbol block. A block already in symbol form comes back as is. */
export function migrateBlock(o) {
  if (o.params) return o.w > 0 && o.h > 0 ? o : make(o, o.params);
  const shape = LEGACY[o.shape];
  if (!shape) throw new Error(`Block ${o.id}: "${o.shape}" is not a shape`);
  const pins = { left: [], right: [], top: [], bottom: [] };
  for (const side of SIDES) {
    pins[KEY[side]] = (o.ports ?? []).filter((q) => q.side === side).sort((a, b) => (Number(a.t) || 0.5) - (Number(b.t) || 0.5)).map((q) => ({ name: String(q.id) }));
  }
  const params = { shape, w: Math.max(1, Math.ceil(o.w / MODULE)), h: Math.max(1, Math.ceil(o.h / MODULE)), pins };
  return make({ ...o, x: snap(o.x), y: snap(o.y) }, params);
}
/** Any block of a document in symbol form (the Interface Definition's projections still build old-form blocks). */
export const asSymbol = (b) => S(b);
const S = (b) => (b.params && b.w > 0 ? b : migrateBlock(b));

/** The pins of a block, in drawing order: [{ id, side: "n" | "e" | "s" | "w", label }]. */
export function pinsOf(b) {
  const p = normalizeBlock(S(b).params).pins, out = [];
  for (const side of SIDES) for (const q of p[KEY[side]]) out.push({ id: q.name, side, ...(q.label ? { label: q.label } : {}) });
  return out;
}

/** The size the pins need: the smallest w and h, in modules. */
export const minModules = (b) => minSize(normalizeBlock(S(b).params).pins);

/** The block's own frame: where its centre is, in px. */
export const centreOf = (b) => { const s = S(b); return [s.x + s.w / 2, s.y + s.h / 2]; };

/** The size in modules a shape is placed at: its default, or `size` ("small" | "medium" | "large", or [w, h]). */
export function sizeFor(shape, size = "medium") {
  const base = DEFAULT_SIZE[shape];
  if (!base) throw new Error(`not a shape: ${shape}`);
  if (Array.isArray(size)) return [Math.max(1, Math.round(size[0])), Math.max(1, Math.round(size[1]))];
  const f = SIZES[size];
  if (!f) throw new Error(`not a size: ${size}`);
  return base.map((v) => Math.max(2, Math.round(v * f)));
}

/** Add a block of a palette shape with its top-left corner near `at`. `size` is a name, or [w, h] in modules. */
export function addBlock(doc, shape, at = [0, 0], size = "medium") {
  const kind = LEGACY[shape] ?? shape;
  if (!SHAPES.includes(kind) || !DEFAULT_SIZE[shape]) throw new Error(`not a shape: ${shape}`);
  const [d, id] = next(doc, "b");
  const [w, h] = sizeFor(shape, size);
  const b = make({ id, x: snap(at[0]), y: snap(at[1]) }, { shape: kind, w, h });
  return { doc: { ...d, blocks: [...d.blocks, b] }, id };
}

/** Move a block by dx, dy px; its arrows follow. */
export function moveBlock(doc, id, dx, dy) {
  need(doc, id);
  return replaceBlock(doc, id, (b) => ({ ...b, x: b.x + Math.round(dx), y: b.y + Math.round(dy) }));
}

const setParams = (b, patch) => ({ ...make(b, { ...b.params, ...patch }) });

/**
 * Resize one block by dragging a handle ("n" "e" "s" "w" "ne" "nw" "se" "sw") by (dx, dy). The size is whole modules and never
 * less than its pins need; the opposite side stays put.
 */
export function resizeBlock(doc, id, handle, dx, dy) {
  need(doc, id);
  return replaceBlock(doc, id, (b) => {
    const min = minModules(b), q = (px) => Math.round(px / MODULE);
    let { x, y } = b, w = b.params.w, h = b.params.h;
    const right = x + b.w, bottom = y + b.h;
    if (handle.includes("e")) w = Math.max(min.w, q(b.w + dx));
    if (handle.includes("w")) { w = Math.max(min.w, q(b.w - dx)); x = right - w * MODULE; }
    if (handle.includes("s")) h = Math.max(min.h, q(b.h + dy));
    if (handle.includes("n")) { h = Math.max(min.h, q(b.h - dy)); y = bottom - h * MODULE; }
    return { ...setParams({ ...b, x, y }, { w, h }) };
  });
}

/** Scale every block's position (about `about`) and size by `factor`, so the whole diagram grows or shrinks together. */
export function scaleAll(doc, factor, about = [0, 0]) {
  if (!(factor > 0)) throw new Error("the scale factor must be positive");
  const s = (v, o) => snap(o + (v - o) * factor);
  return {
    ...doc,
    edges: doc.edges.map((e) => moved(e, (q) => [s(q[0], about[0]), s(q[1], about[1])])),
    blocks: doc.blocks.map((raw) => {
      const b = S(raw), min = minModules(b);
      return setParams({ ...b, x: s(b.x, about[0]), y: s(b.y, about[1]) }, { w: Math.max(min.w, Math.round(b.params.w * factor)), h: Math.max(min.h, Math.round(b.params.h * factor)) });
    }),
  };
}

/** Set one of BLOCK_FIELDS. */
export function setBlockField(doc, id, field, value) {
  if (!BLOCK_FIELDS.includes(field)) throw new Error(`not a block field: ${field}`);
  need(doc, id);
  return replaceBlock(doc, id, (b) => ({ ...b, [field]: text(value, field === "desc" ? 200 : 120) }));
}

// ---- pins ----

/** For a click at p: the side ("n" "e" "s" "w") and t (0..1 along it) of the box side nearest p within `pick` px, or null. */
export function nearestEdge(raw, p, pick = PORT_PICK) {
  const b = S(raw), sides = { n: [b.x, b.y, b.x + b.w, b.y], s: [b.x, b.y + b.h, b.x + b.w, b.y + b.h], w: [b.x, b.y, b.x, b.y + b.h], e: [b.x + b.w, b.y, b.x + b.w, b.y + b.h] };
  let best = null;
  for (const [side, [x0, y0, x1, y1]] of Object.entries(sides)) {
    const dx = x1 - x0, dy = y1 - y0, f = clamp(((p[0] - x0) * dx + (p[1] - y0) * dy) / (dx * dx + dy * dy), 0, 1);
    const d = Math.hypot(x0 + dx * f - p[0], y0 + dy * f - p[1]);
    if (d <= pick && (!best || d < best.d)) best = { side, t: Math.round(f * 100) / 100, d };
  }
  return best && { side: best.side, t: best.t };
}

/** Where along its side (0..1) each pin of a block is: { <pin name>: t }. */
function pinTs(b) {
  const g = geometryOf(b.params), ts = {};
  for (const [name, q] of Object.entries(g.pins)) ts[name] = q.side === "left" || q.side === "right" ? (b.h / 2 - q.tip[1] * STEP) / b.h : (b.w / 2 + q.tip[0] * STEP) / b.w;
  return ts;
}

/** Add a pin on a side ("n" "e" "s" "w"), in the slot nearest t. The block grows by a module where the pin rule needs it. */
export function addPort(doc, id, side, t = 0.5) {
  if (!SIDES.includes(side)) throw new Error(`not a side: ${side}`);
  need(doc, id);
  const [d, port] = next(doc, "p");
  const nd = replaceBlock(d, id, (b) => {
    const pins = structuredClone(normalizeBlock(b.params).pins), key = KEY[side], ts = pinTs(b);
    const at = pins[key].filter((q) => ts[q.name] < t).length;
    pins[key].splice(at, 0, { name: port });
    return setParams(b, { pins });
  });
  return { doc: nd, port };
}

/** Remove a named pin and the arrows on it. */
export function removePort(doc, id, port) {
  need(doc, id);
  const nd = replaceBlock(doc, id, (b) => {
    const pins = structuredClone(normalizeBlock(b.params).pins);
    for (const k of Object.keys(pins)) pins[k] = pins[k].filter((q) => q.name !== port);
    return setParams(b, { pins });
  });
  return { ...nd, edges: nd.edges.filter((e) => !touches(e, id, port)) };
}
const touches = (e, id, port) => (e.from.block === id && (!port || e.from.port === port)) || (e.to.block === id && (!port || e.to.port === port));

/** Remove a block and the arrows on it. */
export function removeBlock(doc, id) {
  need(doc, id);
  return { ...doc, blocks: doc.blocks.filter((b) => b.id !== id), edges: doc.edges.filter((e) => !touches(e, id)) };
}

/** Where a pin's tip is (px), and which way it points out of the block. */
export function portPoint(doc, id, port) {
  const b = S(need(doc, id)), mark = GRID_PORT.exec(port);
  if (mark) return markPoint(b, mark[1], Number(mark[2]));
  const q = geometryOf(b.params)?.pins[port];
  if (!q) throw new Error(`no pin "${port}" on ${id}`);
  const [cx, cy] = centreOf(b);
  return { at: [Math.round(cx + q.tip[0] * STEP), Math.round(cy - q.tip[1] * STEP)], dir: OUT[q.side] };
}

/** A grid port's id: its side and which grid mark along it. */
const GRID_PORT = /^@([nesw])([1-9]\d*)$/;
const markCount = (b, side) => (side === "n" || side === "s" ? b.w : b.h) / GRID - 1;   // corners are no port: they point two ways
function markPoint(b, side, k) {
  const d = GRID * Math.min(k, markCount(b, side));
  const at = side === "n" ? [b.x + d, b.y] : side === "s" ? [b.x + d, b.y + b.h] : side === "w" ? [b.x, b.y + d] : [b.x + b.w, b.y + d];
  return { at: at.map(Math.round), dir: OUT[KEY[side]] };
}

/** Every grid port of a block: [{ id, at, dir }]. */
export function gridMarks(doc, id) {
  const b = S(need(doc, id));
  return SIDES.flatMap((side) => Array.from({ length: markCount(b, side) }, (_, i) => ({ id: `@${side}${i + 1}`, ...markPoint(b, side, i + 1) })));
}

/** For a grid port on a shape whose outline is inside its box: the lead [from, to] (px) from the port to the outline, else null. */
export function markLead(doc, id, port) {
  if (!GRID_PORT.test(port)) return null;
  const b = S(need(doc, id)), { at, dir } = portPoint(doc, id, port), [cx, cy] = centreOf(b);
  const tip = [(at[0] - cx) / STEP, (cy - at[1]) / STEP];
  const end = leadEnd(b.params, tip, [-dir[0], dir[1]]), to = [cx + end[0] * STEP, cy - end[1] * STEP];
  return Math.hypot(to[0] - at[0], to[1] - at[1]) > 0.5 ? [at, to] : null;
}

// ---- edges ----

const isPoint = (q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite);
const moved = (e, f) => {
  const end = (x) => (isFree(x) ? { ...x, at: f(x.at) } : x);
  return { ...e, from: end(e.from), to: end(e.to), ...(e.via ? { via: e.via.map(f) } : {}) };
};
const NAME_MAX = 120, FREE_GAP = 10;
/** Is this end of an edge free on the canvas (not on a block)? */
export const isFree = (end) => end?.block == null && Array.isArray(end?.at);
/** The free end of an edge: "from", "to" or null. */
export const freeSide = (e) => (isFree(e.from) ? "from" : isFree(e.to) ? "to" : null);
/** Where an end of an edge is, and which way it leaves its block (null for a free end). */
export function endPoint(doc, end) {
  if (!isFree(end)) return portPoint(doc, end?.block, end?.port);
  if (!isPoint(end.at)) throw new Error("a free end is not a point");
  return { at: [...end.at], dir: null };
}
const cleanEnd = (end) => (isFree(end) ? { at: end.at.map(Math.round), name: text(end.name, NAME_MAX) } : { block: end.block, port: end.port });

/** Where a free end dropped at p goes: the nearest grid point, or null when that is in a block or so near one that it would look joined. */
export function freeSpot(doc, p) {
  const [x, y] = p.map(snap);
  return doc.blocks.map(S).some((b) => x >= b.x - FREE_GAP && x <= b.x + b.w + FREE_GAP && y >= b.y - FREE_GAP && y <= b.y + b.h + FREE_GAP) ? null : [x, y];
}

/** Change the free end of an open arrow: its name, its place, or (`join`: { block, port }) put it on a port. */
export function setFreeEnd(doc, id, { name, at, join } = {}) {
  const e = edge(doc, id), side = e && freeSide(e);
  if (!side) throw new Error(`no open arrow "${id}"`);
  const next = join ? { block: join.block, port: join.port } : cleanEnd({ at: at ?? e[side].at, name: name ?? e[side].name });
  endPoint(doc, next);
  return { ...doc, edges: doc.edges.map((x) => (x.id === id ? { ...x, [side]: next } : x)) };
}

/** Whether every block an edge touches is among `set`: what the edge then travels with. */
const goesWith = (set, e) => [e.from, e.to].every((end) => isFree(end) || set.has(end.block));

/** The corners and the free ends of the edges that go with the blocks `ids`, moved by (dx, dy) with them. */
export function shiftCorners(doc, ids, dx, dy) {
  const set = new Set(ids);
  return { ...doc, edges: doc.edges.map((e) => (goesWith(set, e) ? moved(e, (q) => [q[0] + Math.round(dx), q[1] + Math.round(dy)]) : e)) };
}

/** Move corner `i` of an edge to `at`. */
export const moveCorner = (doc, id, i, at) => ({ ...doc, edges: doc.edges.map((e) => (e.id === id && e.via?.[i] ? { ...e, via: e.via.map((q, j) => (j === i ? at.map(Math.round) : q)) } : e)) });

/** Join two ends with an arrow; `via` holds optional corners in px. */
export function addEdge(doc, from, to, arrows = "end", via = []) {
  if (isFree(from) && isFree(to)) throw new Error("one end of an arrow must be on a block");
  for (const end of [from, to]) endPoint(doc, end);   // both ends must exist
  if (from.block === to.block && from.port === to.port) throw new Error("an edge needs two different ports");
  if (!ARROWS.includes(arrows)) throw new Error(`not an arrow mode: ${arrows}`);
  const [d, id] = next(doc, "e");
  return { doc: { ...d, edges: [...d.edges, { id, from: cleanEnd(from), to: cleanEnd(to), arrows, label: null, props: {}, ...(via.length ? { via: via.map((q) => [...q]) } : {}) }] }, id };
}

/** Change which ends of an arrow have heads (`patch.arrows`). Label, properties and interface have their own setters. */
export function setEdge(doc, id, patch) {
  if (!edge(doc, id)) throw new Error(`no edge "${id}"`);
  if (patch.arrows !== undefined && !ARROWS.includes(patch.arrows)) throw new Error(`not an arrow mode: ${patch.arrows}`);
  return { ...doc, edges: doc.edges.map((e) => (e.id === id ? { ...e, ...(patch.arrows ? { arrows: patch.arrows } : {}) } : e)) };
}

/** Link an arrow to an interface definition by id; null or "" removes the link. Without an interface tool the arrow keeps its props and nothing flags it. */
export function setEdgeInterface(doc, id, interfaceId) {
  if (!edge(doc, id)) throw new Error(`no edge "${id}"`);
  const v = text(interfaceId, 80).trim();
  return { ...doc, edges: doc.edges.map((e) => { if (e.id !== id) return e; const { interfaceId: _, ...rest } = e; return v ? { ...rest, interfaceId: v } : rest; }) };
}

/** Store links from the interface tool: [{ arrowId, interfaceId }]. Unknown arrows are skipped. */
export const applyLinks = (doc, links = []) => links.reduce((d, l) => (edge(d, l.arrowId) ? setEdgeInterface(d, l.arrowId, l.interfaceId) : d), doc);

/** Remove one arrow. */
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

/** The corners of an edge: right angles only, leaving and entering each port along its side's normal (a free end has none). */
export function edgePath(doc, e) {
  const a = endPoint(doc, e.from), b = endPoint(doc, e.to);
  const pts = route({ at: a.at, dir: a.dir }, { at: b.at, dir: b.dir }, e.via ?? []);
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

/** The file text: blocks in symbol form without their derived px size. */
export const serialize = (doc) => JSON.stringify({ ...doc, format: FORMAT, blocks: doc.blocks.map((raw) => { const { id, symbol, x, y, params, name, tag, desc, link } = S(raw); return { id, symbol, x, y, params, name, tag, desc, link }; }) }, null, 2);

/** Read a document from text; throws a sentence saying what is wrong. Old files are migrated (see the top of this file). */
export function parse(source) {
  let o;
  try { o = JSON.parse(source); } catch (e) { throw new Error(`Not a block diagram file: ${e.message}`); }
  if (!o || ![FORMAT, ...OLD_FORMATS].includes(o.format)) throw new Error(`Not a block diagram file: its format is ${JSON.stringify(o?.format)}, not "${FORMAT}"`);
  if (!Array.isArray(o.blocks) || !Array.isArray(o.edges)) throw new Error("Not a block diagram file: blocks and edges are missing");
  const num = (v) => Number.isFinite(v);
  const blocks = o.blocks.map((b) => {
    if (!num(b.x) || !num(b.y)) throw new Error(`Block ${b.id}: its position is not a number`);
    const fields = { name: text(b.name, 120), tag: text(b.tag, 120), desc: text(b.desc, 200), link: text(b.link, 120) };
    if (b.params) {
      try { return { ...make({ ...b, ...fields }, b.params) }; } catch (e) { throw new Error(`Block ${b.id}: ${e.message}`); }
    }
    if (!(b.shape in LEGACY)) throw new Error(`Block ${b.id}: "${b.shape}" is not a shape`);
    if (!num(b.w) || !num(b.h)) throw new Error(`Block ${b.id}: its size is not a number`);
    for (const p of b.ports ?? []) if (!SIDES.includes(p.side)) throw new Error(`Port ${p.id}: "${p.side}" is not a side`);
    try { return migrateBlock({ ...b, ...fields }); } catch (e) { throw new Error(`Block ${b.id}: ${e.message}`); }
  });
  const doc = { format: FORMAT, title: text(o.title, 80), seq: Number.isInteger(o.seq) ? o.seq : o.blocks.length + o.edges.length, blocks, edges: [] };
  for (const e of o.edges) {
    if (isFree(e.from) && isFree(e.to)) throw new Error(`Edge ${e.id}: one end must be on a block`);
    for (const end of [e.from, e.to]) if (isFree(end) && !isPoint(end.at)) throw new Error(`Edge ${e.id}: its free end is not a point`);
    try { endPoint(doc, e.from); endPoint(doc, e.to); } catch { throw new Error(`Edge ${e.id}: it joins a pin that does not exist`); }
    if (e.via != null && !(Array.isArray(e.via) && e.via.every(isPoint))) throw new Error(`Edge ${e.id}: a corner is not a point`);
    const label = e.label?.text ? { text: text(e.label.text, 200), mode: e.label.mode === "tex" ? "tex" : "text", t: clamp(Number(e.label.t) || 0.5, 0, 1) } : null;
    doc.edges.push({ id: String(e.id), from: cleanEnd(e.from), to: cleanEnd(e.to), arrows: ARROWS.includes(e.arrows) ? e.arrows : "end", label, props: cleanProps(e.props), ...(typeof e.interfaceId === "string" && e.interfaceId.trim() ? { interfaceId: text(e.interfaceId, 80).trim() } : {}), ...(e.via?.length ? { via: e.via.map((q) => [...q]) } : {}) });
  }
  return doc;
}

/** Copy blocks: the blocks and the edges that go with them (both ends among them, or one and a free end), as plain data (ids are renumbered on paste). */
export function copyBlocks(doc, ids) {
  const set = new Set(ids), blocks = doc.blocks.filter((b) => set.has(b.id));
  return { blocks: structuredClone(blocks), edges: structuredClone(doc.edges.filter((e) => goesWith(set, e))) };
}

/** Paste a copy shifted by `offset`: fresh ids, edges between the pasted blocks kept. Returns { doc, blocks, edges } (the new ids). */
export function pasteBlocks(doc, clip, offset = [0, 0]) {
  let d = doc;
  const map = new Map(), blocks = [], edges = [], onto = (end) => (isFree(end) ? end : { ...end, block: map.get(end.block) });
  for (const b of clip.blocks) {
    let id; [d, id] = next(d, "b");
    map.set(b.id, id); blocks.push(id);
    d = { ...d, blocks: [...d.blocks, { ...structuredClone(b), id, x: b.x + offset[0], y: b.y + offset[1] }] };
  }
  for (const e of clip.edges) {
    let id; [d, id] = next(d, "e");
    edges.push(id);
    const m = moved(structuredClone(e), (q) => [q[0] + offset[0], q[1] + offset[1]]);
    d = { ...d, edges: [...d.edges, { ...m, id, from: onto(m.from), to: onto(m.to) }] };
  }
  return { doc: d, blocks, edges };
}
