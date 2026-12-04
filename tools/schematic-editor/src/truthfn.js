// INT3: the timing pane's truth grid and the one function (groups.function), without a DOM.
// A grid is rows of cells: a heading row of names, then one row per input combination, the first input the most significant bit.

import { fromTable } from "../../shared/src/logic/model/logic/index.mjs";
import { shareVariables } from "../../shared/src/logic/build.js";

/** { functions } (one per output column, after the first `inputs` columns) or { error } saying what is wrong with the grid. */
export function functionsFromRows(rows, inputs) {
  const [head, ...body] = rows, outs = head.length - inputs;
  if (inputs < 1 || outs < 1) return { error: "The table needs at least one input column and one output column." };
  if (body.length !== 2 ** inputs) return { error: `${inputs} inputs need ${2 ** inputs} rows; the table has ${body.length}.` };
  const tables = head.slice(inputs).map(() => "");
  for (const [k, row] of body.entries()) {
    for (let i = 0; i < inputs; i++) if (row[i] !== String((k >> (inputs - 1 - i)) & 1)) return { error: `Row ${k + 1} is out of order: the input columns count 0, 1, 2 ... in binary.` };
    for (let j = 0; j < outs; j++) {
      const v = String(row[inputs + j] ?? "").toUpperCase();
      if (!/^[01X-]$/.test(v)) return { error: `Row ${k + 1}, ${head[inputs + j]}: "${row[inputs + j] ?? ""}" is not 0, 1 or X.` };
      tables[j] += v === "X" ? "-" : v;
    }
  }
  const variables = head.slice(0, inputs);
  return { functions: head.slice(inputs).map((output, j) => fromTable({ id: output, output, variables, table: tables[j] })) };
}

/** The grid (rows of cells) of functions, on their shared inputs; `heading` maps a name to what the heading row shows. */
export function rowsFromFunctions(functions, heading = (name) => name) {
  const list = shareVariables(functions), vars = list[0].variables, n = vars.length;
  const rows = [[...vars, ...list.map((f) => f.output ?? f.id)].map(heading)];
  for (let k = 0; k < 2 ** n; k++) rows.push([...vars.map((_, i) => String((k >> (n - 1 - i)) & 1)), ...list.map((f) => (f.table[k] === "-" ? "X" : f.table[k]))]);
  return rows;
}
