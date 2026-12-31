// What the slide canvas does to the Markdown (BUG8). No DOM. The Markdown is the only source: a block is found by the source
// lines its element was rendered from (deck.render with `marks`), and every function here returns the whole new text with
// everything outside its own block or slide unchanged.

import { classify, linesOf } from "./insert.js";

const eolOf = (text) => (text.includes("\r\n") ? "\r\n" : "\n");
const HEADING = /^( {0,3}#{1,6}[ \t]+)(.*?)([ \t]+#+[ \t]*|[ \t]*)$/;
const ITEM = /^([ \t]*(?:[-+*]|\d{1,9}[.)])[ \t]+(?:\[[ xX]\][ \t]+)?)(.*)$/;
const NESTED = /^[ \t]*(?:(?:[-+*]|\d{1,9}[.)])[ \t]|```|~~~|>|#)/;

// ---- inline: Markdown <-> the nodes of an editable block ----

const text = (s) => ({ nodeType: 3, textContent: s });
const element = (nodeName, d, childNodes) => ({ nodeType: 1, nodeName, childNodes, attrs: d ? { "data-d": d } : {}, getAttribute(k) { return this.attrs[k] ?? null; } });
const word = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);
const space = (c) => c === undefined || /\s/.test(c);
const MARKS = [["**", "STRONG"], ["__", "STRONG"], ["~~", "S"], ["*", "EM"], ["_", "EM"]];

/** The index of the closing delimiter for an opening one at `at`, or -1. */
function closer(s, at, d) {
  if (space(s[at + d.length]) || (d[0] === "_" && word(s[at - 1])) || s[at + d.length] === d[0]) return -1;
  for (let i = at + d.length + 1; i <= s.length - d.length; i++) {
    if (s[i] === "\\") { i++; continue; }
    if (s[i] === "`") { const end = s.indexOf("`", i + 1); if (end > 0) { i = end; continue; } }
    if (!s.startsWith(d, i) || space(s[i - 1]) || (d[0] === "_" && word(s[i + d.length]))) continue;
    if (s[i + d.length] === d[0] || s[i - 1] === d[0]) continue;
    return i;
  }
  return -1;
}

/**
 * Inline Markdown as DOM-like nodes: bold, italic, strikethrough and code become elements; everything else (maths, links,
 * pictures, escapes) stays as the characters typed.
 */
export function parseInline(s) {
  const out = [];
  let plain = "", i = 0;
  const flush = () => { if (plain) out.push(text(plain)); plain = ""; };
  // Literal spans, copied whole so the delimiters inside them are not read.
  const literal = /^(\\.|\$[^$\n]+\$|\]\([^)\n]*\)|<[^>\n]*>|https?:\/\/[^\s)]+)/;
  outer: while (i < s.length) {
    const lit = literal.exec(s.slice(i));
    if (lit) { plain += lit[0]; i += lit[0].length; continue; }
    if (s[i] === "`") {
      const run = /^`+/.exec(s.slice(i))[0], end = s.indexOf(run, i + run.length);
      if (run.length === 1 && end > i + 1) { flush(); out.push(element("CODE", "", [text(s.slice(i + 1, end))])); i = end + 1; continue; }
      plain += run; i += run.length; continue;
    }
    for (const [d, name] of MARKS) {
      if (!s.startsWith(d, i)) continue;
      const end = closer(s, i, d);
      if (end < 0) continue;
      flush(); out.push(element(name, d, parseInline(s.slice(i + d.length, end)))); i = end + d.length;
      continue outer;
    }
    const run = /^([*_~])\1*/.exec(s.slice(i))?.[0] ?? s[i];
    plain += run; i += run.length;
  }
  flush();
  return out;
}

const WRAP = { STRONG: "**", B: "**", EM: "*", I: "*", S: "~~", DEL: "~~", STRIKE: "~~" };

/** The Markdown of an editable block's child nodes (ours, or what a browser makes while typing). */
export function fromNodes(nodes, root = true) {
  let out = "";
  const list = [...nodes];
  list.forEach((n, i) => {
    if (n.nodeType === 3) { out += n.textContent.replace(/ /g, " "); return; }
    if (n.nodeType !== 1) return;
    const name = n.nodeName.toUpperCase();
    if (name === "BR") { if (!(root && i === list.length - 1)) out += "\n"; return; }
    const inner = fromNodes(n.childNodes, false);
    if (name === "DIV" || name === "P") { out += (out && !out.endsWith("\n") ? "\n" : "") + inner; return; }
    if (!inner) return;
    if (name === "CODE") { out += inner.includes("`") ? `\`\` ${inner} \`\`` : `\`${inner}\``; return; }
    const d = n.getAttribute?.("data-d") || WRAP[name];
    out += d ? d + inner + d : inner;
  });
  return out;
}

