// Interface Definition: the naming rule and the three views, as pure functions over a block-diagram document. No DOM.
// A view is a projection computed on demand (never stored, never a second document): the model is one block-diagram file.
//
//   Interface edge name:  from_to_type   (block names, then the type; the type may itself contain "_")
//   system        one block (the document title) and the blocks tagged "external"; only edges that cross the boundary
//   architecture  every block and every interface
//   block         one block, the blocks it joins to, and the edges between them
import { block, edgePath, freeSide, isFree, migrateBlock, portPoint, setEdgeLabel } from "./doc.js";
import { endName, LABEL_PX } from "./draw.js";

export const EXTERNAL = "outside";   // a block whose tag is this lies outside the system ("external" is still read)
export const SYSTEM_ID = "system";    // the id of the drawn system block; it is in no document
/** The three views `project` can draw. */
export const VIEWS = Object.freeze(["system", "architecture", "block"]);
/** How `project` writes arrow labels. */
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
const LANE = 20;       // between two corners of neighbouring open arrows (px)

/** The room an open arrow's name takes along a side: its width (capitals included) on the top and bottom, two grid steps on the left and right. */
const roomFor = (name, side) => (side === "n" || side === "s" ? Math.max(LANE, 0.7 * LABEL_PX * name.trim().length + 20) : 2 * LANE);

/**
 * Where the open arrows of one side end, along that side: { [edge id]: { at, lane } }. Pins are a module apart, names are wider, so the arrows
 * fan out: each turns once in its own lane, the outermost nearest the block, and none meet. `list` is [{ id, pin, room, open }] in pin order.
 * Arrows to outside blocks keep the middle.
 */
function fan(list) {
  const out = {}, first = list.findIndex((q) => !q.open), pack = (group, from) => { let at = from; for (const q of group) { out[q.id] = { at: Math.round(at + q.room / 2), lane: 0 }; at += q.room; } };
  const total = (group) => group.reduce((s, q) => s + q.room, 0);
  if (first < 0) pack(list, list.length ? (list[0].pin + list[list.length - 1].pin - total(list)) / 2 : 0);
  else {
    const last = list.findLastIndex((q) => !q.open), left = list.slice(0, first);
    pack(left, list[first].pin - LANE / 2 - total(left)); pack(list.slice(last + 1), list[last].pin + LANE / 2);
  }
  const turned = list.filter((q) => q.open && out[q.id].at !== q.pin);
  turned.filter((q) => out[q.id].at < q.pin).forEach((q, i) => { out[q.id].lane = i + 1; });
  turned.filter((q) => out[q.id].at > q.pin).reverse().forEach((q, i) => { out[q.id].lane = i + 1; });
  return out;
}

const through = ([p, q], b) => Math.max(Math.min(p[0], q[0]), b.min[0]) <= Math.min(Math.max(p[0], q[0]), b.max[0]) && Math.max(Math.min(p[1], q[1]), b.min[1]) <= Math.min(Math.max(p[1], q[1]), b.max[1]);

/**
 * An arrow to an outside block that would run through an open arrow's name on the same side: it leaves the system block between the open
 * arrows and turns only beyond their names, each in its own lane. An outside block nearer than that is moved out.
 */
