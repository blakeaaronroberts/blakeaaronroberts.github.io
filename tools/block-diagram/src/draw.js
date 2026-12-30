// The Block Diagram as SVG text (the view and every export draw from this one function). No DOM, no literal colours:
// strokes and text use `ink` (currentColor unless given), which a page sets from a role. Text is set in the figure font.
import { FIT_FACTOR, MODULE, STEP, asSymbol, block, edgePath, freeSide, gridMarks, isFree, markLead, pinsOf, pointAlong, portPoint } from "./doc.js";
import { lineWidth, symbolNodes } from "../../shared/src/editor/symbols/draw.js";
import { geometryOf } from "../../shared/src/editor/symbols/block.js";
import { escapeText, texOf } from "../../shared/src/editor/typeset.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const n = (v) => Math.round(v * 100) / 100;
export const FONT = "'STIX Two Text', 'STIX Two', serif";
const HEAD = 9, HALF = 4, MARGIN = 24, PORT_R = 3, SEL_GAP = 4, SEL_FACTOR = 1.7;

/**
 * What a page without a loaded symbol pack draws with: the pack's own line weight and style (symbols/0.5 theme.json), ink as the
 * page's colour. Blocks need nothing else from a pack, so they look the same either way.
 */
export const plainPack = Object.freeze({ theme: Object.freeze({ roles: Object.freeze({ ink: "currentColor" }), line: Object.freeze({ width_module: 0.07732, cap: "butt", join: "round" }) }) });

function head(at, from, ink) {   // a filled arrowhead with its tip at `at`, pointing away from `from`
  const dx = at[0] - from[0], dy = at[1] - from[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const bx = at[0] - ux * HEAD, by = at[1] - uy * HEAD;
  return `<polygon class="bd-head" points="${n(at[0])},${n(at[1])} ${n(bx - uy * HALF)},${n(by + ux * HALF)} ${n(bx + uy * HALF)},${n(by - ux * HALF)}" fill="${ink}" stroke="none"/>`;
}

/** Every label (block name, description, tag, edge label) is set at the schematic's 18 pt, about 25 px (Blake, 2026-12-12). MathJax's output is in 1/1000 em, y down, baseline at 0. */
export const LABEL_PX = 25;

/** The TeX of an edge label written as LaTeX: its text without a surrounding pair of "$". */
export const labelTex = (label) => String(label?.text ?? "").trim().replace(/^\$([\s\S]*)\$$/, "$1").trim();

/** Every distinct TeX string the diagram needs typeset (the edge labels in LaTeX mode), for typesetAll. */
export function texNeeded(doc) {
  return [...new Set(doc.edges.filter((e) => e.label?.mode === "tex").map((e) => labelTex(e.label)).filter(Boolean))];
}

/** The TeX for any piece of text (EC1.8): words become \text{..}, maths stays maths. A "$" left open is set as a plain dollar sign. "" for nothing. */
export function texFor(text) {
  const t = String(text ?? "").trim();
  if (!t) return "";
  try { return texOf(t); } catch { return `\\text{${escapeText(t).replace(/\$/g, "\\$")}}`; }
}

/** The TeX one edge label is drawn from: LaTeX mode takes its text as TeX, text mode goes through texOf like every other text. */
export const labelKey = (label) => (!label?.text ? "" : label.mode === "tex" ? labelTex(label) : texFor(label.text));

/** Every distinct TeX string the whole diagram needs typeset: block names, tags and descriptions, both kinds of edge label, and the names of free ends. */
export function typesetNeeded(doc) {
  const all = [];
  for (const b of doc.blocks) all.push(texFor(b.name), texFor(b.tag), texFor(b.desc));
  for (const e of doc.edges) all.push(labelKey(e.label), texFor(e[freeSide(e)]?.name));
  return [...new Set(all.filter(Boolean))];
}

const nodesText = (nodes, ink) => nodes.map((nd) => {
  const a = nd.attrs.map(([k, v]) => ` ${k}="${esc(v === "currentColor" ? ink : v)}"`).join("");
  return nd.children.length ? `<${nd.tag}${a}>${nodesText(nd.children, ink)}</${nd.tag}>` : `<${nd.tag}${a}/>`;
}).join("");

/** A typeset result's sizes are in em; its nodes are in thousandths of an em. */
const scaleOf = (px) => px / 1000;

/**
 * Where an edge label of this size (px) goes so that it is clear of the line: centred above a horizontal run, to the
 * right of a vertical one. { x: its centre, y: its baseline }.
 */
function labelSpot(path, t, w, height, depth) {
  const at = pointAlong(path, t), total = path.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - path[i][0], q[1] - path[i][1]), 0);
  let left = Math.min(1, Math.max(0, t)) * total, i = 1;
  while (i < path.length - 1) { const len = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (left <= len) break; left -= len; i++; }
  const upright = path.length > 1 && Math.abs(path[i][1] - path[i - 1][1]) > Math.abs(path[i][0] - path[i - 1][0]);
  return upright ? { x: at[0] + 6 + w / 2, y: at[1] + (height - depth) / 2 } : { x: at[0], y: at[1] - 5 - depth };
}

