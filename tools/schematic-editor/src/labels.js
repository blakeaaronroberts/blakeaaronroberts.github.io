// Labels: TeX text typeset by MathJax 4 (STIX2 font, SVG output), kept as outlined paths. No DOM.
//
// mathjax.js (browser only) turns a TeX string into MathJax's SVG text. This module turns that
// text into plain path nodes, sizes and places them, and lists every label a document has.
// With fontCache "none" MathJax writes each glyph as an inline <path>, so nothing here, and
// nothing in an export, refers to a font. A <text> element would mean a glyph the STIX2 font
// lacks; such a label is refused instead of being drawn with a font.

import { DIRECTIONS, fmt, orient, place } from "./geometry.js";
import { BLOCK, geometryOf } from "./block.js";
import { allCorners } from "./doc.js";
import { busMark, tagAnchor } from "./marks.js";
const NET_SIDES = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };   // as SIDES in levelframes.js
import { attr, parseXml } from "./xml.js";

function horizontalEdgeAnchor(corners, side, middle) {
  if (side !== "left" && side !== "right") return middle;
  const x = side === "left" ? Math.min(...corners.map((p) => p[0])) : Math.max(...corners.map((p) => p[0]));
  const ends = corners.filter((p) => p[0] === x);
  const nearest = ends.reduce((best, point) => Math.abs(point[1] - middle[1]) < Math.abs(best[1] - middle[1]) ? point : best);
  return [x, nearest[1]];
}

/** Typeset once, to measure a capital letter: labels beside a wire are centred on this height, not on their own box. */
export const REFERENCE_TEX = "X";

/** Label size in TeX points when neither the pack nor the user says. */
export const DEFAULT_LABEL_PT = 18;

/** The pack's label size if it carries one (`label.size_pt`), else the default. */
export const packLabelPt = (pack) => pack.theme.label?.size_pt ?? DEFAULT_LABEL_PT;

// ---- from the label text to TeX -------------------------------------------------------

