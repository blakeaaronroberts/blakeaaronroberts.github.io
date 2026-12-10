// The machine as SVG text (the canvas and every export draw from this one function). No DOM, no literal colours: strokes and text
// use `ink` (currentColor unless given); a quieter line is the same ink at lower opacity. All text is typeset: the plain <text>
// fallback shows only while MathJax has not answered, and an export waits for it (editor/exports.js).
import { RADIUS, toFsm, whenText } from "./doc.js";
import { entryArrow, geometry } from "./arcs.js";
import { encode } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { parse as parseExpr } from "../../shared/src/logic/model/logic/index.mjs";
import { latexExpr } from "../../shared/src/logic/forms.js";
import { texText } from "../../shared/src/logic/fsmdiagram.js";

export const FONT = "'STIX Two Text', 'STIX Two', serif";
export const LABEL_PX = 12, NAME_PX = 13, SMALL_PX = 10, MARGIN = 24;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const n = (v) => Math.round(v * 100) / 100;

/** A condition as an expression tree: a string is parsed; a list of input patterns ("01-") is a sum of products. */
function conditionExpr(when, inputs) {
  if (!Array.isArray(when)) return parseExpr(when);
  const one = (xs, t) => (xs.length === 1 ? xs[0] : { t, args: xs });
  const terms = when.map((p) => {
    const lits = [...p].flatMap((ch, i) => (ch === "1" ? [{ t: "var", name: inputs[i] }] : ch === "0" ? [{ t: "not", a: { t: "var", name: inputs[i] } }] : []));
    return lits.length ? one(lits, "and") : { t: "const", v: 1 };
  });
  return terms.length ? one(terms, "or") : { t: "const", v: 0 };
}

/** The TeX of an arc's label: the condition, and for a Mealy machine ` / outputs`. */
export function arcTex(doc, a) {
  const m = doc.machine;
  let tex;
  try { tex = latexExpr(conditionExpr(a.when, m.inputs)); } catch { tex = texText(whenText(a.when)); }
  if (m.kind === "mealy" && m.outputs.length) tex += ` \\,/\\, ${texText(m.outputs.map((o) => a.outputs?.[o] ?? "-").join(""))}`;
  return tex;
}

/** The state codes the machine has now ({} when they cannot be worked out, say a user code is missing). */
export function codesOf(doc) {
  try { return encode(toFsm(doc)).codes; } catch { return doc.machine.encoding?.codes ?? {}; }
}

/** The lines inside a state: its name, its code (small), and for a Moore machine its output levels. Each is { text, tex, px, quiet }. */
export function stateLines(doc, s, codes = codesOf(doc)) {
  const m = doc.machine, lines = [{ text: s.id, tex: texText(s.id), px: NAME_PX, quiet: false }];
  if (codes[s.id]) lines.push({ text: codes[s.id], tex: texText(codes[s.id]), px: SMALL_PX, quiet: true });
  if (m.kind === "moore" && m.outputs.length) { const bits = m.outputs.map((o) => s.outputs?.[o] ?? "-").join(""); lines.push({ text: bits, tex: texText(bits), px: SMALL_PX, quiet: false }); }
  return lines;
}

/** Every distinct TeX string the whole drawing needs typeset. */
export function typesetNeeded(doc) {
  const codes = codesOf(doc), all = [];
  for (const s of doc.states) for (const l of stateLines(doc, s, codes)) all.push(l.tex);
  for (const a of doc.arcs) all.push(arcTex(doc, a));
  return [...new Set(all.filter(Boolean))];
}

const nodesText = (nodes, ink) => nodes.map((nd) => {
  const a = nd.attrs.map(([k, v]) => ` ${k}="${esc(v === "currentColor" ? ink : v)}"`).join("");
  return nd.children.length ? `<${nd.tag}${a}>${nodesText(nd.children, ink)}</${nd.tag}>` : `<${nd.tag}${a}/>`;
}).join("");

/** Typeset text centred on x, with its baseline at y, `px` tall. */
function glyphs(cls, ts, x, y, px, ink, extra = "") {
  const em = px / 1000, w = ts.width * em;
  return `<g class="${cls}"${extra}><g transform="translate(${n(x - w / 2 - ts.left * em)},${n(y)}) scale(${em})" fill="${ink}">${nodesText(ts.nodes, ink)}</g></g>`;
}