// ---- blocks ----

/**
 * The block rendered from lines start to end (exclusive) as `kind`. { mode: "rich" (edit in place) | "raw" (edit its source),
 * value (LF), from, to (the span `value` replaces), first, last (its lines) }.
 */
export function blockInfo(md, { start, end, kind }) {
  const lines = linesOf(md);
  const first = Math.max(0, Math.min(start, lines.length - 1));
  let last = Math.max(first, Math.min(end, lines.length) - 1);
  while (last > first && !lines[last].text.trim()) last--;
  const from = lines[first].at, to = lines[last].at + lines[last].text.length;
  const raw = { mode: "raw", kind, first, last, from, to, value: md.slice(from, to).replace(/\r\n/g, "\n") };
  let span = null;
  if (kind === "heading") {
    const m = first === last && HEADING.exec(lines[first].text);
    if (m) span = [from + m[1].length, from + m[1].length + m[2].length];
  } else if (kind === "paragraph") {
    const lead = /^[ \t]*/.exec(lines[first].text)[0].length;
    if (!lines[first].text.slice(lead).startsWith("<")) span = [from + lead, to];
  } else if (kind === "item") {
    const m = ITEM.exec(lines[first].text);
    let own = first;   // the item's own lines stop at a blank line or a block inside it
    while (own < last && lines[own + 1].text.trim() && !NESTED.test(lines[own + 1].text)) own++;
    if (m && own === first) span = [from + m[1].length, from + lines[first].text.length];
  }
  if (!span) return raw;
  const value = md.slice(...span).replace(/\r\n/g, "\n");
  if (fromNodes(parseInline(value)) !== value) return raw;
  return { ...raw, mode: "rich", from: span[0], to: span[1], value };
}

/** The text with a block's value replaced; an unchanged value leaves the text byte for byte. */
export function writeBlock(md, block, value) {
  if (value === block.value) return md;
  return md.slice(0, block.from) + value.replace(/\n/g, eolOf(md)) + md.slice(block.to);
}

/** The styles the bar offers a text block. */
export const STYLES = ["text", "h1", "h2", "h3", "h4", "h5", "h6", "bullet", "bullet2", "bullet3", "number"];
const PREFIX = { text: "", h1: "# ", h2: "## ", h3: "### ", h4: "#### ", h5: "##### ", h6: "###### ", bullet: "- ", bullet2: "  - ", bullet3: "    - ", number: "1. " };

/** Which of STYLES a block has now. */
export function styleOf(md, block) {
  const line = linesOf(md)[block.first].text;
  if (block.kind === "heading") return `h${Math.min(6, /#+/.exec(line)?.[0].length ?? 1)}`;
  if (block.kind === "item") {
    if (/^\s*\d/.test(line)) return "number";
    const depth = Math.min(3, 1 + Math.floor(line.search(/\S/) / 2));
    return depth > 1 ? `bullet${depth}` : "bullet";
  }
  return "text";
}

