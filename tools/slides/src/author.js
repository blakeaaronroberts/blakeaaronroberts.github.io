// S2b: what the Insert pane and Deck settings write, so no syntax has to be typed. No DOM: each returns Markdown or an
// edit { from, to, insert } (see insert.js).
import { classify, linesOf, refOfForm, slideAt } from "./insert.js";
import { fencedFigure } from "../../shared/src/figure-ref.js";

const eolOf = (t) => (t.includes("\r\n") ? "\r\n" : "\n");
const FRONT = /^---[ \t]*\r?\n([\s\S]*?\r?\n)?---[ \t]*(?:\r?\n|$)/;
const quote = (v) => (/^(true|false|[A-Za-z][\w-]*)$/.test(v) ? v : JSON.stringify(v));
const unquote = (v) => {
  if (/^".*"$/.test(v)) { try { return JSON.parse(v); } catch { return v.slice(1, -1); } }
  return /^'.*'$/.test(v) ? v.slice(1, -1).replace(/''/g, "'") : v;
};

/** A front matter value, or "". */
export function frontValue(md, key) {
  const m = new RegExp(`^${key}:[ \\t]*(.*?)[ \\t]*$`, "m").exec(FRONT.exec(md)?.[1] ?? "");
  return m ? unquote(m[1]) : "";
}

/** Set a front matter value; "" or null removes the line. */
export function setFront(md, key, value) {
  const eol = eolOf(md), fm = FRONT.exec(md), v = value == null || value === "" ? null : String(value).replace(/[\r\n]+/g, " ");
  if (!fm) return v === null ? { from: 0, to: 0, insert: "" } : { from: 0, to: 0, insert: `---${eol}${key}: ${quote(v)}${eol}---${eol}${eol}` };
  const start = md.indexOf("\n") + 1, m = new RegExp(`^${key}:[^\\r\\n]*(\\r?\\n)`, "m").exec(fm[1] ?? "");
  if (m) return { from: start + m.index, to: start + m.index + m[0].length, insert: v === null ? "" : `${key}: ${quote(v)}${m[1]}` };
  if (v === null) return { from: 0, to: 0, insert: "" };
  const end = start + (fm[1]?.length ?? 0);
  return { from: end, to: end, insert: `${key}: ${quote(v)}${eol}` };
}

export const columns = (left, right) => `<div>\n\n${left}\n\n</div>\n<div>\n\n${right}\n\n</div>`;

const plain = (s) => String(s).replace(/[[\]\r\n]+/g, " ").trim();
const address = (s) => (/[\s()<>]/.test(s) ? `<${s.replace(/[<>]/g, "")}>` : s);
/**
 * Two pictures side by side, labelled (a) and (b), with one caption under them. A side is a picture file's name,
 * { picture, alt } or { figure, view, output, frame } (a figure block).
 */
export function pair({ a, b, caption = "" }) {
  const cell = (side, mark) => {
    if (side.figure) return `${fencedFigure(refOfForm({ source: side.figure, view: side.view, output: side.output, frame: side.frame ?? "" }))}\n(${mark})`;
    const name = side.picture ?? side;
    return `![w:510 ${plain(side.alt || name.replace(/\.[^.]+$/, "")).replace(/\s+/g, " ")}](${address(name)})\n(${mark})`;
  };
  return columns(cell(a, "a"), cell(b, "b")) + (plain(caption) ? `\n\n##### ${plain(caption)}` : "");
}

export const LANGUAGES = ["sv", "verilog", "vhdl", "c", "cpp", "python", "asm", "bash", "text"];
export function codeBlock({ lang = "", title = "", code = "" }) {
  const body = String(code).replace(/\r\n/g, "\n").replace(/\n+$/, "");
  const fence = "`".repeat(Math.max(3, ...(body.match(/`+/g) ?? []).map((r) => r.length + 1)));
  return `${plain(title) ? `###### ${plain(title)}\n\n` : ""}${fence}${lang}\n${body}\n${fence}`;
}

export const boxed = (tex) => `$$\n\\boxed{${String(tex).trim().replace(/^\$+|\$+$/g, "").trim()}}\n$$`;

const cell = (v) => String(v).replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|").trim();
/** A table (first row is the header) with an optional title above it. */
export function writeTable({ title = "", rows, align = [] }) {
  const rule = { left: ":---", right: "---:", center: ":---:" };
  const line = (r) => `| ${r.map(cell).join(" | ")} |`;
  return `${plain(title) ? `#### ${plain(title)}\n\n` : ""}${[line(rows[0]), line(rows[0].map((_, c) => rule[align[c]] ?? "---")), ...rows.slice(1).map(line)].join("\n")}`;
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
const RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
/** The first table on the caret's slide, with its title: { from, to, title, rows }, or null. */
export function tableAt(md, offset) {
  const s = slideAt(md, offset), L = s.lines, last = Math.min(s.last, L.length - 1);
  for (let i = s.first; i < last; i++) {
    if (s.kind[i] || !L[i].text.includes("|") || !L[i + 1].text.includes("-") || !RULE.test(L[i + 1].text)) continue;
    let end = i + 1;
    while (end < last && L[end + 1].text.includes("|")) end++;
    let head = i - 1;
    while (head > s.first && !L[head].text.trim()) head--;
    const t = head >= s.first ? /^####\s+(.*?)\s*$/.exec(L[head].text) : null;
    const rows = [i, ...Array.from({ length: end - i - 1 }, (_, n) => i + 2 + n)].map((n) => cells(L[n].text));
    const align = cells(L[i + 1].text).map((c) => (c.startsWith(":") ? (c.endsWith(":") ? "center" : "left") : c.endsWith(":") ? "right" : ""));
    return { align, from: L[t ? head : i].at, to: L[end].at + L[end].text.length, title: t?.[1] ?? "", rows: rows.map((r) => rows[0].map((_, c) => r[c] ?? "")) };
  }
  return null;
}

/** The caret slide's bullets: all at once ("-") becomes one at a time ("*"), and back. */
export function toggleReveal(md, offset) {
  const s = slideAt(md, offset), last = Math.min(s.last, s.lines.length - 1);
  if (s.first > last) return { from: 0, to: 0, insert: "" };
  const bullet = /^([ \t]*)([-*+])([ \t])/, mine = s.lines.slice(s.first, last + 1).filter((l, n) => !s.kind[s.first + n] && bullet.test(l.text) && !/^\s*([-*])( *\1){2,}\s*$/.test(l.text));
  if (!mine.length) return { from: 0, to: 0, insert: "" };
  const mark = mine.every((l) => bullet.exec(l.text)[2] === "*") ? "-" : "*";
  const from = mine[0].at, to = mine.at(-1).at + mine.at(-1).len;
  let out = md.slice(from, to);
  for (const l of [...mine].reverse()) { const at = l.at - from + bullet.exec(l.text)[1].length; out = out.slice(0, at) + mark + out.slice(at + 1); }
  return { from, to, insert: out };
}

/** Whether a deck uses the class layouts (so captions are headings that number themselves). */
export function usesClassLayouts(md) {
  const lines = linesOf(md), { kind } = classify(lines);
  return frontValue(md, "theme") === "lecture" || lines.some((l, i) => kind[i] === "" && /^<!--\s*_?class\s*:/.test(l.text.trim()));
}