/** A typeset label (labels.js parseTypeset's result) as a group centred on spot.x, on the baseline spot.y. */
function typesetLabel(id, ts, spot, ink, paper) {
  const em = scaleOf(LABEL_PX), w = ts.width * LABEL_PX, x = spot.x - w / 2 - ts.left * LABEL_PX, y = spot.y;
  const bx = spot.x - w / 2, by = y - ts.height * LABEL_PX, bw = w, bh = (ts.height + ts.depth) * LABEL_PX;
  const halo = paper === "none" ? "" : `<rect x="${n(bx - 2)}" y="${n(by - 2)}" width="${n(bw + 4)}" height="${n(bh + 4)}" fill="${paper}" stroke="none"/>`;
  return `<g class="bd-edge-label bd-tex" data-edge-label="${esc(id)}">${halo}<g transform="translate(${n(x)},${n(y)}) scale(${em})" fill="${ink}">${nodesText(ts.nodes, ink)}</g><rect x="${n(bx)}" y="${n(by)}" width="${n(bw)}" height="${n(bh)}" fill="none" stroke="none" pointer-events="all"/></g>`;
}

/** Typeset text at (x, y) on its baseline, `anchor` "start" or "middle", `px` tall. The group is clickable text: pass `attrs` for its data. */
function glyphText(cls, ts, x, y, px, anchor, ink, attrs = "") {
  const em = scaleOf(px), w = ts.width * px, left = anchor === "middle" ? x - w / 2 : x;
  return `<g class="${cls}"${attrs}><g transform="translate(${n(left - ts.left * px)},${n(y)}) scale(${em})" fill="${ink}">${nodesText(ts.nodes, ink)}</g></g>`;
}

/** The box a label takes, for picking: from its typeset size when known, else a guess from its length. */
export function labelBox(path, e, typeset = null) {
  const ts = typeset?.get(labelKey(e.label));
  const w = ts?.ok ? ts.width * LABEL_PX : Math.max(20, TEXT_EM * LABEL_PX * String(e.label.text).length);
  const height = (ts?.ok ? ts.height : 0.75) * LABEL_PX, depth = (ts?.ok ? ts.depth : 0.25) * LABEL_PX;
  const { x, y } = labelSpot(path, e.label.t, w, height, depth);
  return { min: [x - w / 2 - 2, y - height - 2], max: [x + w / 2 + 2, y + depth + 2] };
}

/**
 * The name of an open arrow's free end, set just past that end in the direction the arrow runs there, clear of the edge's own label:
 * { text, ts, anchor, x, y (baseline), left, min, max }, or null when there is none.
 */
export function endName(path, e, typeset = null) {
  const side = freeSide(e), text = side && e[side].name.trim();
  if (!text) return null;
  const run = side === "from" ? path : [...path].reverse(), at = run[0], prev = run.find((q) => q[0] !== at[0] || q[1] !== at[1]) ?? at;
  const got = typeset?.get(texFor(text)), ts = got?.ok ? got : null;
  const w = ts ? ts.width * LABEL_PX : TEXT_EM * LABEL_PX * text.length, height = (ts ? ts.height : 0.75) * LABEL_PX, depth = (ts ? ts.depth : 0.25) * LABEL_PX;
  const dx = at[0] - prev[0], dy = at[1] - prev[1], flat = Math.abs(dx) >= Math.abs(dy), back = flat && dx < 0;
  const x = flat ? at[0] + (back ? -END_GAP : END_GAP) : at[0], left = flat ? (back ? x - w : x) : x - w / 2;
  let y = flat ? at[1] + (height - depth) / 2 : dy < 0 ? at[1] - END_GAP - depth : at[1] + END_GAP + height;
  const lb = e.label && labelBox(path, e, typeset), hit = lb && left < lb.max[0] && left + w > lb.min[0] && y - height < lb.max[1] && y + depth > lb.min[1];
  if (hit) y = flat || dy >= 0 ? lb.max[1] + 2 + height : lb.min[1] - 2 - depth;
  return { text, ts, x, y, left, anchor: flat ? (back ? "end" : "start") : "middle", min: [left - 2, y - height - 2], max: [left + w + 2, y + depth + 2] };
}
const END_GAP = 8;