/** Make a one-line rich block a paragraph, a heading or a list item. Other blocks are left as they are. */
export function changeStyle(md, block, style) {
  if (block.mode !== "rich" || block.value.includes("\n") || !(style in PREFIX)) return md;
  const lines = linesOf(md), line = lines[block.first];
  // "*" (one at a time) stays "*"
  const prefix = style.startsWith("bullet") && /^\s*\*\s/.test(line.text) ? PREFIX[style].replace("-", "*") : PREFIX[style];
  return md.slice(0, line.at) + prefix + block.value + md.slice(line.at + line.text.length);
}

/** Delete a block's lines, and the blank line it leaves doubled. */
export function deleteBlock(md, { start, end }) {
  const lines = linesOf(md);
  let last = Math.min(end, lines.length) - 1;
  while (last > start && !lines[last].text.trim()) last--;
  let next = last + 1;
  const blankBefore = start === 0 || !lines[start - 1]?.text.trim();
  if (blankBefore && next < lines.length - 1 && !lines[next].text.trim()) next++;
  return md.slice(0, lines[start].at) + (next < lines.length ? md.slice(lines[next].at) : "");
}

/** The runs of non-blank lines of a slide (a fence or maths block is one run): [{ first, last }]. */
function chunks(md, slide) {
  const lines = linesOf(md), { kind, end } = classify(lines), out = [];
  let math = false, open = null;
  for (let i = slide.first; i <= slide.last && i < lines.length; i++) {
    const t = lines[i].text.trim();
    if (!t && kind[i] !== "fence" && !math) { open = null; continue; }
    if (!open) out.push(open = { first: i, last: i });
    const to = kind[i] === "fence" ? end[i] : i;
    open.last = to; i = to;
    if (kind[i] !== "fence" && (t.match(/\$\$/g)?.length ?? 0) % 2) math = !math;
  }
  return out;
}

const span = (lines, c) => [lines[c.first].at, lines[c.last].at + lines[c.last].text.length];

/** Swap the run of lines holding the block with the one before (dir -1) or after (+1) it on its slide: { text, line }. */
export function moveBlock(md, block, dir) {
  const slide = slidesOf(md).find((s) => block.start >= s.first && block.start <= s.last);
  const list = slide ? chunks(md, slide) : [], at = list.findIndex((c) => block.start >= c.first && block.start <= c.last), to = at + dir;
  if (at < 0 || to < 0 || to >= list.length) return { text: md, line: block.start };
  const lines = linesOf(md), [a, b] = [list[Math.min(at, to)], list[Math.max(at, to)]].map((c) => span(lines, c));
  const out = md.slice(0, a[0]) + md.slice(...b) + md.slice(a[1], b[0]) + md.slice(...a) + md.slice(b[1]);
  const moved = dir < 0 ? list[to].first : list[at].first + (list[to].last - list[at].last);
  return { text: out, line: moved };
}

/** Insert `snippet` as its own block after `after` (a block), or at the end of slide `index`: { text, line (where it starts) }. */
export function insertBlock(md, index, after, snippet) {
  const eol = eolOf(md), slides = slidesOf(md), slide = slides[Math.max(0, Math.min(index, slides.length - 1))];
  const lines = linesOf(md), list = chunks(md, slide);
  const chunk = after ? list.find((c) => after.start >= c.first && after.start <= c.last) : list.at(-1);
  const body = snippet.replace(/\n/g, eol);
  let out, at;
  if (chunk) {
    at = span(lines, chunk)[1];
    out = md.slice(0, at) + eol + eol + body + md.slice(at);
    return { text: out, line: chunk.last + 2 };
  }
  at = slide.start;
  const lead = at && !/\n\r?\n$/.test(md.slice(0, at)) ? eol : "";
  out = md.slice(0, at) + lead + body + eol + (md.slice(at).trim() ? eol : "") + md.slice(at);
  return { text: out, line: linesOf(md.slice(0, at) + lead).length - 1 };
}

// ---- slides ----

