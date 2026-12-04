// Functions into one circuit (the Workbench's "Build circuit from function"). No DOM. Each output's smallest sum of
// products (AND-OR, or NAND-NAND) or product of sums (OR-AND) is drawn as a logic array (array.js): input rails on
// top, one wide gate per term, one wide gate gathering the terms. Several outputs share their inputs and inverters.

import { parse, fromTable } from "./model/logic/index.mjs";
import { logicArray } from "./array.js";

/** The gate styles a function can be built in: AND-OR from the sum of products, OR-AND from the product of sums, NAND only. */
export const STYLES = ["sop", "pos", "nand"];

/** Every function over the same inputs (the union, in order of first appearance), so one table and one circuit hold them. */
export function shareVariables(functions) {
  const all = [...new Set(functions.flatMap((f) => f.variables))];
  return functions.map((f) => {
    if (f.variables.join(" ") === all.join(" ")) return f;
    let table = "";
    for (let row = 0; row < 1 << all.length; row++) {
      const r = f.variables.reduce((acc, v) => (acc << 1) | ((row >> (all.length - 1 - all.indexOf(v))) & 1), 0);
      table += f.table[r];
    }
    return fromTable({ id: f.id ?? f.output, output: f.output ?? f.id, variables: all, table });
  });
}

/**
 * The terms of a two-level form (an expression), each a list of literals { v, neg } in the order of `variables`:
 * the products of a sum ("sop") or the sums of a product ("pos").
 */
export function termsOf(text, variables, form = "sop") {
  const tree = parse(text), [outer, inner] = form === "pos" ? ["and", "or"] : ["or", "and"];
  const literal = (n) => {
    if (n.t === "var") return { v: n.name, neg: false };
    if (n.t === "not" && n.a.t === "var") return { v: n.a.name, neg: true };
    throw new Error(`${text} is not a two-level form.`);
  };
  return (tree.t === outer ? tree.args : [tree]).map((term) =>
    (term.t === inner ? term.args : [term]).map(literal).sort((a, b) => variables.indexOf(a.v) - variables.indexOf(b.v)));
}

/**
 * The circuit/0.3 object for `functions` (function/0.1 objects), in a gate `style` (STYLES; "sop" when not given).
 * Throws, with the reason, when one cannot be drawn.
 */
export function buildCircuit(functions, { id = "f", title, style = "sop" } = {}) {
  if (!STYLES.includes(style)) throw new Error(`There is no gate style called ${style}.`);
  const shared = shareVariables(functions);
  const variables = shared[0]?.variables ?? [];
  const outputs = shared.map((f) => {
    const full = fromTable({ id: f.id ?? f.output, output: f.output ?? f.id, variables: f.variables, table: f.table });
    const name = full.output ?? full.id;
    if (variables.includes(name)) throw new Error(`the output name ${name} is also a variable; choose another`);
    // A constant output has no gates: its net is tied to a VDD (1) or ground (0) symbol (INT6).
    if (!full.table.includes("1") || !full.table.includes("0")) return { name, constant: full.table.includes("1") ? 1 : 0, terms: [] };
    const form = style === "pos" ? "pos" : "sop";
    return { name, terms: termsOf(full.minimal?.[form]?.[0] ?? full[form], variables, form) };
  });
  const { solder, ...drawn } = logicArray({ variables, outputs, style });
  const circuit = { schema: "circuit/0.3", id };   // 0.3: straight wire legs
  if (title ?? outputs[0]?.name) circuit.title = title ?? outputs[0].name;
  Object.assign(circuit, { grid_cm: 0.25, ...drawn });
  if (solder.length) circuit.annotations = { "schematic-editor": { solder_crossings: solder } };
  return circuit;
}
