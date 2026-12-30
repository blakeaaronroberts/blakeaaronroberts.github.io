// SL2d2: free-position boxes. Saved as one inline-HTML div per line, so plain Marp CLI draws them too. No DOM.
// <div class="sbox" style="position:absolute;left:40px;top:60px;width:300px;height:120px">text</div>
// The text is escaped (& < >) so nothing active can be written; deck.js's sanitiser still runs on render and is not widened.

import { classify, lineAt, linesOf } from "./insert.js";

const BOX = /<div class="sbox" style="position:absolute;left:(-?\d+)px;top:(-?\d+)px;width:(\d+)px;height:(\d+)px">([^\n]*?)<\/div>/g;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unesc = (s) => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const r = (n) => Math.round(Number(n) || 0);
export const MIN_BOX = 20;

/** The div for a box { x, y, w, h, text }. Size has a floor of MIN_BOX; newlines in text become spaces. */
export function boxHtml({ x = 0, y = 0, w = 200, h = 80, text = "Text" }) {
  const t = esc(String(text).replace(/\s*\r?\n\s*/g, " "));
  return `<div class="sbox" style="position:absolute;left:${r(x)}px;top:${r(y)}px;width:${Math.max(MIN_BOX, r(w))}px;height:${Math.max(MIN_BOX, r(h))}px">${t}</div>`;
}

// Fenced code is shown, not drawn: blank it (same length) so box indexes match the .sbox elements on the slide.
const FENCE = /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1[`~]*[ \t]*\r?$|(?![\s\S]))/gm;
const unfenced = (text) => text.replace(FENCE, (m) => m.replace(/[^\n]/g, " "));

/** Every box between from and to: [{ from, to, x, y, w, h, text }], offsets into text. */
export function findBoxes(text, from = 0, to = text.length) {
  const seg = unfenced(text).slice(from, to), out = [];
  for (const m of seg.matchAll(BOX)) out.push({ from: from + m.index, to: from + m.index + m[0].length, x: +m[1], y: +m[2], w: +m[3], h: +m[4], text: unesc(m[5]) });
  return out;
}

/** Text with a new box on its own line at `offset` (moved to the end of that line, or of the front matter or fenced block holding it). Returns { text, from, to } of the box. */
export function addBox(text, offset, box = {}) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = linesOf(text), { kind, end } = classify(lines);
  let n = lineAt(lines, offset);
  if (kind[n] === "front" || kind[n] === "fence") n = end[n];
  const at = lines[n + 1]?.at ?? text.length;
  const prefix = at > 0 && text[at - 1] !== "\n" ? eol : "", html = boxHtml(box), ins = prefix + html + eol;
  return { text: text.slice(0, at) + ins + text.slice(at), from: at + prefix.length, to: at + prefix.length + html.length };
}

/** Replace the box at index i (of findBoxes(text, from, to)) with changes { x, y, w, h, text }. Same text if no such box. */
export function setBox(text, from, to, i, change) {
  const b = findBoxes(text, from, to)[i];
  if (!b) return text;
  return text.slice(0, b.from) + boxHtml({ ...b, ...change }) + text.slice(b.to);
}

/** Text without the box at index i, and its line if that leaves it empty. */
export function deleteBox(text, from, to, i) {
  const b = findBoxes(text, from, to)[i];
  if (!b) return text;
  let a = b.from, e = b.to;
  if ((a === 0 || text[a - 1] === "\n") && (text[e] === "\n" || text[e] === "\r")) e += text[e] === "\r" && text[e + 1] === "\n" ? 2 : 1;
  return text.slice(0, a) + text.slice(e);
}

/** Box after a handle drag. corner: "se" | "sw" | "ne" | "nw"; dx, dy slide px; edges opposite the corner stay put. mode "move" shifts only. */
export function dragBox(b, corner, dx, dy) {
  if (corner === "move") return { x: b.x + dx, y: b.y + dy };
  const e = corner.includes("e"), s = corner.includes("s");
  const w = Math.max(MIN_BOX, b.w + (e ? dx : -dx)), h = Math.max(MIN_BOX, b.h + (s ? dy : -dy));
  return { w, h, x: e ? b.x : b.x + b.w - w, y: s ? b.y : b.y + b.h - h };
}
