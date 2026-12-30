// Interface Definition: the naming rule and the three views, as pure functions over a block-diagram document. No DOM.
// A view is a projection computed on demand (never stored, never a second document): the model is one block-diagram file.
//
//   Interface edge name:  from_to_type   (block names, then the type; the type may itself contain "_")
//   system        one block (the document title) and the blocks tagged "external"; only edges that cross the boundary
//   architecture  every block and every interface
//   block         one block, the blocks it joins to, and the edges between them
import { block, freeSide, isFree, migrateBlock, portPoint, setEdgeLabel } from "./doc.js";

export const EXTERNAL = "outside";   // a block whose tag is this lies outside the system ("external" is still read)
export const SYSTEM_ID = "system";    // the id of the drawn system block; it is in no document
export const VIEWS = Object.freeze(["system", "architecture", "block"]);
export const NAMES = Object.freeze(["full", "abbreviated"]);

/** One name part: no blanks and no "_" (the separator), so a name can be read back. Blank falls back to `fallback`. */
export const part = (s, fallback = "") => String(s ?? "").trim().replace(/[\s_]+/g, "-") || fallback;

/** `from_to_type` read back: { from, to, type }, or null when it has fewer than three parts. */
export function parseName(text) {
  const bits = String(text ?? "").split("_");
  return bits.length >= 3 && bits[0] && bits[1] && bits.slice(2).join("_") ? { from: bits[0], to: bits[1], type: bits.slice(2).join("_") } : null;
}

/** The type of an interface edge: the third part of its label, or the whole label when it does not follow the rule yet. "" with no label. */
export const typeOf = (e) => (e.label ? parseName(e.label.text)?.type ?? e.label.text : "");

/** The full name an edge has for `type`, from the current block names (a blank block name falls back to its id, a blank free end to "outside"). */
export function fullName(doc, e, type) {
  const name = (end) => { if (isFree(end)) return part(end.name, EXTERNAL); const b = block(doc, end.block); return part(b?.name, end.block); };
  return `${name(e.from)}_${name(e.to)}_${type}`;
}

/** Rewrite every named edge as from_to_type from the current block names (call after a block is renamed). */
export function syncNames(doc) {
  let d = doc;
  for (const e of doc.edges) {
    if (!e.label) continue;
    const text = fullName(d, e, typeOf(e));
    if (text !== e.label.text || e.label.mode !== "text") d = setEdgeLabel(d, e.id, { text, mode: "text" });
  }
  return d;
}

const abbreviate = (doc) => ({ ...doc, edges: doc.edges.map((e) => (e.label ? { ...e, label: { ...e.label, text: typeOf(e) } } : e)) });
const external = (b) => [EXTERNAL, "external"].includes(b.tag.trim().toLowerCase());

function blockView(doc, id) {
  const edges = doc.edges.filter((e) => e.from.block === id || e.to.block === id);
  const ids = new Set([id, ...edges.flatMap((e) => [e.from.block, e.to.block])]);
  return { ...doc, blocks: doc.blocks.filter((b) => ids.has(b.id)), edges };
}

const FREE_OUT = 80;   // how far a free end is from the system block, at least (px)

function systemView(doc) {
  const inner = doc.blocks.filter((b) => !external(b)), outer = doc.blocks.filter(external);
  const inside = new Set(inner.map((b) => b.id));
  const crossing = doc.edges.filter((e) => inside.has(e.from.block) !== inside.has(e.to.block));
  const xs = inner.flatMap((b) => [b.x, b.x + b.w]), ys = inner.flatMap((b) => [b.y, b.y + b.h]);
  const x = inner.length ? Math.min(...xs) : 0, y = inner.length ? Math.min(...ys) : 0;
  const w = inner.length ? Math.max(140, Math.max(...xs) - x) : 140, h = inner.length ? Math.max(80, Math.max(...ys) - y) : 80;
  const cx = x + w / 2, cy = y + h / 2, want = [];
  for (const e of crossing) {
    const out = inside.has(e.from.block) ? e.to : e.from, o = isFree(out) ? { x: out.at[0], y: out.at[1], w: 0, h: 0 } : block(doc, out.block);
    const dx = o.x + o.w / 2 - cx, dy = o.y + o.h / 2 - cy;
    const horizontal = Math.abs(dx) / w > Math.abs(dy) / h;
    const side = horizontal ? (dx > 0 ? "e" : "w") : dy > 0 ? "s" : "n";
    want.push({ id: `q${e.id}`, edge: e.id, side, t: Math.min(0.9, Math.max(0.1, horizontal ? (o.y + o.h / 2 - y) / h : (o.x + o.w / 2 - x) / w)) });
  }
  const ports = [];   // on each side, in the order they want, evenly spaced so none sit on another
  for (const side of ["n", "e", "s", "w"]) {
    const on = want.filter((q) => q.side === side).sort((a, b) => a.t - b.t || a.id.localeCompare(b.id));
    on.forEach((q, i) => ports.push({ id: q.id, side, t: Math.round(((i + 1) / (on.length + 1)) * 100) / 100, edge: q.edge }));
  }
  // The system block is the same symbol as every block (SHELL1.9): whole modules, on the grid, its pins on the sides the edges leave by.
  const sys = migrateBlock({ id: SYSTEM_ID, shape: "box", x, y, w, h, name: doc.title, tag: "", desc: "", link: "", ports: ports.map(({ id, side, t }) => ({ id, side, t })) });
  const edges = crossing.map((e) => {
    const q = ports.find((p) => p.edge === e.id), end = { block: SYSTEM_ID, port: q.id };
    const r = { ...e, from: inside.has(e.from.block) ? end : e.from, to: inside.has(e.to.block) ? end : e.to }, side = freeSide(r);
    if (!side) return r;
    // An open arrow runs straight out of its pin, its free end clear of the system block wherever it was among the blocks inside.
    const { via: _, ...open } = r, { at, dir } = portPoint({ blocks: [sys] }, SYSTEM_ID, q.id), far = r[side].at;
    const out = Math.max(FREE_OUT, (far[0] - at[0]) * dir[0] + (far[1] - at[1]) * dir[1]);
    return { ...open, [side]: { ...r[side], at: [at[0] + dir[0] * out, at[1] + dir[1] * out] } };
  });
  return { ...doc, blocks: [sys, ...outer], edges };
}

/** The document to draw for `state` ({ view, blockId, names }). A block view with no such block shows the whole architecture. */
export function project(doc, { view = "architecture", blockId = null, names = "full" } = {}) {
  const shown = view === "system" ? systemView(doc) : view === "block" && block(doc, blockId) ? blockView(doc, blockId) : doc;
  return names === "abbreviated" ? abbreviate(shown) : shown;
}


