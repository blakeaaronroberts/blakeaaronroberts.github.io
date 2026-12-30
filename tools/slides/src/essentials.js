// SL2c essentials per slide, written into the Markdown as Marp local directives and comments. No DOM.
// Colours are theme tokens (`var(--fig-...)`, set by themes/), never literal values.
import { slideAt } from "./insert.js";

/** Colour choices: [label, CSS value]. Only the suite's figure tokens. */
export const TOKENS = [
  ["Paper", "var(--fig-background)"], ["Ink", "var(--fig-ink)"], ["Muted", "var(--fig-muted)"], ["Shade", "var(--fig-shade)"],
  ["Accent", "var(--fig-accent)"], ["High", "var(--fig-high)"], ["Flow", "var(--fig-flow)"], ["Highlight", "var(--fig-highlight)"],
];
export const EMOJI = ["✅", "❌", "⚠️", "💡", "🔧", "⚡", "📈", "📌", "❓", "👉", "⭐", "🔍"];

const eolOf = (t) => (t.includes("\r\n") ? "\r\n" : "\n");
const lineRe = (key) => new RegExp(String.raw`^<!--\s*${key}\s*:\s*(.*?)\s*-->$`);

/** Value of the slide's `<!-- _key: v -->` comment, or null. */
export function directiveAt(text, offset, key) {
  const s = slideAt(text, offset), re = lineRe("_?" + key);
  for (let i = s.first; i <= s.last; i++) { const m = s.kind[i] === "" ? re.exec(s.lines[i].text.trim()) : null; if (m) return m[1]; }
  return null;
}

/** Set (value) or remove (null) `<!-- _key: value -->` in the caret's slide: { from, to, insert }. */
export function setDirective(text, offset, key, value) {
  const s = slideAt(text, offset), re = lineRe("_?" + key), eol = eolOf(text);
  for (let i = s.first; i <= s.last; i++) {
    if (s.kind[i] !== "" || !re.test(s.lines[i].text.trim())) continue;
    const l = s.lines[i];
    return value == null ? { from: l.at, to: Math.min(text.length, l.at + l.len + 1), insert: "" } : { from: l.at, to: l.at + l.text.length, insert: `<!-- _${key}: ${value} -->` };
  }
  if (value == null) return { from: 0, to: 0, insert: "" };
  const at = s.first < s.lines.length ? s.lines[s.first].at : text.length;
  const next = s.first < s.lines.length ? s.lines[s.first].text.trim() : "";
  return { from: at, to: at, insert: `<!-- _${key}: ${value} -->${eol}${next ? "" : eol}` };
}
/** Set this slide's background colour; no value removes it. */
export const setBackground = (t, o, v) => setDirective(t, o, "backgroundColor", v);
/** Set this slide's text colour; no value removes it. */
export const setColor = (t, o, v) => setDirective(t, o, "color", v);

/** Presenter notes: a plain comment (not `key: value`) in the slide. */
const NOTE = /<!--(?!\s*_?[A-Za-z]+\s*:)([\s\S]*?)-->/;
const bounds = (text, offset) => {
  const s = slideAt(text, offset), from = s.first < s.lines.length ? s.lines[s.first].at : text.length;
  const last = Math.min(s.last, s.lines.length - 1), to = last >= 0 && s.last >= s.first ? s.lines[last].at + s.lines[last].len : from;
  return { from, to: Math.max(from, from + text.slice(from, Math.max(from, to)).trimEnd().length) };
};
/** The speaker notes of the slide at `offset`, or "". */
export function notesAt(text, offset) {
  const b = bounds(text, offset), m = NOTE.exec(text.slice(b.from, b.to));
  return m ? m[1].trim() : "";
}
/** Set the slide's notes (empty removes them): { from, to, insert }. New notes go at the end of the slide. */
export function setNotes(text, offset, notes) {
  const b = bounds(text, offset), eol = eolOf(text), m = NOTE.exec(text.slice(b.from, b.to)), body = String(notes).trim().replace(/-->/g, "->");
  if (m) {
    const from = b.from + m.index, to = from + m[0].length;
    return body ? { from, to, insert: `<!--${eol}${body}${eol}-->` } : { from, to, insert: "" };
  }
  return body ? { from: b.to, to: b.to, insert: `${eol}${eol}<!--${eol}${body}${eol}-->` } : { from: b.to, to: b.to, insert: "" };
}

/** Insert an emoji (or any text) at the caret. */
export const insertAt = (offset, s) => ({ from: offset, to: offset, insert: s });

/** Auto-scale: Marp's `<!-- fit -->` shrinks a heading to its slide. Toggles it on the caret slide's first heading. */
export function toggleFit(text, offset) {
  const s = slideAt(text, offset);
  for (let i = s.first; i <= s.last; i++) {
    const l = s.lines[i], m = s.kind[i] === "" ? /^(#{1,6})\s+(<!--\s*fit\s*-->\s*)?/.exec(l.text) : null;
    if (!m) continue;
    return m[2] ? { from: l.at + m[1].length + 1, to: l.at + m[0].length, insert: "" } : { from: l.at + m[0].length, to: l.at + m[0].length, insert: "<!-- fit --> " };
  }
  return { from: 0, to: 0, insert: "" };
}
export const fitAt = (text, offset) => { const s = slideAt(text, offset); return s.lines.slice(s.first, s.last + 1).some((l) => /^#{1,6}\s+<!--\s*fit\s*-->/.test(l.text)); };
