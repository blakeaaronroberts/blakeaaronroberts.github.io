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
