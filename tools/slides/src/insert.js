// Inserting into a deck without typing syntax (M2.5). No DOM: every function takes the Markdown and a caret offset and
// returns an edit { from, to, insert } (replace text[from..to] with `insert`), so the page applies it to the box and a test
// applies it to a string. A figure goes in as the `figure` block of shared/figure-ref.js; a layout as <!-- _layout: id -->.

import { fencedFigure, figureBlocks, writeFigure } from "../../shared/src/figure-ref.js";
import { usesClassLayouts } from "./author.js";

/** The text after an edit. */
export const applyEdit = (text, { from, to, insert }) => text.slice(0, from) + insert + text.slice(to);

const FENCE = /^ {0,3}(```|~~~)/;
const SEPARATOR = /^ {0,3}([-*_])( *\1){2,} *$/;
const LAYOUT_LINE = /^<!--\s*(_?layout)\s*:\s*([^\s>]*)\s*-->$/;

/** The lines of a deck: the text without its line break, and the offset where each starts. */
export function linesOf(text) {
  const out = [];
  let at = 0;
  for (const raw of String(text).split("\n")) { out.push({ at, len: raw.length, text: raw.replace(/\r$/, "") }); at += raw.length + 1; }
  return out;
}

/**
 * What each line is: "front" (front matter), "fence" (a fenced block, fences included), "sep" (a slide break), or "".
 * `end[i]` is the last line of the front matter or fenced block that holds line i.
 */
export function classify(lines) {
  const kind = lines.map(() => ""), end = lines.map((_, i) => i);
  let i = 0;
  if (lines[0]?.text === "---") {
    let j = 1;
    while (j < lines.length && lines[j].text.trimEnd() !== "---") j++;
    if (j < lines.length) { for (let k = 0; k <= j; k++) { kind[k] = "front"; end[k] = j; } i = j + 1; }
  }
  let open = null, from = 0;
  const close = (last) => { for (let k = from; k <= last; k++) end[k] = last; open = null; };
  for (; i < lines.length; i++) {
    const t = lines[i].text, f = FENCE.exec(t);
    if (open) { kind[i] = "fence"; if (f && f[1] === open && t.trim() === open) close(i); continue; }
    if (f) { open = f[1]; from = i; kind[i] = "fence"; continue; }
    // a rule right under a line of text is a heading underline, not a slide break
    const under = i > 0 && lines[i - 1].text.trim() && kind[i - 1] === "" && !SEPARATOR.test(lines[i - 1].text);
    if (SEPARATOR.test(t) && !under) kind[i] = "sep";
  }
  if (open) close(lines.length - 1);
  return { kind, end };
}

const clamp = (text, offset) => Math.max(0, Math.min(Number(offset) || 0, text.length));
/** The number of the line that holds `offset`. */
export const lineAt = (lines, offset) => { let n = 0; while (n + 1 < lines.length && lines[n + 1].at <= offset) n++; return n; };

/** The slide holding the caret: { index (0-based), first, last (its line numbers, breaks excluded), lines, kind }. A caret on a break belongs to the slide above. */
export function slideAt(text, offset) {
  const lines = linesOf(text), { kind } = classify(lines), here = lineAt(lines, clamp(text, offset));
  const starts = [kind[0] === "front" ? kind.lastIndexOf("front") + 1 : 0];
  kind.forEach((k, i) => { if (k === "sep") starts.push(i + 1); });
  const index = starts.filter((s, n) => n > 0 && s <= here).length;
  return { index, first: starts[index], last: (starts[index + 1] ?? lines.length + 1) - 2, lines, kind };
}

/** The `layout` or `_layout` comment line in the caret's slide: { key, id, line, first, lines }; `key` is null when there is none. */
function layoutComment(text, offset) {
  const s = slideAt(text, offset);
  for (let i = s.first; i <= s.last; i++) {
    const m = s.kind[i] === "" ? LAYOUT_LINE.exec(s.lines[i].text.trim()) : null;
    if (m) return { key: m[1], id: m[2], line: s.lines[i], first: s.first, lines: s.lines };
  }
  return { first: s.first, lines: s.lines, key: null };
}

/** The layout named in the caret's slide by a comment, else null. */
export const layoutAt = (text, offset) => layoutComment(text, offset).id || null;

/**
 * Set the caret slide's layout (id), or remove it (id null). An existing comment is changed in place, keeping its key;
 * otherwise `<!-- _layout: id -->` goes at the top of the slide, which applies to that slide alone.
 */
export function setLayout(text, offset, id) {
  const cleared = setClass(text, offset, classAt(text, offset).split(/\s+/).filter((t) => t && !isClassLayout(t)).join(" "), { keepLayout: true });
  const had = classAt(text, offset).split(/\s+/).some(isClassLayout);
  if (!had) return layoutEdit(text, offset, id);
  const next = applyEdit(text, cleared);
  return { from: 0, to: text.length, insert: applyEdit(next, layoutEdit(next, offset, id)) };
}

/** The class layouts of the lecture theme: the ones that stand alone, the two that combine, and the modifiers. */
export const CLASS_SINGLE = ["title", "divider", "equation", "diagram", "example", "question", "summary", "references"];
export const CLASS_LAYOUTS = ["title", "divider", "split", "wide-left", "wide-right", "truth", "out1", "out2", "out3", "out4", "equation", "diagram", "example", "question", "summary", "references", "same"];
const isClassLayout = (t) => CLASS_LAYOUTS.includes(t);

/** The class list after a button is pressed: the token is turned on or off, and what cannot go with it is dropped. */
export function toggleClass(value, token) {
  const have = new Set(String(value).split(/\s+/).filter(Boolean));
  const drop = (...list) => list.forEach((t) => have.delete(t));
  const WIDE = ["wide-left", "wide-right"], OUT = ["out1", "out2", "out3", "out4"];
  if (have.has(token)) {
    have.delete(token);
    if (token === "split") drop(...WIDE);
    if (token === "truth") drop(...OUT);
  } else {
    if (CLASS_SINGLE.includes(token)) drop(...CLASS_SINGLE, "split", "truth", ...WIDE, ...OUT);
    else if (token !== "same") drop(...CLASS_SINGLE);
    if (WIDE.includes(token)) { drop(...WIDE); have.add("split"); }
    if (OUT.includes(token)) { drop(...OUT); have.add("truth"); }
    have.add(token);
  }
  const rank = (t) => { const n = ["split", ...WIDE, "truth", ...OUT].indexOf(t); return CLASS_SINGLE.includes(t) ? -1 : n >= 0 ? n : t === "same" ? 20 : 30; };
  return [...have].sort((a, b) => rank(a) - rank(b)).join(" ");
}

const CLASS_COMMENT = /<!--\s*(_?class)\s*:\s*([^>]*?)\s*-->/g;

/** The `class` or `_class` comment of the caret's slide, on one line or several: { key, value, from, to } or null. */
function classComment(text, offset) {
  const s = slideAt(text, offset);
  if (s.first >= s.lines.length) return null;
  const from = s.lines[s.first].at, lastLine = s.lines[Math.min(s.last, s.lines.length - 1)];
  const part = text.slice(from, lastLine.at + lastLine.len);
  for (const m of part.matchAll(CLASS_COMMENT)) {
    const at = from + m.index;
    if (s.kind[lineAt(s.lines, at)] === "") return { key: m[1], value: m[2], from: at, to: at + m[0].length };
  }
  return null;
}

/** The classes set on the caret's slide by a comment, else "". */
export const classAt = (text, offset) => classComment(text, offset)?.value ?? "";

/** Set the caret slide's class list, or remove the comment (""). A grid `layout` comment is removed with it. */
export function setClass(text, offset, value, { keepLayout = false } = {}) {
  if (value && !keepLayout && layoutComment(text, offset).key) {
    const next = applyEdit(text, layoutEdit(text, offset, null));
    return { from: 0, to: text.length, insert: applyEdit(next, setClass(next, offset, value, { keepLayout: true })) };
  }
  const c = classComment(text, offset), eol = text.includes("\r\n") ? "\r\n" : "\n";
  if (c) {
    if (value) return { from: c.from, to: c.to, insert: `<!-- ${c.key}: ${value} -->` };
    const brk = /^\r?\n/.exec(text.slice(c.to))?.[0].length ?? 0;
    return { from: c.from, to: c.to + brk, insert: "" };
  }
  if (!value) return { from: 0, to: 0, insert: "" };
  const s = slideAt(text, offset);
  const at = s.first < s.lines.length ? s.lines[s.first].at : text.length;
  const next = s.first < s.lines.length ? s.lines[s.first].text.trim() : "";
  return { from: at, to: at, insert: `<!-- _class: ${value} -->${eol}${next ? eol : ""}` };
}

function layoutEdit(text, offset, id) {
  const c = layoutComment(text, offset), eol = text.includes("\r\n") ? "\r\n" : "\n";
  if (c.key) {
    if (id) return { from: c.line.at, to: c.line.at + c.line.text.length, insert: `<!-- ${c.key}: ${id} -->` };
    return { from: c.line.at, to: Math.min(text.length, c.line.at + c.line.len + 1), insert: "" };   // the line and its break
  }
  if (!id) return { from: 0, to: 0, insert: "" };
  const at = c.first < c.lines.length ? c.lines[c.first].at : text.length;
  const next = c.first < c.lines.length ? c.lines[c.first].text.trim() : "";
  return { from: at, to: at, insert: `<!-- _layout: ${id} -->${eol}${next ? eol : ""}` };
}

/** The caption of a figure, from its reference alone: "Fig. 2. K-map of S, full-adder." */
export function captionOf(ref, n, heading = false) {
  const { view, arg } = ref.show;
  const what = { circuit: "Circuit", timing: "Timing diagram", truth: "Truth table", kmap: `K-map of ${arg ?? ""}`.trim(), slide: "Slide view" }[view] ?? view;
  return `${heading ? "##### " : `Fig. ${n}. `}${what}, ${ref.source}${Number.isInteger(ref.frame) ? `, frame ${ref.frame}` : ""}.`;
}

/**
 * Insert a `figure` block for `ref` at the caret: on lines of its own, with a blank line each side. A caret inside a fenced
 * block or the front matter moves to just after it. With `caption`, a caption paragraph follows the block, numbered by the
 * figure blocks above it (later captions are not renumbered).
 */
export function insertFigure(text, offset, ref, { caption = false } = {}) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = linesOf(text), { kind, end } = classify(lines);
  let n = lineAt(lines, clamp(text, offset));
  if (kind[n] === "front" || kind[n] === "fence") n = end[n];
  // after the caret's line, unless that line is empty and outside any block: then at it
  const k = !text.trim() ? 0 : lines[n].text.trim() || kind[n] !== "" ? n + 1 : n;
  const at = k < lines.length ? lines[k].at : text.length;
  const number = figureBlocks(text).filter((b) => b.start < k).length + 1;
  const block = (fencedFigure(ref) + (caption ? `\n\n${captionOf(ref, number, usesClassLayouts(text))}` : "")).replace(/\n/g, eol);
  const before = text.slice(0, at), after = text.slice(at);
  const lead = !before ? "" : /(\r?\n){2}$/.test(before) ? "" : /\n$/.test(before) ? eol : eol + eol;
  const tail = !after ? eol : /^\r?\n/.test(after) ? eol : eol + eol;
  return { from: at, to: at, insert: lead + block + tail };
}

/** The sample deck: a circuit with its caption, the circuit, truth table and K-map together, then maths. It names only the example `full-adder`. */
export const SAMPLE_DECK = `---
marp: true
paginate: true
---

<!-- _layout: caption -->

# Full adder

\`\`\`figure
source: full-adder
show: circuit
\`\`\`

Fig. 1. Circuit, full-adder.

---

<!-- _layout: mix-schematic+truth+kmap-side -->

# Full adder

\`\`\`figure
source: full-adder
show: circuit
\`\`\`

\`\`\`figure
source: full-adder
show: truth
\`\`\`

\`\`\`figure
source: full-adder
show: kmap S
\`\`\`

---

$$S = A \\oplus B \\oplus C_{in}$$

$C_{out} = AB + C_{in}(A \\oplus B)$
`;

/** The reference a form describes: the source name, the view, the output (K-map only) and a frame (empty or a whole number >= 0). */
export function refOfForm({ source, view = "circuit", output = "", frame = "", code = false }) {
  const ref = { source: String(source ?? "").trim(), show: view === "kmap" ? { view, arg: String(output).trim() } : { view } };
  if (String(frame).trim() !== "") ref.frame = Number(frame);
  if (code && (view === "timing" || view === "circuit")) ref.as = "code";   // SL1: the drawing is the default
  return ref;
}

/** SL1: the deck text with every `figure` block that matches `ref` (ignoring its `as`) set to show the code (true) or the drawing (false). */
export function setFigureForm(text, ref, code) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n", lines = String(text).split(/\r?\n/);
  const same = (r) => r && writeFigure({ ...r, as: undefined }) === writeFigure({ ...ref, as: undefined });
  for (const b of [...figureBlocks(text)].reverse()) {
    if (!same(b.ref)) continue;
    const next = { ...b.ref, as: code ? "code" : undefined };
    lines.splice(b.start + 1, b.end - b.start - 1, ...writeFigure(next).split("\n"));
  }
  return lines.join(eol);
}
