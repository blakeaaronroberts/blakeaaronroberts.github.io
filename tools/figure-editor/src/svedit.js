// Auto-closing brackets and quotes for the Workbench's SystemVerilog view (SV5). Pure text and numbers, no DOM.
//
//   typed(text, start, end, ch)  -> null | edit     what typing the single character `ch` over the selection does
//   backspaced(text, start, end) -> null | edit     what Backspace does at a bare caret
//
// An edit is { from, to, insert, selStart, selEnd }: replace text[from, to) with `insert`, then select
// [selStart, selEnd] in the new text. `null` means "do nothing special": the browser's own typing applies.
// Brackets are ( [ { and the quote is ". The apostrophe is never a quote in SystemVerilog (4'b1010, int'(x), '{...}).
//
//   opener   inserts the pair with the caret between, but only when the next character is the end of the text,
//            a space, or one of ) ] } ; , (so it never splits a word or doubles up inside an expression);
//   selection  an opener or quote wraps the selected text and keeps it selected;
//   closer   typed where the same closer is next steps over it (no text change);
//   Backspace between an empty pair deletes both.
// Inside a comment or a string nothing happens (except stepping over the closing quote of a string), found with the
// tokeniser, so a bracket in a comment is only text.

import { tokenize } from "./svtokens.js";

const PAIRS = { "(": ")", "[": "]", "{": "}", '"': '"' };
const CLOSERS = new Set([")", "]", "}"]);
const BOUNDARY = /^(?:$|[\s)\]};,])/;

/** The tokens with their offsets: { type, text, start, end }. */
function located(text) {
  let at = 0;
  return tokenize(text).map((t) => { const start = at; at += t.text.length; return { ...t, start, end: at }; });
}
/** True when a string token ends with its own closing quote (not an escaped one). */
const closedString = (s) => {
  if (s.length < 2 || !s.endsWith('"')) return false;
  let slashes = 0;
  for (let i = s.length - 2; i > 0 && s[i] === "\\"; i--) slashes++;
  return slashes % 2 === 0;
};
/** Is the insertion point `p` (between two characters) inside a comment or a string? */
function inside(tokens, p) {
  for (const t of tokens) {
    if (t.type !== "comment" && t.type !== "string") continue;
    if (t.start < p && p < t.end) return true;
    if (p === t.end) {
      if (t.type === "string") return !closedString(t.text);
      return t.text.startsWith("//") || !t.text.endsWith("*/") || t.text === "/*/";
    }
  }
  return false;
}
/** The token holding the character at index i. */
const holding = (tokens, i) => tokens.find((t) => t.start <= i && i < t.end);

/** The edit for typing `ch` over a selection, or null to let the browser do it. */
export function typed(text, start, end, ch) {
  text = String(text);
  if (typeof ch !== "string" || ch.length !== 1 || start > end) return null;
  const tokens = located(text), step = (p) => ({ from: p, to: p, insert: "", selStart: p + 1, selEnd: p + 1 });
  if (start === end && text[start] === ch && (CLOSERS.has(ch) || ch === '"')) {
    const t = holding(tokens, start);
    if (CLOSERS.has(ch) && t?.type === "punct") return step(start);
    if (ch === '"' && t?.type === "string" && t.end === start + 1 && t.start < start && closedString(t.text)) return step(start);
  }
  if (!(ch in PAIRS) || inside(tokens, start)) return null;
  if (start !== end) {
    if (inside(tokens, end)) return null;
    const chosen = text.slice(start, end);
    return { from: start, to: end, insert: ch + chosen + PAIRS[ch], selStart: start + 1, selEnd: start + 1 + chosen.length };
  }
  if (!BOUNDARY.test(text.slice(start, start + 1))) return null;
  return { from: start, to: start, insert: ch + PAIRS[ch], selStart: start + 1, selEnd: start + 1 };
}

/** The edit for Backspace, or null to let the browser do it. */
export function backspaced(text, start, end) {
  text = String(text);
  if (start !== end || start < 1) return null;
  const open = text[start - 1];
  if (!(open in PAIRS) || text[start] !== PAIRS[open]) return null;
  const tokens = located(text), a = holding(tokens, start - 1), b = holding(tokens, start);
  const ok = open === '"' ? a === b && a?.type === "string" && a.text === '""' : a?.type === "punct" && b?.type === "punct";
  return ok ? { from: start - 1, to: start + 1, insert: "", selStart: start - 1, selEnd: start - 1 } : null;
}
