// BUG5: a long expression as TeX pieces, each typeset on its own, so the line wraps between them. No DOM.
// A sum splits between its terms and a product between its factors; anything else stays whole (and scrolls).

import { toLatex } from "./model/logic/index.mjs";

/** The pieces of `lhs = tree`. `render` writes a tree as TeX (toLatex, or one using a host's display names). */
export function pieces(tree, lhs, render = toLatex) {
  const paren = (a, wrap) => (wrap ? `\\left(${render(a)}\\right)` : render(a));
  let out;
  if (tree.t === "or") out = tree.args.map((a, i) => (i ? "{} + " : "") + paren(a, a.t === "or" || a.t === "xor"));
  else if (tree.t === "and" && !tree.args.some((a) => a.t === "const")) out = tree.args.map((a) => paren(a, a.t === "and" || a.t === "or" || a.t === "xor"));
  else out = [render(tree)];
  if (lhs) out[0] = `${lhs} = ${out[0]}`;
  return out;
}

/**
 * A long TeX string as pieces that each typeset on their own, so the line can wrap between them: before a top-level "+" or
 * "\left(" group, and after a top-level comma (row lists). Short strings stay whole.
 */
export function splitLatex(latex, max = 60) {
  if (latex.length <= max) return [latex];
  const out = [];
  let depth = 0, from = 0;
  const cut = (at) => { if (latex.slice(from, at).trim()) { out.push(latex.slice(from, at).trim()); from = at; } };
  for (const m of latex.matchAll(/\\left\b|\\right\b|\\.|[{}+,]/g)) {
    const t = m[0];
    if (t === "\\left") { if (depth === 0 && !/[=+]\s*$/.test(latex.slice(0, m.index))) cut(m.index); depth++; }
    else if (t === "{") depth++;
    else if (t === "\\right" || t === "}") depth--;
    else if (depth === 0 && t === "+") cut(m.index);
    else if (depth === 0 && t === ",") cut(m.index + 1);
  }
  out.push(latex.slice(from).trim());
  return out.map((p) => (p.startsWith("+") ? `{}${p}` : p));
}
