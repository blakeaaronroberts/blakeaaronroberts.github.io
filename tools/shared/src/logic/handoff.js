// L1.4: a function as an expression, and as a circuit. No DOM.

import { toCircuit, parse } from "./model/logic/index.mjs";

/** The expression a function file stands for: the one it was written as, else its cheapest listed minimal sum of products, else its canonical SOP. */
export const expressionOfFunction = (fn) => fn.expression ?? fn.minimal?.sop?.[0] ?? fn.sop ?? null;

/** A circuit/0.2 as text for `expression` over `variables`, or { error }. */
export function circuitFor(expression, { id = "f", output = "F", variables, title } = {}) {
  try {
    const c = toCircuit(parse(expression), { id, title: title ?? `${output}`, output, variables });
    return { text: JSON.stringify(c, null, 2) + "\n" };
  } catch (e) { return { error: e.message }; }
}