function clearNames(view) {
  const port = new Map(view.blocks[0].ports.map((p) => [p.id, p.side])), shift = {}, via = {};
  const sysEnd = (e) => (e.from.block === SYSTEM_ID ? e.from : e.to), farEnd = (e) => (e.from.block === SYSTEM_ID ? e.to : e.from);
  for (const side of ["n", "e", "s", "w"]) {
    const on = view.edges.filter((e) => port.get(sysEnd(e).port) === side), shut = on.filter((e) => !freeSide(e));
    const names = on.filter(freeSide).map((e) => endName(edgePath(view, e), e)).filter(Boolean);
    const hit = (e) => { const path = edgePath(view, e); return path.slice(1).some((q, i) => names.some((n) => through([path[i], q], n))); };
    if (!shut.some(hit)) continue;
    const runs = shut.map((e) => ({ e, a: portPoint(view, SYSTEM_ID, sysEnd(e).port), b: portPoint(view, farEnd(e).block, farEnd(e).port) }));
    const { dir } = runs[0].a, k = dir[0] ? 1 : 0, depth = (from, to) => (to[0] - from[0]) * dir[0] + (to[1] - from[1]) * dir[1];
    const clear = Math.max(...names.flatMap((n) => [n.min, n.max].map((pt) => depth(runs[0].a.at, pt)))) + LANE;
    const before = runs.filter((r) => r.b.at[k] < r.a.at[k]).sort((p, q) => p.a.at[k] - q.a.at[k]);
    const after = runs.filter((r) => r.b.at[k] > r.a.at[k]).sort((p, q) => q.a.at[k] - p.a.at[k]);
    for (const group of [before, after, runs.filter((r) => r.b.at[k] === r.a.at[k])]) group.forEach(({ e, a, b }, i) => {
      const t = clear + i * LANE, id = farEnd(e).block, spot = (along) => (dir[0] ? [a.at[0] + dir[0] * t, along] : [along, a.at[1] + dir[1] * t]);
      const need = Math.ceil((t + LANE - depth(a.at, b.at)) / LANE) * LANE;
      if (need > 0) shift[id] = { dir, by: Math.max(need, shift[id]?.by ?? 0) };
      const turn = b.at[k] === a.at[k] ? [] : [spot(a.at[k]), spot(b.at[k])];
      via[e.id] = e.from.block === SYSTEM_ID ? turn : turn.reverse();
    });
  }
  const blocks = view.blocks.map((b) => (shift[b.id] ? { ...b, x: b.x + shift[b.id].dir[0] * shift[b.id].by, y: b.y + shift[b.id].dir[1] * shift[b.id].by } : b));
  const edges = view.edges.map((e) => { if (!via[e.id]) return e; const { via: _, ...rest } = e; return via[e.id].length ? { ...rest, via: via[e.id] } : rest; });
  return { ...view, blocks, edges };
}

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
    want.push({ id: `q${e.id}`, edge: e.id, side, open: isFree(out), name: out.name ?? "", t: Math.min(0.9, Math.max(0.1, horizontal ? (o.y + o.h / 2 - y) / h : (o.x + o.w / 2 - x) / w)) });
  }
  const ports = [];   // on each side, in the order they want, evenly spaced so none sit on another
  for (const side of ["n", "e", "s", "w"]) {
    const on = want.filter((q) => q.side === side).sort((a, b) => a.t - b.t || a.id.localeCompare(b.id));
    const shut = on.filter((q) => !q.open), half = (q) => on.slice(0, on.indexOf(q)).filter((o) => !o.open).length * 2 < shut.length;
    if (shut.length) on.splice(0, on.length, ...on.filter((q) => q.open && half(q)), ...shut, ...on.filter((q) => q.open && !half(q)));   // open arrows go around the others
    on.forEach((q, i) => ports.push({ id: q.id, side, t: Math.round(((i + 1) / (on.length + 1)) * 100) / 100, edge: q.edge, open: q.open, name: q.name }));
  }
  // The system block is the same symbol as every block (SHELL1.9): whole modules, on the grid, its pins on the sides the edges leave by.
  const sys = migrateBlock({ id: SYSTEM_ID, shape: "box", x, y, w, h, name: doc.title, tag: "", desc: "", link: "", ports: ports.map(({ id, side, t }) => ({ id, side, t })) });
  const pin = (q) => portPoint({ blocks: [sys] }, SYSTEM_ID, q.id), ends = Object.assign({}, ...["n", "e", "s", "w"].map((side) =>
    fan(ports.filter((q) => q.side === side).map((q) => ({ id: q.edge, pin: pin(q).at[side === "n" || side === "s" ? 0 : 1], room: roomFor(q.name, side), open: q.open })))));
  const edges = crossing.map((e) => {
    const q = ports.find((p) => p.edge === e.id), end = { block: SYSTEM_ID, port: q.id };
    const r = { ...e, from: inside.has(e.from.block) ? end : e.from, to: inside.has(e.to.block) ? end : e.to }, side = freeSide(r);
    if (!side) return r;
    // An open arrow runs out of its pin, with one turn where its name needs room, its free end clear of the system block wherever it was among the blocks inside.
    const { via: _, ...open } = r, { at, dir } = pin(q), far = r[side].at, spread = ends[e.id];
    const out = Math.max(FREE_OUT, (spread.lane + 2) * LANE, (far[0] - at[0]) * dir[0] + (far[1] - at[1]) * dir[1]);
    const spot = (d, along) => (dir[0] ? [at[0] + dir[0] * d, along] : [along, at[1] + dir[1] * d]);
    const turn = [spot(spread.lane * LANE, at[dir[0] ? 1 : 0]), spot(spread.lane * LANE, spread.at)];
    return { ...open, ...(spread.lane && { via: side === "to" ? turn : turn.reverse() }), [side]: { ...r[side], at: spot(out, spread.at) } };
  });
  return clearNames({ ...doc, blocks: [sys, ...outer], edges });
}

/** The document to draw for `state` ({ view, blockId, names }). A block view with no such block shows the whole architecture. */
export function project(doc, { view = "architecture", blockId = null, names = "full" } = {}) {
  const shown = view === "system" ? systemView(doc) : view === "block" && block(doc, blockId) ? blockView(doc, blockId) : doc;
  return names === "abbreviated" ? abbreviate(shown) : shown;
}