/** The box a label takes, for picking: from its typeset size when known, else a guess from its length. */
export function labelBox(at, tex, typeset = null, plain = tex) {
  const ts = typeset?.get(tex);
  if (ts?.ok) {
    const em = LABEL_PX / 1000, w = ts.width * em, h = (ts.height + ts.depth) * em;
    return { min: [at[0] - w / 2 - 2, at[1] - h / 2 - 2], max: [at[0] + w / 2 + 2, at[1] + h / 2 + 2] };
  }
  const half = Math.max(10, 3.3 * String(plain).length);
  return { min: [at[0] - half, at[1] - 9], max: [at[0] + half, at[1] + 9] };
}

function body(doc, { ink = "currentColor", paper = "none", selection = {}, typeset = null } = {}) {
  const parts = [], pts = [], pick = (k) => [].concat(selection[k] ?? []);
  const codes = codesOf(doc), geo = geometry(doc), ts = (tex) => { const t = typeset?.get(tex); return t?.ok ? t : null; };
  const entry = entryArrow(doc);
  if (entry) {
    pts.push(entry.from);
    parts.push(`<g class="fsm-entry"><path d="${entry.path}" fill="none" stroke="${ink}" stroke-width="1.4"/><polygon points="${entry.arrow.map((p) => p.join(",")).join(" ")}" fill="${ink}" stroke="none"/></g>`);
  }
  for (const a of doc.arcs) {
    const g = geo.get(a.id);
    if (!g) continue;
    pts.push(...g.samples);
    const sel = pick("arc").includes(a.id), tex = arcTex(doc, a), t = ts(tex);
    parts.push(`<g class="fsm-arc" data-arc="${esc(a.id)}"><path d="${g.path}" fill="none" stroke="${ink}" stroke-width="${sel ? 2.4 : 1.4}"/><polygon class="fsm-head" points="${g.arrow.map((p) => p.join(",")).join(" ")}" fill="${ink}" stroke="none"/>`);
    const box = labelBox(g.label, tex, typeset, whenText(a.when));
    pts.push(box.min, box.max);
    if (t) {
      const em = LABEL_PX / 1000, y = g.label[1] + (t.height - t.depth) * em / 2;
      parts.push(`${paper === "none" ? "" : `<rect x="${n(box.min[0])}" y="${n(box.min[1])}" width="${n(box.max[0] - box.min[0])}" height="${n(box.max[1] - box.min[1])}" fill="${paper}" stroke="none"/>`}${glyphs("fsm-label fsm-tex", t, g.label[0], y, LABEL_PX, ink, ` data-arc-label="${esc(a.id)}"`)}`);
    } else parts.push(`<text class="fsm-label" data-arc-label="${esc(a.id)}" x="${n(g.label[0])}" y="${n(g.label[1] + 4)}" text-anchor="middle" font-size="${LABEL_PX}" fill="${ink}">${esc(whenText(a.when))}</text>`);
    parts.push("</g>");
  }
  for (const s of doc.states) {
    pts.push([s.x - RADIUS, s.y - RADIUS], [s.x + RADIUS, s.y + RADIUS]);
    const sel = pick("state").includes(s.id), w = sel ? 2.4 : 1.4;
    parts.push(`<g class="fsm-state" data-state="${esc(s.id)}"><circle cx="${n(s.x)}" cy="${n(s.y)}" r="${RADIUS}" fill="${paper}" stroke="${ink}" stroke-width="${w}"/>`);
    if (s.id === doc.machine.reset) parts.push(`<circle class="fsm-reset" cx="${n(s.x)}" cy="${n(s.y)}" r="${RADIUS - 4.5}" fill="none" stroke="${ink}" stroke-width="1"/>`);
    const lines = stateLines(doc, s, codes), top = s.y - (lines.length - 1) * 6.5 + 4;
    lines.forEach((l, i) => {
      const y = top + i * 13, t = ts(l.tex), op = l.quiet ? ' opacity="0.6"' : "";
      parts.push(t ? `<g${op}>${glyphs(`fsm-line fsm-tex`, t, s.x, y, l.px, ink)}</g>` : `<text class="fsm-line" x="${n(s.x)}" y="${n(y)}" text-anchor="middle" font-size="${l.px}" fill="${ink}"${op}>${esc(l.text)}</text>`);
    });
    parts.push("</g>");
  }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { parts: parts.join(""), box: pts.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : [0, 0, 160, 80] };
}

/** The whole machine as a standalone SVG string. */
export function diagramSvg(doc, opts = {}) {
  const { parts, box } = body(doc, opts);
  const x = Math.floor(box[0] - MARGIN), y = Math.floor(box[1] - MARGIN), w = Math.ceil(box[2] - box[0] + 2 * MARGIN), h = Math.ceil(box[3] - box[1] + 2 * MARGIN);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" font-family="${FONT}">${parts}</svg>`;
}

/** The content to draw into a larger live canvas (no root element). */
export const diagramBody = (doc, opts) => body(doc, opts).parts;
