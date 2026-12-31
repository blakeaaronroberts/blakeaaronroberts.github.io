// The Block Diagram as a configuration of the shared editor core (EC1.8): what a block and an edge are, how a click finds
// them, what the modes and buttons do, the sidebar, and the exports. The page, pointer handling, history, autosave, typesetting
// queue and Copy/Export are tools/shared/src/editor. No DOM here except the file picker the Open button makes.
import * as D from "./doc.js";
import { diagramBody, diagramSvg, endName, exportFormats, labelBox, outputName, plainPack, typesetNeeded } from "./draw.js";
import { choice, esc, field } from "../../shared/src/editor/pane.js";
import { route } from "../../shared/src/editor/router.js";
import { within } from "../../shared/src/editor/hit.js";
import { geometryOf, outlinePath } from "../../shared/src/editor/symbols/block.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { openProject } from "../../shared/src/project.js";
import { interfaceName, readDiagram } from "../../shared/src/design/index.js";
import { MAX_WIDTH, newInterfaceSet, OUTSIDE, SYSTEM } from "../../shared/src/design/schema.js";
import { addSignal, removeSignal, setInterface, setSignal } from "../../shared/src/design/interface.js";
import { rebaseSet } from "../../shared/src/design/merge.js";
import { openTool } from "../../shared/src/design/nav.js";
import { arrowLinkFlags, followNames, stubInterfaces } from "../../shared/src/design/link.js";
import { starter } from "./starter.js";
import { fill, PLACE_NAMES, SHAPE_NAMES, SIZE_NAMES, STRINGS } from "./strings.js";

export { STRINGS, PLACE_NAMES, SIZE_NAMES, SHAPE_NAMES };

