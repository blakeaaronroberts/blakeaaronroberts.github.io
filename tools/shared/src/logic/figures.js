// W3: the truth table and the K-map as figures (SVG text), for the Workbench's exports and slides. No DOM.
//
// Every name and value is drawn from TeX through `glyph(tex)`, which returns the outlined MathJax glyphs the caller has
// already typeset ({ markup, width, height, depth } in em, markup with currentColor) or null; a missing glyph falls back
// to a <text> in the figure font. Colours are the figure roles (ink, accent, background): the caller's `roles`, else the page's
// --fig-* tokens resolved by figureRole(), else currentColor (ink, accent) and a transparent plate (background). Resolved
// colours paste anywhere; this file writes no colour. One `highlight` (a row, a minterm) marks the current frame, in the accent the Timing Diagram marks its step with.

import { S } from "./strings.js";
import { figureRole } from "../roles.js";

const R = (n) => Math.round(n * 100) / 100;
/** A figure role: the caller's colour, else the page's token, else the fallback (no page, no token). */
const roleOf = (roles, name, fallback) => roles[name] ?? figureRole(name) ?? fallback;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** One piece of TeX at (cx, baseline y), centred, `em` px per em. Returns { svg, width }. */
function piece(tex, cx, y, em, glyph, ink, font) {
  const g = glyph?.(tex);
  if (g) {
    const w = g.width * em, s = em / 1000;
    return { width: w, svg: `<g transform="translate(${R(cx - w / 2)} ${R(y)}) scale(${R(s * 1000) / 1000})" color="${ink}" fill="${ink}"><g transform="translate(${R(-g.left * 1000)} 0)">${g.markup}</g></g>` };
  }
  const plain = tex.replace(/\\text\{([^}]*)\}/g, "$1").replace(/\\mathrm\{([^}]*)\}/g, "$1").replace(/[{}\\]/g, "");
  return { width: plain.length * em * 0.55, svg: `<text x="${R(cx)}" y="${R(y)}" text-anchor="middle" font-family="STIX Two Text, serif" font-style="italic" font-size="${em}" fill="${ink}">${esc(plain)}</text>` };
}
const widthOf = (tex, em, glyph) => (glyph?.(tex)?.width ?? tex.replace(/\\[a-z]+|[{}_^]/g, "").length * 0.55) * em;
export const valueTex = (v) => `\\mathrm{${v === "x" || v === "X" || v === "-" ? "X" : v === "z" || v === "Z" ? "Z" : v}}`;

/**
 * A truth table. `inputs` and `outputs` are [{ tex }], `rows` are arrays of values (inputs then outputs, "0"/"1"/"X"),
 * `highlight` a row index or null. Rules as a booktabs table: top, under the names, bottom; a rule between inputs and outputs.
 */
export function truthTableSvg({ inputs, outputs, rows, highlight = null, glyph = null, roles = {}, em = 18 }) {
  const ink = roleOf(roles, "ink", "currentColor"), mark = roleOf(roles, "accent", "currentColor"), bg = roleOf(roles, "background", "none");
  const cols = [...inputs, ...outputs];
  const padX = em * 0.8, rowH = em * 1.5, headH = em * 1.9, line = Math.max(1, em / 16);
  const widths = cols.map((c) => Math.max(widthOf(c.tex, em, glyph), em * 0.7) + 2 * padX);
  const W = widths.reduce((a, b) => a + b, 0), H = headH + rows.length * rowH + line * 2;
  const xs = widths.reduce((acc, w, i) => [...acc, acc[i] + w], [0]);
  const out = [];
  if (highlight !== null && rows[highlight]) out.push(`<rect x="0" y="${R(headH + highlight * rowH)}" width="${R(W)}" height="${R(rowH)}" fill="${mark}" fill-opacity="0.18"/>`);
  cols.forEach((c, i) => out.push(piece(c.tex, xs[i] + widths[i] / 2, headH - em * 0.55, em, glyph, ink).svg));
  rows.forEach((row, r) => row.forEach((v, i) => out.push(piece(valueTex(v), xs[i] + widths[i] / 2, headH + r * rowH + rowH * 0.72, em, glyph, ink).svg)));
  const rule = (y, w = line) => `<line x1="0" x2="${R(W)}" y1="${R(y)}" y2="${R(y)}" stroke="${ink}" stroke-width="${R(w)}"/>`;
  out.push(rule(line / 2, line * 1.5), rule(headH), rule(H - line, line * 1.5));
  const split = xs[inputs.length];
  out.push(`<line x1="${R(split)}" x2="${R(split)}" y1="0" y2="${R(H)}" stroke="${ink}" stroke-width="${R(line)}"/>`);
  return svgDoc(W, H, bg, out, S.common.truthTable);
}