/** The slides of a deck: { start, end (offsets of the body, separator lines excluded), first, last (lines) }. */
export function slidesOf(md) {
  const lines = linesOf(md), { kind } = classify(lines);
  const firstBody = kind[0] === "front" ? kind.lastIndexOf("front") + 1 : 0;
  const starts = [firstBody, ...kind.flatMap((k, i) => (k === "sep" ? [i + 1] : []))];
  const ends = [...kind.flatMap((k, i) => (k === "sep" ? [i] : [])), lines.length];
  const at = (i) => (i < lines.length ? lines[i].at : md.length);
  return starts.map((first, n) => ({ first, last: ends[n] - 1, start: at(first), end: at(ends[n]) }));
}

/** The first heading of a slide, else its first line of text, without Markdown marks. */
export function titleOf(md, slide) {
  const body = md.slice(slide.start, slide.end).replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const line = body.find((l) => l.startsWith("#")) ?? body[0] ?? "";
  return line.replace(/^(#{1,6}|[-+*>]|\d+[.)])\s+/, "").replace(/\s+#+$/, "").replace(/[*_`$]/g, "").slice(0, 60);
}

/** A body as its blank lines before, its content, and its blank lines after. */
function parts(body) {
  const lead = /^(?:[ \t]*\r?\n)*/.exec(body)[0], rest = body.slice(lead.length);
  const tail = /(?:\r?\n[ \t]*)*$/.exec(rest)[0];
  return { lead, core: rest.slice(0, rest.length - tail.length), tail };
}

/** Move slide `index` one place back or forward (`dir` -1 or 1). */
export function moveSlide(md, index, dir) {
  const slides = slidesOf(md), to = index + dir;
  if (to < 0 || to >= slides.length || !slides[index]) return { text: md, index };
  const [a, b] = [slides[Math.min(index, to)], slides[Math.max(index, to)]];
  const A = parts(md.slice(a.start, a.end)), B = parts(md.slice(b.start, b.end));
  return { text: md.slice(0, a.start) + A.lead + B.core + A.tail + md.slice(a.end, b.start) + B.lead + A.core + B.tail + md.slice(b.end), index: to };
}

/** A new slide after `index` holding `content`: { text, index }. */
export function newSlide(md, index, content) {
  const eol = eolOf(md), body = content.replace(/\n/g, eol);
  if (!md.trim()) return { text: body + eol, index: 0 };
  const slides = slidesOf(md), at = Math.max(0, Math.min(index, slides.length - 1)), s = slides[at];
  if (at < slides.length - 1) return { text: md.slice(0, s.end) + "---" + eol + eol + body + eol + eol + md.slice(s.end), index: at + 1 };
  const gap = /\r?\n$/.test(md) ? eol : eol + eol;
  return { text: md + gap + "---" + eol + eol + body + eol, index: at + 1 };
}

/** Copy slide `index` after itself. */
export function duplicateSlide(md, index) {
  const s = slidesOf(md)[index];
  return s ? newSlide(md, index, parts(md.slice(s.start, s.end)).core.replace(/\r\n/g, "\n")) : { text: md, index };
}

/** Remove slide `index`. */
export function deleteSlide(md, index) {
  const slides = slidesOf(md), s = slides[index];
  if (!s) return { text: md, index };
  if (slides.length === 1) return { text: md.slice(0, s.start) + md.slice(s.end), index: 0 };
  if (index < slides.length - 1) return { text: md.slice(0, s.start) + (index === 0 ? parts(md.slice(s.start, s.end)).lead : "") + md.slice(slides[index + 1].start).replace(index === 0 ? /^(?:\r?\n)+/ : /^$/, ""), index };
  // the last slide: its separator line and the blank lines before it go too
  const before = md.slice(0, slides[index - 1].end);
  return { text: before.replace(/(\r?\n)(?:[ \t]*\r?\n)*$/, "$1"), index: index - 1 };
}