/** The Symbols pane (SHELL1.8): categories of tiles; each shape is a family with a size pop-over. The pack's own block element is the symbol. */
const family = [{ name: "size", label: STRINGS.size, values: Object.keys(D.SIZES).map((k) => [k, SIZE_NAMES[k]]), default: "medium" }];
/** A tile's drawing: the shape's own outline, at its default proportions. */
function art(s) {
  const [w, h] = D.sizeFor(s), pad = 0.3;
  const d = outlinePath(geometryOf({ shape: D.asSymbol(D.addBlock(D.newDoc(), s).doc.blocks[0]).params.shape, w, h }));
  return `<svg class="bd-art" width="48" height="32" viewBox="${-w / 2 - pad} ${-h / 2 - pad} ${w + 2 * pad} ${h + 2 * pad}" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
}
const tile = (s) => ({ art: art(s), mode: `place:${s}`, label: PLACE_NAMES[s], title: fill(STRINGS.place, { name: PLACE_NAMES[s] }), family });
/** The placeable shapes, as the Symbols pane lists them. */
export const CATALOG = Object.freeze([
  { id: "boxes", title: STRINGS.boxes, items: ["square", "box"].map(tile) },
  { id: "shapes", title: STRINGS.shapes, items: ["circle", "triangle", "diamond", "chevron"].map(tile) },
]);
/** How near a click must be to a block and an arrow, in px, and the names of the resize handles. */
export const BLOCK_MARGIN = 4, EDGE_PICK = 5, HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const none = () => ({ block: [], edge: [] });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Distance from p to the polyline `path`. */
function distToPath(path, p) {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], dx = path[i][0] - a[0], dy = path[i][1] - a[1], l2 = dx * dx + dy * dy;
    const f = l2 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    best = Math.min(best, dist([a[0] + dx * f, a[1] + dy * f], p));
  }
  return best;
}
const pathOf = (doc, e) => { try { return D.edgePath(doc, e); } catch { return null; } };

/** The port nearest p within `pick` px, a saved pin before a grid mark in the same place: { p, block, port } or null. */
function portNear(doc, p, pick = D.PORT_PICK) {
  let best = null;
  const take = (at, block, port) => { const d = dist(at, p); if (d <= pick && (!best || d < best.d)) best = { p: at, block, port, d }; };
  for (const b of doc.blocks) for (const pin of D.pinsOf(b)) take(D.portPoint(doc, b.id, pin.id).at, b.id, pin.id);
  for (const b of doc.blocks) for (const mark of D.gridMarks(doc, b.id)) take(mark.at, b.id, mark.id);
  return best && { p: best.p, block: best.block, port: best.port };
}

/** In the Select tool a press on a port that does not drag selects instead (`soft`), and the selected block's handles win. */
const SELECT_PICK = 4, HANDLE_REACH = 6;
function selectPort(doc, p, selection) {
  const one = selection && only(selection).block;
  if (one && block.handles(doc, one).some((h) => dist(h.p, p) <= HANDLE_REACH)) return null;
  const port = portNear(doc, p, SELECT_PICK);
  return port && { ...port, soft: true };
}

const block = {
  list: (d) => d.blocks.map((b) => b.id),
  hits: (d, p) => d.blocks
    .filter((b) => within(p, { min: [b.x - BLOCK_MARGIN, b.y - BLOCK_MARGIN], max: [b.x + b.w + BLOCK_MARGIN, b.y + b.h + BLOCK_MARGIN] }))
    .map((b) => ({ id: b.id, d: dist(p, [b.x + b.w / 2, b.y + b.h / 2]), part: "body" })),
  inBox: (d, { min, max }) => d.blocks.filter((b) => b.x >= min[0] && b.y >= min[1] && b.x + b.w <= max[0] && b.y + b.h <= max[1]).map((b) => b.id),
  // A drag that began on an edge's label moves the label, not the blocks selected with it.
  move: (d, ids, [dx, dy], info) => (info?.top && info.top.kind !== "block" ? d : ids.reduce((acc, id) => D.moveBlock(acc, id, dx, dy), D.shiftCorners(d, ids, dx, dy))),
  remove: (d, ids) => ids.reduce((acc, id) => D.removeBlock(acc, id), d),
  handles(d, id) {
    const b = D.asSymbol(D.block(d, id)), at = { nw: [b.x, b.y], n: [b.x + b.w / 2, b.y], ne: [b.x + b.w, b.y], e: [b.x + b.w, b.y + b.h / 2], se: [b.x + b.w, b.y + b.h], s: [b.x + b.w / 2, b.y + b.h], sw: [b.x, b.y + b.h], w: [b.x, b.y + b.h / 2] };
    return HANDLES.map((name) => ({ name, p: at[name] }));
  },
  // ER9: Shift+drag keeps the block's proportions; Ctrl+Shift+drag (or the Scale all toggle) resizes the whole diagram together.
  resize(base, id, handle, [dx, dy], { shift, ctrl, flags } = {}) {
    const all = flags?.scaleAll || (shift && ctrl);
    if (!all && !shift) return D.resizeBlock(base, id, handle, dx, dy);
    const a = D.block(base, id), sa = D.asSymbol(a), one = D.asSymbol(D.block(D.resizeBlock(base, id, handle, dx, dy), id));
    const fw = one.w / sa.w, fh = one.h / sa.h;
    const f = handle.length === 1 ? ("ns".includes(handle) ? fh : fw) : (Math.abs(fw - 1) >= Math.abs(fh - 1) ? fw : fh);
    if (all) return D.scaleAll(base, f, [handle.includes("w") ? a.x + a.w : a.x, handle.includes("n") ? a.y + a.h : a.y]);
    const corner = { e: "se", w: "sw", s: "se", n: "ne" }[handle] ?? handle;
    return D.resizeBlock(base, id, corner, (corner.includes("e") ? 1 : -1) * (f - 1) * a.w, (corner.includes("s") ? 1 : -1) * (f - 1) * a.h);
  },
};

const edge = {
  list: (d) => d.edges.map((e) => e.id),
  hits(d, p, ctx) {
    const out = [];
    for (const e of d.edges) {
      const path = pathOf(d, e);
      if (!path) continue;
      const nm = endName(path, e, ctx?.cache);
      if (nm && within(p, nm)) out.push({ id: e.id, d: 0, part: "name" });
      else if (e.label && within(p, labelBox(path, e, ctx?.cache))) out.push({ id: e.id, d: 0, part: "label" });
      else { const dd = distToPath(path, p); if (dd <= EDGE_PICK) out.push({ id: e.id, d: dd, part: "line" }); }
    }
    return out;
  },
  inBox: (d, box) => d.edges.filter((e) => { const path = pathOf(d, e); return path && path.every((q) => within(q, box)); }).map((e) => e.id),
  // Dragging an edge moves only its label, along the edge.
  move(d, ids, delta, info) {
    const top = info?.top;
    if (top?.kind !== "edge" || top.part !== "label" || !ids.includes(top.id)) return d;
    const e = D.edge(d, top.id), path = e && pathOf(d, e);
    return e?.label && path ? D.setEdgeLabel(d, e.id, { t: D.nearestT(path, info.p) }) : d;
  },
  remove: (d, ids) => ids.reduce((acc, id) => D.removeEdge(acc, id), d),
  // BUG9: one square on each corner of the selected edge; dragging it moves that corner.
  // An open arrow has one on its free end too: it goes to empty canvas, or onto a port, which joins the arrow there.
  handles(d, id) {
    const e = D.edge(d, id), side = e && D.freeSide(e);
    return [...(e?.via ?? []).map((p, i) => ({ name: `corner${i}`, p })), ...(side ? [{ name: "free", p: e[side].at }] : [])];
  },
  resize(base, id, handle, [dx, dy]) {
    if (handle === "free") {
      const e = D.edge(base, id), side = D.freeSide(e), at = [e[side].at[0] + dx, e[side].at[1] + dy], port = portNear(base, at), other = e[side === "from" ? "to" : "from"];
      if (port) return port.block === other.block && port.port === other.port ? base : D.setFreeEnd(base, id, { join: port });
      const spot = D.freeSpot(base, at);
      return spot ? D.setFreeEnd(base, id, { at: spot }) : base;
    }
    const i = Number(handle.slice(6)), q = D.edge(base, id).via[i];
    return D.moveCorner(base, id, i, [q[0] + dx, q[1] + dy]);
  },
};

const placeMode = (s) => ({
  id: `place:${s}`, label: PLACE_NAMES[s], title: fill(STRINGS.place, { name: PLACE_NAMES[s] }), pane: true,
  down({ doc, commit, setMode, select, args }, p) {
    const r = D.addBlock(doc, s, [p[0] - 40, p[1] - 30], args?.size ?? "medium");
    setMode(null);
    commit(r.doc, fill(STRINGS.placed, { name: PLACE_NAMES[s] }));
    select({ block: [r.id], edge: [] });
    return true;
  },
});

const modes = [
  { id: "select", label: STRINGS.select, group: "Tool" },
  {
    id: "connect", label: STRINGS.connect, group: "Tool", key: "w",
    down({ doc, say }, p) {
      if (portNear(doc, p) || D.freeSpot(doc, p)) return false;   // the core starts the edge from this port, or from empty canvas
      say(STRINGS.connectStart);
      return true;
    },
  },
  ...D.PLACEABLE.map(placeMode),
];

// ---- the sidebar ----

const ARROW_OPTIONS = [["end", STRINGS.arrowEnd], ["start", STRINGS.arrowStart], ["both", STRINGS.arrowBoth], ["none", STRINGS.arrowNone]];
const only = (selection) => {
  return {
    block: selection.block.length === 1 && !selection.edge.length ? selection.block[0] : null,
    edge: !selection.block.length && selection.edge.length === 1 ? selection.edge[0] : null,
  };
};

/** The arrow's interface row: a dropdown of the set's interfaces plus the stub button, or the plain id field with no set at hand. */
function interfaceRow(e, doc, set) {
  if (!set) return { html: field(STRINGS.interfaceId, "interfaceId"), values: { interfaceId: e.interfaceId ?? "" } };
  const bd = readDiagram(doc), linked = set.interfaces.some((i) => i.id === e.interfaceId);
  const opts = [["", STRINGS.interfaceNone], ...set.interfaces.map((i) => [i.id, `${i.id} ${interfaceName(i, bd)}${i.name ? `: ${i.name}` : ""}`]), ...(e.interfaceId && !linked ? [[e.interfaceId, fill(STRINGS.interfaceMissing, { id: e.interfaceId })]] : []), ["__new", STRINGS.interfaceNew]];
  return {
    html: `${choice(STRINGS.interfaceId, "interfaceLink", opts)}<button type="button" class="btn btn-sm fe-btn" data-action="open-interface" data-edge="${esc(e.id)}">${esc(linked ? STRINGS.interfaceOpen : STRINGS.interfaceStub)}</button>`,
    values: { interfaceLink: e.interfaceId ?? "" }, key: `${linked ? "L" : "U"}:${opts.map((o) => o[0]).join(",")}`,
  };
}

/** The linked interface's own fields: name, description and signals. Empty when the arrow has none in the set. */
function interfaceFields(e, doc, set) {
  const i = set?.interfaces.find((x) => x.id === e.interfaceId);
  if (!i) return { html: "", values: {}, key: "" };
  const bd = readDiagram(doc), at = `if:${i.id}`, signals = i.signals ?? [], shared = doc.edges.filter((x) => x.interfaceId === i.id).length;
  const end = (v, label) => (v === OUTSIDE && label) || bd?.blocks.find((b) => b.id === v)?.name || v || STRINGS.ifUnset;
  const from = end(i.from, i.fromLabel), to = end(i.to, i.toLabel);
  const ways = [["forward", fill(STRINGS.ifForward, { from, to })], ["reverse", fill(STRINGS.ifForward, { from: to, to: from })], ["both", STRINGS.ifBoth]];
  const row = ({ id }) => `<div class="bd-signal" role="group" aria-label="${esc(`${STRINGS.ifSignalName} ${id}`)}">${field(STRINGS.ifSignalName, `${at}:${id}:name`, "", fill(STRINGS.ifSignalNameOf, { id }))}${choice(STRINGS.ifDirection, `${at}:${id}:direction`, ways, "", fill(STRINGS.ifDirectionOf, { id }))}${field(STRINGS.ifWidth, `${at}:${id}:width`, 'inputmode="numeric"', fill(STRINGS.ifWidthOf, { id }))}<button type="button" class="btn btn-sm fe-btn" data-action="remove-signal" data-interface="${esc(i.id)}" data-signal="${esc(id)}" aria-label="${esc(fill(STRINGS.ifRemoveSignalOf, { id }))}">${esc(STRINGS.ifRemoveSignal)}</button></div>`;
  return {
    key: JSON.stringify([i.id, from, to, shared, signals.map((s) => s.id)]),
    html: `<h2 class="bd-side-title label-mono">${esc(fill(STRINGS.ifHead, { id: i.id }))}</h2>${shared > 1 ? `<p class="fe-hint">${esc(fill(STRINGS.ifShared, { n: shared }))}</p>` : ""}${field(STRINGS.ifName, `${at}:name`)}${field(STRINGS.ifDescription, `${at}:description`)}<h3 class="bd-side-title label-mono">${esc(STRINGS.ifSignals)}</h3>${signals.length ? signals.map(row).join("") : `<p class="fe-hint">${esc(STRINGS.ifNoSignals)}</p>`}<button type="button" class="btn btn-sm fe-btn" data-action="add-signal" data-interface="${esc(i.id)}">${esc(STRINGS.ifAddSignal)}</button>`,
    values: { [`${at}:name`]: i.name ?? "", [`${at}:description`]: i.description ?? "", ...Object.fromEntries(signals.flatMap((s) => [[`${at}:${s.id}:name`, s.name], [`${at}:${s.id}:direction`, s.direction], [`${at}:${s.id}:width`, String(s.width)]])) },
  };
}

/** `set`: the interface set to offer; `saved`: false when it is only a start (nothing kept yet), so unlinked arrows are not flagged. */
function pane(doc, selection, set, saved = true) {
  const one = only(selection), b = one.block && D.block(doc, one.block) && D.asSymbol(D.block(doc, one.block)), e = one.edge && D.edge(doc, one.edge);
  if (b) {
    const pins = D.pinsOf(b), ports = pins.map((p) => `<div class="bd-port-row"><span>${esc(fill(STRINGS.portRow, { id: p.id, side: p.side.toUpperCase() }))}</span><button type="button" class="btn btn-sm fe-btn" data-action="remove-port" data-block="${esc(b.id)}" data-port="${esc(p.id)}">${esc(STRINGS.removePort)}</button></div>`).join("");
    return {
      key: `block:${b.id}:${pins.map((p) => p.id + p.side).join(",")}`,
      html: `<h2 class="bd-side-title label-mono">${SHAPE_NAMES[b.params.shape]} ${esc(b.id)}</h2>${field(STRINGS.fieldName, "name")}${field(STRINGS.fieldTag, "tag")}${field(STRINGS.fieldDesc, "desc")}${field(STRINGS.fieldLink, "link")}${ports}`,
      values: { name: b.name, tag: b.tag, desc: b.desc, link: b.link },
    };
  }
  if (e) {
    const side = D.freeSide(e), arrow = side && readDiagram(doc).arrows.find((a) => a.id === e.id), inward = !!arrow && [arrow.from, arrow.to].includes(SYSTEM);   // at an outside block the free end is the system
    const open = side ? field(inward ? STRINGS.freeNameIn : STRINGS.freeName, "freeName") : "";
    const l = e.label ?? { text: "", mode: "text", t: 0.5 }, row = interfaceRow(e, doc, set), own = interfaceFields(e, doc, set);
    const flag = arrowLinkFlags(doc, saved ? set : null).find((f) => f.arrowId === e.id), warn = flag ? `<p class="bd-warn fe-hint" role="status">${esc(flag.code === "unlinked-arrow" ? STRINGS.interfaceUnlinked : fill(STRINGS.interfaceMissing, { id: e.interfaceId }))}</p>` : "";
    return {
      key: `edge:${e.id}:${side ?? ""}:${row.key ?? ""}:${flag?.code ?? ""}:${own.key}`,
      html: `<h2 class="bd-side-title label-mono">${esc(fill(STRINGS.edgeTitle, { id: e.id }))}</h2>${open}${choice(STRINGS.arrows, "arrows", ARROW_OPTIONS)}${row.html}${warn}${field(STRINGS.edgeLabel, "label")}${choice(STRINGS.labelIs, "mode", [["text", STRINGS.labelText], ["tex", STRINGS.labelTex]])}${field(STRINGS.labelPosition, "t", 'type="range" min="0" max="100" step="1"')}${own.html}`,
      values: { ...(side ? { freeName: e[side].name } : {}), arrows: e.arrows, ...row.values, ...own.values, label: l.text, mode: l.mode, t: String(Math.round(l.t * 100)) },
    };
  }
  return { key: "none", html: `<p class="fe-hint">${esc(STRINGS.none)}</p>`, values: {} };
}

/**
 * Edits of the interface set from this pane (BDHOT1 step 4). The set is not in the diagram, so each edit remembers the set before and
 * after it for that pair of documents: `step` (Undo, Redo) makes the same change to the set as it is then, and leaves later work
 * from Interface Definition alone (rebaseSet). Null when this diagram stands alone.
 */
function setEdits(store) {
  if (!store) return null;
  const marks = new WeakMap(), marked = (a, b) => marks.get(a)?.after === b;
  const read = () => store.read() ?? (store.fresh?.() ? newInterfaceSet() : null);   // an unreadable save gives null: never written over
  return {
    read, saved: () => store.read(),
    /** Write the set, and give the diagram that goes with it; null when the browser refused. */
    write(doc, next, was, now) {
      if (!store.write(now)) return null;
      const after = next === doc ? { ...doc } : next;
      marks.set(doc, { after, was, now });
      return after;
    },
    /** The core's "nothing changed" test: an edit of the set alone is still an edit. */
    same: (a, b) => a === b || (!marked(a, b) && !marked(b, a) && JSON.stringify(a) === JSON.stringify(b)),
    step(from, to) {
      const back = marked(to, from), m = back ? marks.get(to) : marked(from, to) ? marks.get(from) : null, cur = m && read();
      if (!cur) return null;
      const { set } = back ? rebaseSet(m.now, m.was, cur) : rebaseSet(m.was, m.now, cur);
      return store.write(set) ? null : { message: STRINGS.ifUndoNotKept, error: true };
    },
  };
}
const refused = (doc, selection, message) => ({ doc, selection, message, error: true });

/** A rename in the diagram (`doc` to `next`), with the linked interfaces that took the old name: one Undo step for both. */
function renamed(doc, next, selection, edits) {
  const set = edits?.saved(), now = set && followNames(doc, next, set);
  if (!set || now === set) return next;
  return edits.write(doc, next, set, now) ?? refused(doc, selection, STRINGS.ifNotKept);
}

/** An interface for one arrow, written to the set, with the arrow linked: { doc, id, made }, { failed } when it was not kept, or null with no set. */
function stubFor(doc, e, edits, { reuse = true } = {}) {
  const set = edits?.read();
  if (!set) return null;
  // Nothing saved yet: arrows with old props come along, as Interface Definition would have moved them over on its first run.
  const old = edits.saved() ? [] : doc.edges.filter((x) => !x.interfaceId && Object.keys(x.props ?? {}).length).map((x) => x.id);
  const cleared = D.setEdgeInterface(doc, e.id, null), r = stubInterfaces(cleared, set, [e.id, ...old], { reuse });
  const id = r.links.find((l) => l.arrowId === e.id)?.interfaceId;
  if (!id) return null;
  const next = edits.write(doc, D.applyLinks(cleared, r.links), set, r.set);
  return next ? { doc: next, id, made: !set.interfaces.some((i) => i.id === id) } : { failed: true };
}

const REFUSED = { width: fill(STRINGS.ifBadWidth, { max: MAX_WIDTH }), direction: STRINGS.ifBadDirection, "name-used": STRINGS.ifNameUsed, missing: STRINGS.ifNoSignal };
/** One change `fn(set)` to interface `id`: { doc, message } or { message, error }. */
function editInterface(doc, id, edits, fn, message = fill(STRINGS.ifSaved, { id })) {
  const set = edits?.read();
  if (!set?.interfaces.some((i) => i.id === id)) return { message: fill(STRINGS.ifGone, { id }), error: true };
  let now;
  try { now = fn(set); } catch (err) { return { message: REFUSED[err.code] ?? err.message, error: true }; }
  if (JSON.stringify(now) === JSON.stringify(set)) return { doc, message: "" };
  const next = edits.write(doc, doc, set, now);
  return next ? { doc: next, message } : { message: STRINGS.ifNotKept, error: true };
}
/** The pane's interface fields name their interface ("if:I1:name", "if:I1:S2:width"), so a late change never lands on a new selection. */
const IF_FIELD = /^if:(I\d+):(?:(S\d+):)?(name|description|direction|width)$/;

function onField(doc, name, value, selection, edits) {
  const f = IF_FIELD.exec(name);
  if (f) {
    const [, id, sid, key] = f, r = editInterface(doc, id, edits, (set) => (sid ? setSignal(set, id, sid, { [key]: value }) : setInterface(set, id, { [key]: value.trim() })));
    return r.error ? refused(doc, selection, r.message) : r.doc;
  }
  const one = only(selection);
  if (one.block) {
    if (!D.BLOCK_FIELDS.includes(name)) return doc;
    const next = D.setBlockField(doc, one.block, name, value);
    return name === "name" ? renamed(doc, next, selection, edits) : next;
  }
  const e = one.edge && D.edge(doc, one.edge);
  if (!e) return doc;
  if (name === "freeName") return D.freeSide(e) ? renamed(doc, D.setFreeEnd(doc, e.id, { name: value }), selection, edits) : doc;
  if (name === "arrows") return D.setEdge(doc, e.id, { arrows: value });
  if (name === "interfaceId") return D.setEdgeInterface(doc, e.id, value);
  if (name === "interfaceLink") {
    if (value !== "__new") return D.setEdgeInterface(doc, e.id, value);
    const r = stubFor(doc, e, edits, { reuse: false });
    return r?.doc ?? refused(doc, selection, r?.failed ? STRINGS.ifNotKept : STRINGS.interfaceBothOutside);
  }
  if (name === "label") return D.setEdgeLabel(doc, e.id, { text: value });
  if (!e.label) return doc;   // the mode and the position belong to a label that is there
  if (name === "mode") return D.setEdgeLabel(doc, e.id, { mode: value });
  if (name === "t") return D.setEdgeLabel(doc, e.id, { t: Number(value) / 100 });
  return doc;
}

// ---- files ----

async function openFile(c, file) {
  try {
    let text;
    if (/\.zip$/i.test(file.name)) {
      const r = await openProject(new Uint8Array(await file.arrayBuffer()));
      if (!r.ok) throw new Error(r.problems.map((p) => p.message).join(" "));
      const bytes = r.files.get("diagram.json");
      if (!bytes) throw new Error(STRINGS.noDiagram);
      text = new TextDecoder().decode(bytes);
    } else text = await file.text();
    c.load("block-diagram", text);
    c.say(fill(STRINGS.opened, { name: file.name }));
  } catch (err) { c.say(fill(STRINGS.openFailed, { name: file.name, message: err.message }), true); }
}

function pickFile(c) {
  const d = c.root.ownerDocument;
  let input = c.root.querySelector?.("input.bd-file");
  if (!input) {
    input = Object.assign(d.createElement("input"), { type: "file", accept: ".zip,.json,application/zip,application/json", hidden: true, className: "bd-file" });
    input.addEventListener("change", async () => { const f = input.files[0]; input.value = ""; if (f) await openFile(c, f); });
    c.root.append(input);
  }
  input.click();
}

const buttons = [
  { id: "undo", label: STRINGS.undo, group: "Edit", run: (c) => c.undo(), enabled: (c) => c.canUndo },
  { id: "redo", label: STRINGS.redo, group: "Edit", run: (c) => c.redo(), enabled: (c) => c.canRedo },
  { id: "remove", label: STRINGS.remove, group: "Edit", run: (c) => c.remove(), enabled: (c) => c.selection.block.length + c.selection.edge.length > 0 },
  { id: "scaleAll", label: STRINGS.scaleAll, title: STRINGS.scaleAllTitle, pane: true, toggle: true },
  { id: "open", label: STRINGS.open, group: "File", run: pickFile },
  {
    id: "saveProject", label: STRINGS.saveProject, group: "File",
    run: (c) => c.guard(async () => {
      const { bytes } = await c.exports.project();
      c.download(bytes, `${c.fileName()}.zip`, "application/zip");
      c.say(fill(STRINGS.downloaded, { name: `${c.fileName()}.zip` }));
    })(),
  },
  {
    id: "saveJson", label: STRINGS.saveJson, group: "File",
    run: (c) => { const name = `${c.fileName()}_block_diagram.json`; c.download(c.save(), name, "application/json"); c.say(fill(STRINGS.downloaded, { name })); },
  },
];

// ---- the configuration ----

/** The extent to show: the diagram with room round it, never smaller than a working area; an empty diagram is the 1200 by 800 area it always had. */
function fit(d) {
  if (!d.blocks.length) return { min: [0, 0], max: [1200, 800] };
  const via = d.edges.flatMap((e) => { const side = D.freeSide(e), nm = side && endName(D.edgePath(d, e), e); return [...(e.via ?? []), ...(side ? [e[side].at] : []), ...(nm ? [nm.min, nm.max] : [])]; }), xs = [...d.blocks.flatMap((b) => [b.x, b.x + b.w]), ...via.map((q) => q[0])], ys = [...d.blocks.flatMap((b) => [b.y, b.y + b.h]), ...via.map((q) => q[1])];
  let [x0, y0, x1, y1] = [Math.min(...xs) - 40, Math.min(...ys) - 40, Math.max(...xs) + 40, Math.max(...ys) + 40];
  if (x1 - x0 < 600) { const c = (x0 + x1) / 2; x0 = c - 300; x1 = c + 300; }
  if (y1 - y0 < 400) { const c = (y0 + y1) / 2; y0 = c - 200; y1 = c + 200; }
  return { min: [x0, y0], max: [x1, y1] };
}

/** The configuration for the editor core; `pack` is a loaded symbol pack (its line weight and theme draw the blocks), or none for the built-in line weight. */
/** `interfaces`: a store from links.js ({ read, write }); none = the diagram stands alone and arrows keep a plain interface id field. */
export const createConfig = (pack = plainPack, { interfaces = null, workbench = false } = {}) => build(pack, setEdits(interfaces), workbench);
const build = (pack, edits, workbench) => ({
  // The saved diagram keeps its key from before the core: `${storage}source`.
  format: { id: "block-diagram", storageName: "source", newDoc: () => D.newDoc(STRINGS.newTitle), parse: D.parse, serialize: D.serialize, ...(edits && { same: edits.same }) },
  ...(edits && { onStep: edits.step }),
  units: { dots: true, grid: D.GRID, scale: 1, margin: 0, fit },
  kinds: { block, edge },
  connect: {
    wire: true,
    portAt: (d, p, { mode, selection, over }) => (mode === "connect" || over ? portNear(d, p) : mode === "select" || !mode ? selectPort(d, p, selection) : null),
    // Empty canvas as an end (0.7): an arrow starts or ends there only in Connect, so a near miss on a block in Select leaves nothing.
    freeAt(d, p, { mode } = {}) { const at = mode === "connect" ? D.freeSpot(d, p) : null; return at && { p: at, at, free: true }; },
    // The rubber is the route the edge will take (the schematic's router).
    corners: true,
    rubber(d, from, at, to, via = []) {
      const a = D.endPoint(d, from), b = to ? D.portPoint(d, to.block, to.port) : { at: at.map(Math.round), dir: null };
      return "M " + route({ at: a.at, dir: a.dir }, { at: b.at, dir: b.dir }, via).map((q) => q.join(" ")).join(" L ");
    },
    join(d, from, to, via) {
      if (from.free ? to.free : from.block === to.block && from.port === to.port) return { error: STRINGS.connectMiss };
      try {
        const r = D.addEdge(d, from, to, "end", via);
        return { doc: r.doc, message: from.free || to.free ? STRINGS.openAdded : STRINGS.edgeAdded, selection: { block: [], edge: [r.id] } };
      } catch (err) { return { error: err.message }; }
    },
  },
  defaultMode: "select",
  shell: {
    label: STRINGS.editorLabel, openable: true, view: "blocks", symbols: STRINGS.symbols, catalog: CATALOG, search: STRINGS.search, count: (d) => fill(STRINGS.count, { n: d.blocks.length }),
    empty: { title: STRINGS.emptyTitle, hint: STRINGS.emptyHint, is: (d) => !d.blocks.length, starter: { label: STRINGS.starter, build: starter, message: STRINGS.starterAdded } },
    keys: [[STRINGS.keysDo, STRINGS.keysResult], [STRINGS.keysRenameDo, STRINGS.keysRename], [STRINGS.keysDuplicateDo, STRINGS.keysDuplicate]],
  },
  modes,
  buttons,
  // Copy and paste (SHELL1.4): blocks, and the edges between them; the core supplies the offset and the Undo step.
  copy: (d, s) => D.copyBlocks(d, s.block),
  paste(d, clip, { offset }) {
    if (!clip.blocks.length) return null;
    const r = D.pasteBlocks(d, clip, offset), taken = new Set(d.edges.map((e) => e.interfaceId));
    // A copy is another arrow: it does not share the interface of the first. After a cut nobody holds the link, so it stays.
    const doc = r.edges.reduce((acc, id) => (taken.has(D.edge(acc, id).interfaceId) ? D.setEdgeInterface(acc, id, null) : acc), r.doc);
    return { doc, selection: { block: r.blocks, edge: r.edges } };
  },
  duplicate: true,
  rename: (d, hit) => (hit.kind === "block" ? "name" : hit.part === "name" ? "freeName" : "label"),
  align: { kind: "block", box: (d, id) => { const b = D.asSymbol(D.block(d, id)); return { min: [b.x, b.y], max: [b.x + b.w, b.y + b.h] }; } },
  onMode(mode, say) { say(mode === "connect" ? STRINGS.hintConnect : mode?.startsWith("place:") ? fill(STRINGS.place, { name: PLACE_NAMES[mode.slice(6)] }) : STRINGS.hintSelect); },
  click() {},   // a click adds nothing: every grid mark is a port already
  draw: (d, { selection, cache, mode }) => diagramBody(d, { pack, ink: "currentColor", selection, ports: mode === "connect", typeset: cache, handles: false }),
  texNeeded: typesetNeeded,
  pane: (d, selection) => { const saved = edits?.saved() ?? null; return pane(d, selection, saved ?? edits?.read() ?? null, !!saved); },
  onField: (d, name, value, selection) => onField(d, name, value, selection, edits),
  onAction(d, action, data) {
    if (action === "remove-port") return { doc: D.removePort(d, data.block, data.port), message: STRINGS.portRemoved };
    if (action === "add-signal") return editInterface(d, data.interface, edits, (set) => addSignal(set, data.interface), STRINGS.ifSignalAdded);
    if (action === "remove-signal") return editInterface(d, data.interface, edits, (set) => removeSignal(set, data.interface, data.signal), STRINGS.ifSignalRemoved);
    if (action !== "open-interface") return null;
    const e = D.edge(d, data.edge), set = edits?.read();
    if (!e || !set) return null;
    if (e.interfaceId && set.interfaces.some((i) => i.id === e.interfaceId)) return { message: fill(openTool("interface", e.interfaceId, { workbench }) ? STRINGS.interfaceOpened : STRINGS.interfaceLinkedOnly, { id: e.interfaceId }) };
    const r = stubFor(d, e, edits);
    if (r?.failed) return { message: STRINGS.ifNotKept, error: true };
    return r ? { doc: r.doc, message: fill(r.made ? STRINGS.interfaceCreated : STRINGS.interfaceLinkedOnly, { id: r.id }) } : { message: STRINGS.interfaceBothOutside, error: true };
  },
  title: { get: (d) => d.title, set: (d, name) => ({ ...d, title: name }) },
  fileStem: (d) => projectSlug(d.title),
  exportKind: "block_diagram",   // file names: <id>_block_diagram.svg (filenames: shell/export-helpers.js)
  outputLabel: (d) => `${projectSlug(d.title)}_block_diagram`,
  exports: {
    slides: true,
    svg: (d, { cache }) => diagramSvg(d, { pack, typeset: cache }),
    latex: (d) => exportFormats(() => d, { stem: projectSlug(d.title) }).latex(),
    markdown: (d) => exportFormats(() => d, { stem: projectSlug(d.title) }).markdown(),
    projectFiles: (d, { cache }) => [
      { path: "diagram.json", role: "diagram", data: D.serialize(d) },
      { path: outputName(projectSlug(d.title), "svg"), role: "derived", data: diagramSvg(d, { pack, typeset: cache }) },
    ],
  },
  strings: {
    removed: { block: STRINGS.blockRemoved, edge: STRINGS.edgeRemoved },
    connectMiss: STRINGS.connectMiss,
    storageFailed: STRINGS.storageFailed,
    duplicated: STRINGS.duplicated, duplicateNone: STRINGS.duplicateNone,
  },
});

export const config = createConfig();
