// Bracket and block matching for the Workbench's SystemVerilog view (SV4). Pure text and numbers, no DOM.
//
//   matchAt(text, caret)  -> null | { kind, matched, ranges, partner }
//
// When the caret touches a bracket ( ) [ ] { } or one of the words begin/end, case/casez/casex/endcase, module/endmodule,
// the answer names that token and its partner. `ranges` are the character ranges { start, end } to highlight: the token
// under the caret first, then its partner. `matched` is false when there is no partner (an unmatched bracket or word, or a
// bracket closed by the wrong kind); then `ranges` holds only the token itself and `partner` is null. `kind` is "bracket"
// or "word". `partner` is { start, end } of the other token.
// Comments and strings are skipped by using the tokeniser, so a bracket in either is not a bracket.
// "Touches" means: a token that starts at the caret wins, otherwise a token that ends at the caret; for a word, a caret
// inside it counts too. A selection (not a bare caret) matches nothing.

import { tokenize } from "./svtokens.js";

const OPEN = { "(": ")", "[": "]", "{": "}" }, CLOSE = { ")": "(", "]": "[", "}": "{" };
const WORD_OPEN = { begin: "end", case: "endcase", casez: "endcase", casex: "endcase", module: "endmodule" };
const WORD_FAMILY = { begin: "begin", end: "begin", case: "case", casez: "case", casex: "case", endcase: "case", module: "module", endmodule: "module" };
const WORD_CLOSE = new Set(["end", "endcase", "endmodule"]);

/** The tokens that can pair, each { type, text, start, end, role: "open" | "close", family }. */
function candidates(text) {
  const out = [];
  let at = 0;
  for (const t of tokenize(text)) {
    const start = at; at += t.text.length;
    if (t.type === "punct" && (t.text in OPEN || t.text in CLOSE)) {
      out.push({ text: t.text, start, end: at, kind: "bracket", role: t.text in OPEN ? "open" : "close", family: "bracket" });
    } else if (t.type === "keyword" && t.text in WORD_FAMILY) {
      out.push({ text: t.text, start, end: at, kind: "word", role: WORD_CLOSE.has(t.text) ? "close" : "open", family: WORD_FAMILY[t.text] });
    }
  }
  return out;
}

/** Pairs every candidate it can: Map from candidate index to partner index. The rest are unmatched. */
function pair(list) {
  const partner = new Map(), stacks = new Map();
  list.forEach((c, i) => {
    const stack = stacks.get(c.family) ?? stacks.set(c.family, []).get(c.family);
    if (c.role === "open") { stack.push(i); return; }
    const top = stack[stack.length - 1];
    const fits = top !== undefined && (c.kind === "bracket" ? CLOSE[c.text] === list[top].text : WORD_OPEN[list[top].text] === c.text);
    if (!fits) return;                       // a stray or wrong-kind closer stays unmatched, and leaves the opener open
    stack.pop(); partner.set(i, top); partner.set(top, i);
  });
  return partner;
}

/** The bracket or block word at the caret and its partner, or null. */
export function matchAt(text, caret, end = caret) {
  if (caret !== end) return null;
  const list = candidates(String(text));
  let hit = list.findIndex((c) => c.start === caret);
  if (hit < 0) hit = list.findIndex((c) => c.end === caret);
  if (hit < 0) hit = list.findIndex((c) => c.kind === "word" && c.start < caret && caret < c.end);
  if (hit < 0) return null;
  const me = list[hit], other = pair(list).get(hit);
  const range = (c) => ({ start: c.start, end: c.end });
  if (other === undefined) return { kind: me.kind, matched: false, ranges: [range(me)], partner: null };
  return { kind: me.kind, matched: true, ranges: [range(me), range(list[other])], partner: range(list[other]) };
}