/**
 * A K-map from kmap() (tools/shared/src/logic/model/logic/kmap.mjs): Gray-coded rows and columns, the row variables
 * down the left and the column variables across the top, the function's name above. `highlight` is a minterm or null.
 */
export function kmapSvg({ map, varTex, nameTex, highlight = null, glyph = null, roles = {}, em = 18 }) {
  const ink = roleOf(roles, "ink", "currentColor"), mark = roleOf(roles, "accent", "currentColor"), bg = roleOf(roles, "background", "none");
  const cell = em * 2.2, line = Math.max(1, em / 16);
  const rowLab = map.rowVariables.map((v) => varTex(v)).join(""), colLab = map.colVariables.map((v) => varTex(v)).join("");
  const codeW = Math.max(...map.rowCodes.map((c) => widthOf(valueTex(c || "0"), em, glyph)), em) + em;
  const left = Math.max(codeW, widthOf(rowLab, em, glyph) + em * 0.6); const codeCol = left, titleH = em * 2, top = titleH + em * 2.6;
  const W = left + map.colCodes.length * cell + em * 0.5, H = top + map.rowCodes.length * cell + em * 0.5;
  const out = [piece(nameTex, left + (map.colCodes.length * cell) / 2, em * 1.3, em, glyph, ink).svg];
  out.push(piece(colLab, left + (map.colCodes.length * cell) / 2, titleH + em * 0.9, em, glyph, ink).svg);
  out.push(piece(rowLab, left - codeW / 2, top - em * 0.4, em, glyph, ink).svg);   // the corner: row variables over their codes, column codes beside them
  map.colCodes.forEach((c, j) => out.push(piece(valueTex(c || "0"), left + (j + 0.5) * cell, top - em * 0.4, em * 0.85, glyph, ink).svg));
  map.rowCodes.forEach((c, i) => out.push(piece(valueTex(c || "0"), left - codeW / 2, top + (i + 0.62) * cell, em * 0.85, glyph, ink).svg));
  map.cells.forEach((row, i) => row.forEach((c, j) => {
    const x = left + j * cell, y = top + i * cell;
    if (c.minterm === highlight) out.push(`<rect x="${R(x)}" y="${R(y)}" width="${R(cell)}" height="${R(cell)}" fill="${mark}" fill-opacity="0.18"/>`);
    out.push(`<rect x="${R(x)}" y="${R(y)}" width="${R(cell)}" height="${R(cell)}" fill="none" stroke="${ink}" stroke-width="${R(line)}"/>`);
    out.push(piece(valueTex(c.value === null || c.value === undefined ? "X" : String(c.value)), x + cell / 2, y + cell * 0.62, em, glyph, ink).svg);
  }));
  return svgDoc(W, H, bg, out, "K-map");
}

const svgDoc = (W, H, bg, body, label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}" width="${R(W)}" height="${R(H)}" viewBox="0 0 ${R(W)} ${R(H)}"><rect width="${R(W)}" height="${R(H)}" fill="${bg}"/>${body.join("")}</svg>`;

/** Every piece of TeX a truth table and its K-maps draw, so the caller can typeset them first. */
export function texNeededFor({ names = [], values = ["0", "1", "X", "Z"], codes = [] }) {
  return [...new Set([...names, ...values.map(valueTex), ...codes.map((c) => valueTex(c || "0"))])];
}