/** A guess at one character's width in em, for text MathJax has not set yet. */
const TEXT_EM = 0.55;
/** The size for text `em` wide inside block `b`: LABEL_PX, or less so that it stays inside the outline. */
const fitPx = (b, em) => Math.min(LABEL_PX, (b.w - 8) / (FIT_FACTOR[b.params.shape] ?? 1) / Math.max(em, 0.01));

/**
 * Everything drawn, as { parts, box }. `selection`: { block, edge } adds handles and a heavier line.
 * `typeset`: a Map from TeX to labels.js parseTypeset's result. A LaTeX label found there as ok is drawn as outlined glyphs;
 * any other is drawn as its `$..$` source.
 */
function body(doc, { ink = "currentColor", paper = "none", selection = {}, ports = false, typeset = null, handles = true, pack = plainPack } = {}) {
  const parts = [], pts = [], wire = lineWidth(pack.theme) * MODULE;   // wires draw at the symbols' line weight
  const picked = (k) => [].concat(selection[k] ?? []);   // one id (the old form) or a list (the editor core's)
  const typed = (text) => { const k = texFor(text), ts = k && typeset?.get(k); return ts?.ok ? ts : null; };
  const take = (...ps) => ps.forEach((p) => pts.push(p));
  for (const e of doc.edges) {
    const path = edgePath(doc, e);
    take(...path);
    const d = path.map((p, i) => `${i ? "L" : "M"}${n(p[0])},${n(p[1])}`).join(" ");
    const sel = picked("edge").includes(e.id);
    parts.push(`<g class="bd-edge" data-edge="${esc(e.id)}"><path d="${d}" fill="none" stroke="${ink}" stroke-width="${n(sel ? wire * SEL_FACTOR : wire)}"/>`);
    if (e.arrows === "end" || e.arrows === "both") parts.push(head(path[path.length - 1], path[path.length - 2] ?? path[0], ink));
    if (e.arrows === "start" || e.arrows === "both") parts.push(head(path[0], path[1] ?? path[path.length - 1], ink));
    if (e.label) {
      const box = labelBox(path, e, typeset);
      take(box.min, box.max);
      const ts = typeset?.get(labelKey(e.label));
      const shown = e.label.mode === "tex" ? `$${e.label.text}$` : e.label.text;
      const height = (ts?.ok ? ts.height : 0.75) * LABEL_PX, depth = (ts?.ok ? ts.depth : 0.25) * LABEL_PX;
      const spot = labelSpot(path, e.label.t, box.max[0] - box.min[0] - 4, height, depth);
      if (ts?.ok) parts.push(typesetLabel(e.id, ts, spot, ink, paper));
      else parts.push(`<text class="bd-edge-label" data-edge-label="${esc(e.id)}" x="${n(spot.x)}" y="${n(spot.y)}" text-anchor="middle" font-size="${LABEL_PX}" fill="${ink}" stroke="${paper}" stroke-width="${paper === "none" ? 0 : 4}" paint-order="stroke">${esc(shown)}</text>`);
    }
    const nm = endName(path, e, typeset);
    if (nm) {
      take(nm.min, nm.max);
      const id = ` data-end-name="${esc(e.id)}"`;
      parts.push(nm.ts ? glyphText("bd-end-name bd-tex", nm.ts, nm.left, nm.y, LABEL_PX, "start", ink, id) : `<text class="bd-end-name"${id} x="${n(nm.x)}" y="${n(nm.y)}" text-anchor="${nm.anchor}" font-size="${LABEL_PX}" fill="${ink}">${esc(nm.text)}</text>`);
    }
    for (const end of [e.from, e.to].filter((q) => !isFree(q))) {   // a grid port on a slant or a curve: a lead to the outline
      const lead = markLead(doc, end.block, end.port);
      if (lead) parts.push(`<path class="bd-lead" d="M${lead[0].map(n)}L${lead[1].map(n)}" fill="none" stroke="${ink}" stroke-width="${n(wire)}"/>`);
    }
    parts.push("</g>");
  }
  for (const raw of doc.blocks) {
    const b = asSymbol(raw), [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2], sel = picked("block").includes(b.id), pins = pinsOf(b);
    take([b.x, b.y], [b.x + b.w, b.y + b.h]);
    // The block is the schematic's built-in element, drawn by the same function in its own frame (modules, y down) and scaled to px.
    const nodes = symbolNodes(pack, { type: "block", params: b.params, body: ink, leads: Object.fromEntries(pins.map((q) => [q.id, ink])) }, ink);
    parts.push(`<g class="bd-block" data-block="${esc(b.id)}" transform="translate(${n(cx)},${n(cy)}) scale(${MODULE})">${nodesText(nodes, ink)}</g>`);
    if (sel) parts.push(`<rect class="bd-selected" x="${n(b.x - SEL_GAP)}" y="${n(b.y - SEL_GAP)}" width="${n(b.w + 2 * SEL_GAP)}" height="${n(b.h + 2 * SEL_GAP)}" fill="none" stroke="${ink}" stroke-width="1" stroke-dasharray="3 3"/>`);
    const mid = geometryOf(b.params).centre, mx = cx + mid[0] * STEP;
    const nameY = cy - mid[1] * STEP + LABEL_PX * 0.3 - (b.desc ? LABEL_PX * 0.55 : 0), descY = nameY + LABEL_PX * 1.1;
    // Text is typeset (EC1.8); the plain <text> shows only while MathJax has not answered yet, or for a string it could not set.
    const tn = b.name && typed(b.name), td = b.desc && typed(b.desc), tt = b.tag && typed(b.tag);
    // Name and description shrink together with their box, so neither runs past the outline.
    const line = (cls, text, ts, y) => {
      const px = n(fitPx(b, ts ? ts.width : TEXT_EM * text.length));
      parts.push(ts ? glyphText(`${cls} bd-tex`, ts, mx, y, px, "middle", ink) : `<text class="${cls}" x="${n(mx)}" y="${n(y)}" text-anchor="middle" font-size="${px}" fill="${ink}">${esc(text)}</text>`);
    };
    if (b.name) line("bd-name", b.name, tn, nameY);
    if (b.desc) line("bd-desc", b.desc, td, descY);
    if (b.tag) { parts.push(tt ? glyphText("bd-tag bd-tex", tt, mx, b.y - 6, LABEL_PX, "middle", ink) : `<text class="bd-tag" text-anchor="middle" x="${n(mx)}" y="${n(b.y - 6)}" font-size="${LABEL_PX}" fill="${ink}">${esc(b.tag)}</text>`); const half = 0.275 * LABEL_PX * b.tag.length; take([mx - half, b.y - LABEL_PX - 6], [mx + half, b.y]); }
    if (ports) for (const m of gridMarks(doc, b.id)) parts.push(`<circle class="bd-mark" cx="${n(m.at[0])}" cy="${n(m.at[1])}" r="1.5" fill="${ink}"/>`);
    if (ports || sel) for (const q of pins) {
      const [px, py] = portPoint(doc, b.id, q.id).at;
      parts.push(`<circle class="bd-port" data-port="${esc(q.id)}" data-block="${esc(b.id)}" cx="${n(px)}" cy="${n(py)}" r="${PORT_R}" fill="${paper}" stroke="${ink}" stroke-width="1"/>`);
    }
  }
  const one = picked("block").length === 1 ? picked("block")[0] : null, sb = handles && one ? block(doc, one) && asSymbol(block(doc, one)) : null;
  if (sb) {
    const hs = { nw: [sb.x, sb.y], n: [sb.x + sb.w / 2, sb.y], ne: [sb.x + sb.w, sb.y], e: [sb.x + sb.w, sb.y + sb.h / 2], se: [sb.x + sb.w, sb.y + sb.h], s: [sb.x + sb.w / 2, sb.y + sb.h], sw: [sb.x, sb.y + sb.h], w: [sb.x, sb.y + sb.h / 2] };
    for (const [k, [hx, hy]] of Object.entries(hs)) parts.push(`<rect class="bd-handle" data-handle="${k}" x="${n(hx - 3)}" y="${n(hy - 3)}" width="6" height="6" fill="${paper}" stroke="${ink}" stroke-width="1"/>`);
  }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const box = pts.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : [0, 0, 160, 80];
  return { parts: parts.join(""), box };
}

/** The whole diagram as a standalone SVG string. */
export function diagramSvg(doc, opts = {}) {
  const { parts, box } = body(doc, opts);
  const x = Math.floor(box[0] - MARGIN), y = Math.floor(box[1] - MARGIN), w = Math.ceil(box[2] - box[0] + 2 * MARGIN), h = Math.ceil(box[3] - box[1] + 2 * MARGIN);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" font-family="${FONT}">${parts}</svg>`;
}

/** The content to draw into a larger live canvas (no root element). */
export const diagramBody = (doc, opts) => body(doc, opts).parts;

/** An exported file's name. */
export const outputName = (stem, ext) => `${stem}_block_diagram.${ext}`;

/** Suppliers for mountOutputActions: SVG and PNG files, and LaTeX and Markdown image references that name them. */
export function exportFormats(doc, { stem = "block_diagram", png, typeset } = {}) {
  const pngName = outputName(stem, "png");
  return {
    svg: () => diagramSvg(doc(), { typeset }),
    ...(png ? { png: () => png(diagramSvg(doc(), { typeset })) } : {}),
    latex: () => `\\includegraphics{${pngName.replace(/\.png$/, "")}}`,
    markdown: () => `![${stem}](${pngName})`,
  };
}