const TEXT_ESCAPES = { "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "%": "\\%", "#": "\\#", "&": "\\&", "_": "\\_", "^": "\\^{}", "~": "\\~{}" };
const escapeText = (s) => s.replace(/[\\{}%#&_^~]/g, (c) => TEXT_ESCAPES[c]);

/**
 * Whether text with no "$" is maths (SE2). It is words, set upright as text, if it holds `% & # ~` (not maths), a
 * dangling or unbalanced brace, `_` or `^` or `\` at its end, or a word: two letters in a row once the TeX commands and
 * the braced groups ({out} in C_{out}) are taken out. Otherwise it is TeX: A_0, \overline{A}, A+B, \alpha, Y.
 */
function readsAsMaths(t) {
  if (/[%&#~]/.test(t) || /[\\_^]$/.test(t) || /^[\d.,]+$/.test(t)) return false;   // a plain number is set as text, as before (bus widths)
  let depth = 0;
  for (const c of t) { if (c === "{") depth++; else if (c === "}" && --depth < 0) return false; }
  if (depth !== 0) return false;
  let rest = t.replace(/\\[A-Za-z]+/g, " ");
  for (let before = ""; before !== rest;) { before = rest; rest = rest.replace(/\{[^{}]*\}/g, " "); }
  return !/[A-Za-z]{2}/.test(rest);
}

/**
 * The TeX MathJax is given for a label's text. The schema stores TeX maths such as "$A_0$"; text
 * with no "$" is maths too when it reads as maths (readsAsMaths, SE2), else plain words (a title or note), and
 * text mixing both is words with maths inside.
 */
export function texOf(text) {
  const t = String(text).trim();
  if (!t) throw new Error("the label is empty");
  const whole = /^\$([^$]+)\$$/.exec(t);
  if (whole) return whole[1].trim();
  if (!t.includes("$")) return readsAsMaths(t) ? t : `\\text{${escapeText(t)}}`;
  const parts = t.split("$");
  if (parts.length % 2 === 0) throw new Error(`a "$" in "${t}" is not closed`);
  return `\\text{${parts.map((s, i) => (i % 2 ? `$${s}$` : escapeText(s))).join("")}}`;
}

export const levelTagTex = (level) => `\\mathrm{${level}}`;

// ---- MathJax output to clean nodes ----------------------------------------------------

const KEEP_TAGS = new Set(["g", "path", "rect"]);

/**
 * A nested <svg> as plain nodes. MathJax 4 draws a stretched piece in one (the bar of \overline): a rectangle path,
 * possibly scaled, clipped to the nested svg's viewBox, which is placed at its x, y, width, height. The clip matters
 * (the bar is drawn longer than the letter and cut to it), so each rectangle is cut here and drawn as a <rect>.
 * Returns {nodes} or {error} for content that is not rectangles.
 */
const RECT_PATH = /^M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*L\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*L\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*L\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*Z$/i;
const SCALE = /^scale\(\s*(-?[\d.]+)(?:[\s,]+(-?[\d.]+))?\s*\)$/;
function nestedSvgRects(n) {
  const num = (k) => Number(attr(n, k) ?? 0);
  const vb = (attr(n, "viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  const x = num("x"), y = num("y"), w = num("width"), h = num("height");
  if (vb.length !== 4 || ![...vb, x, y, w, h].every(Number.isFinite) || !(vb[2] > 0 && vb[3] > 0 && w > 0 && h > 0)) return { error: "a stretched piece MathJax drew has no usable viewBox" };
  const sx = w / vb[2], sy = h / vb[3];
  if (Math.abs(sx - sy) > 1e-6) return { error: "a stretched piece MathJax drew is not scaled evenly" };
  const nodes = [];
  for (const c of n.children) {
    const m = c.tag === "path" && RECT_PATH.exec((attr(c, "d") ?? "").trim());
    const tf = attr(c, "transform"), sc = tf ? SCALE.exec(tf.trim()) : [null, "1", "1"];
    if (!m || !sc) return { error: `a stretched piece MathJax drew is not a plain bar (<${c.tag}>)` };
    const kx = Number(sc[1]), ky = Number(sc[2] ?? sc[1]);
    const xs = [m[1], m[3], m[5], m[7]].map((v) => Number(v) * kx), ys = [m[2], m[4], m[6], m[8]].map((v) => Number(v) * ky);
    const x0 = Math.max(Math.min(...xs), vb[0]), x1 = Math.min(Math.max(...xs), vb[0] + vb[2]);
    const y0 = Math.max(Math.min(...ys), vb[1]), y1 = Math.min(Math.max(...ys), vb[1] + vb[3]);
    if (x1 <= x0 || y1 <= y0) continue;
    const at = (px, py) => [x + (px - vb[0]) * sx, y + (py - vb[1]) * sy];
    const [ax, ay] = at(x0, y0), [bx, by] = at(x1, y1);
    nodes.push({ tag: "rect", attrs: [["x", fmt(ax)], ["y", fmt(ay)], ["width", fmt(bx - ax)], ["height", fmt(by - ay)]], children: [] });
  }
  return { nodes };
}

const DROP_ATTRS = new Set(["id", "class", "style", "role", "focusable", "aria-hidden"]);

/**
 * Parse MathJax's SVG text. Returns {ok: true, nodes, left, width, height, depth} (sizes in em:
 * `height` above the baseline, `depth` below it, `left` the box's left edge), or {ok: false, error}.
 * The nodes are plain g/path/rect with no data-*, ids, styles or fonts; colours stay "currentColor".
 */
export function parseTypeset(svgText) {
  let root;
  try { root = parseXml(svgText, ["text"]); }   // MathJax falls back to <text> for a glyph it lacks: read it, to refuse it
  catch (e) { return { ok: false, error: e.message }; }
  const vb = (attr(root, "viewBox") ?? "").split(/\s+/).map(Number);
  if (vb.length !== 4 || vb.some((v) => !Number.isFinite(v))) return { ok: false, error: "MathJax gave no viewBox" };
  let problem = null;
  const clean = (n) => {
    if (n.tag === "svg") {
      const r = nestedSvgRects(n);
      if (r.error) { problem ??= r.error; return []; }
      return r.nodes;
    }
    if (!KEEP_TAGS.has(n.tag)) {
      problem ??= n.tag === "text" ? "a glyph is not in the STIX2 font (it would need a font)" : `unexpected <${n.tag}> in the typeset label`;
      return [];
    }
    // Label colours come from the theme (currentColor). MathJax draws an unknown TeX command in red, and \color
    // sets named colours; either would put a colour of its own in the figure.
    const own = n.attrs.find(([k, v]) => (k === "fill" || k === "stroke") && v !== "currentColor" && v !== "none");
    if (own) problem ??= `the label draws in a colour of its own (${own[1]}), probably an unknown TeX command; label colours come from the theme`;
    const attrs = n.attrs.filter(([k]) => !k.startsWith("data-") && !DROP_ATTRS.has(k));
    return [{ tag: n.tag, attrs, children: n.children.flatMap(clean) }];
  };
  const nodes = root.children.flatMap(clean);
  if (problem) return { ok: false, error: problem };
  const [x, y, w, h] = vb;       // MathJax's viewBox is in 1/1000 em, y down, with the baseline at 0
  return { ok: true, nodes, left: x / 1000, width: w / 1000, height: -y / 1000, depth: (y + h) / 1000 };
}

/** Copy nodes with "currentColor" replaced by a resolved colour. */
export function colourNodes(nodes, colour) {
  const paint = (n) => ({
    tag: n.tag,
    attrs: n.attrs.map(([k, v]) => [k, v === "currentColor" ? colour : v]),
    children: n.children.map(paint),
  });
  return nodes.map(paint);
}

// ---- size and placement ---------------------------------------------------------------

/** One em of label text, in SVG modules: points converted with the pack's own pt-to-cm ratio (its line width). */
export const emModules = (pack, labelPt) =>
  (labelPt * (pack.theme.line.width_cm / pack.theme.line.width_pt)) / pack.theme.geometry.module_cm;

/**
 * Where a typeset label goes. `at` is the anchor in SVG modules (y down); `dir` is the side of the
 * anchor the label sits on, as a y-down unit vector, or null to centre it on the anchor. As in the
 * toolbox, a label above its anchor is attached by its bottom, one to the right by its left side, and
 * so on, with the pack's label gap between. Beside a wire (left, right or centred) the baseline is set
 * so a capital letter is centred on the anchor (`ref` is the typeset reference capital), so A, A_0 and B
 * on parallel wires share one baseline. Returns {transform, box}, the box in modules.
 */
export function placeLabel(ts, ref, at, dir, em, gap) {
  const w = ts.width * em, left = ts.left * em;
  const above = ts.height * em, below = ts.depth * em;                  // extent above and below the baseline
  const half = ref?.ok ? (ref.height * em) / 2 : (above - below) / 2;   // half a capital, or half the label itself
  const centre = at[0] - w / 2 - left;                                  // baseline origin x that centres the box
  let x = centre, y = at[1] + half;
  if (dir && dir[1] < 0) y = at[1] - gap - below;                       // above: bottom edge at the gap
  else if (dir && dir[1] > 0) y = at[1] + gap + above;                  // below: top edge at the gap
  else if (dir && dir[0] > 0) x = at[0] + gap - left;                   // right: left edge at the gap
  else if (dir) x = at[0] - gap - w - left;                             // left: right edge at the gap
  return {
    transform: `translate(${fmt(x)} ${fmt(y)}) scale(${scaleText(em / 1000)})`,
    box: { min: [x + left, y - above], max: [x + left + w, y + below] },
  };
}

const scaleText = (v) => String(Math.round(v * 1e7) / 1e7);

// ---- every label a document has -------------------------------------------------------

/**
 * Where an element's own label goes: the pack's anchor if it gives one, else the middle of the top edge of the
 * element's bounding box with the label above (the convention the pack's own anchors follow), so every element can carry a label.
 */
export function labelSpec(def) {
  if (def?.label) return def.label;
  if (!def?.bbox) return null;
  const { min, max } = def.bbox;
  return { anchor: [(min[0] + max[0]) / 2, max[1]], direction: "up" };
}

/**
 * The labels of a document: {key, kind, text, tex, at, dir, error}. `at` is in grid steps and may be
 * fractional (an element label's anchor); `dir` is a y-up grid vector or null. kind is "element" (its
 * own label, at the pack's anchor), "port" or "label" (free text). An element with no pack anchor uses labelSpec's fallback. If the
 * element has no bounding box it is skipped. `error` is set (and `tex` null) if the text cannot be converted.
 */
export function labelItems(doc, pack, corners = allCorners(doc, pack)) {
  const out = [];
  const add = (item) => {
    try { out.push({ ...item, tex: texOf(item.text), error: null }); } catch (e) { out.push({ ...item, tex: null, error: e.message }); }
  };
  const side = (s) => (s ? DIRECTIONS[s] ?? null : null);
  for (const el of doc.elements) {
    const def = pack.defFor(el);
    const spec = labelSpec(def);
    const turn = (v) => orient(v, el.rotation ?? 0, el.mirror ?? false);
    if (el.label && spec) {
      add({ key: `element:${el.id}`, kind: "element", id: el.id, text: el.label, at: place(el, spec.anchor), dir: turn(DIRECTIONS[spec.direction]) });
    }
    // A block's own text is drawn upright whatever its rotation: the label in the middle, and each pin's label just inside the outline.
    const g = el.type === BLOCK ? geometryOf(el.params) : null;
    if (g) {
      // fit: the export moves this label under the block when it would sit over a wire or a pin name (F22.1b)
      if (g.params.label) add({ key: `block:${el.id}`, kind: "block", id: el.id, text: g.params.label, at: place(el, g.centre), dir: null, fit: true });
      for (const [name, q] of Object.entries(g.pins)) {
        if (q.label) add({ key: `pin:${el.id}.${name}`, kind: "pin", id: `${el.id}.${name}`, text: q.label, at: place(el, q.labelAt), dir: turn(q.labelDir) });
        // A module instance (circuit/0.4) names its pins by the module's port ids: drawn text, not an editable label.
        else if (g.params.module) add({ key: `pinname:${el.id}.${name}`, kind: "pinname", id: `${el.id}.${name}`, text: name, at: place(el, q.labelAt), dir: turn(q.labelDir) });
      }
    }
  }
  for (const w of doc.wires) {
    const c = w.bus !== undefined && corners.get(w.id);
    const net = doc.groups?.wire_labels?.[w.id], nc = net && corners.get(w.id);   // the net label sits on the other side of the wire from the level tag
    if (nc) {
      const t = tagAnchor(nc), st = doc.groups?.wire_label_style?.[w.id] ?? {};
      const dir = NET_SIDES[st.side] ?? t.dir, gap = Number.isFinite(+st.gap) ? +st.gap : 0;
      const anchor = horizontalEdgeAnchor(nc, st.side, t.at);
      add({ key: `net:${w.id}`, kind: "net", id: w.id, text: net, at: [anchor[0] + dir[0] * gap, anchor[1] + dir[1] * gap], dir });
    }
    if (c && w.bus) { const m = busMark(c, pack.theme.line.width_module).label; add({ key: `bus:${w.id}`, kind: "bus", id: w.id, text: w.bus, at: m.at, dir: m.dir }); }
  }
  for (const p of doc.ports) if (p.label) add({ key: `port:${p.id}`, kind: "port", id: p.id, text: p.label, at: p.at, dir: side(p.side) });
  doc.labels.forEach((l, index) => add({ key: `label:${index}`, kind: "label", index, text: l.text, at: l.at, dir: side(l.side) }));
  return out;
}

// Each drawn label's own size and position: groups.label_style = { labelKey: { size (pt), dx, dy (grid steps, y up) } }.
export const labelStyleOf = (doc, key) => doc.groups?.label_style?.[key] ?? {};

/** The document with `patch` applied to the style of every label in `keys`; an empty value removes that setting. */
export function setLabelStyle(doc, keys, patch) {
  const d = structuredClone(doc), map = { ...(d.groups?.label_style ?? {}) };
  for (const key of keys) {
    const s = { ...(map[key] ?? {}) };
    for (const [k, v] of Object.entries(patch)) {
      const n = Number(v);
      if (String(v).trim() === "" || !Number.isFinite(n) || (k !== "size" && n === 0)) delete s[k];
      else s[k] = k === "size" ? Math.max(4, Math.min(48, n)) : Math.max(-40, Math.min(40, n));
    }
    if (Object.keys(s).length) map[key] = s; else delete map[key];
  }
  const groups = { ...(d.groups ?? {}) };
  if (Object.keys(map).length) groups.label_style = map; else delete groups.label_style;
  if (Object.keys(groups).length) d.groups = groups; else delete d.groups;
  return d;
}

/** Every TeX string that must be typeset to draw the document: its labels, the reference capital, and level tags if asked. */
export function texNeeded(doc, pack, { levelTags = false } = {}) {
  const need = new Set([REFERENCE_TEX]);
  for (const i of labelItems(doc, pack)) if (i.tex) need.add(i.tex);
  if (levelTags) for (const x of [...doc.wires, ...doc.elements]) if (x.level) need.add(levelTagTex(x.level));
  return [...need];
}
