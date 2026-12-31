// L1.1: truth table generator, core. No DOM. Two ways in: expressions (one `name = expression` per line) or rows entered by hand.
// All logic comes from the pinned library in ./model/ (no second pin, no new minimiser); this file reshapes it.
//
// State: { variables: ["A","B"], outputs: [{ name: "F", table: "0110", expression?: "A ^ B" }] }
// `table` has one character per row, "0", "1" or "-" (don't care); row r gives variables[0] the most significant bit.

import { S, fill, plural as many } from "./strings.js";
import { parse, variablesOf, truthTable, fromTable, checkFunction, sigma, pi } from "./model/logic/index.mjs";
import { compareNames, isVariableName } from "./model/logic/expr.mjs";
import { MAX_INPUTS } from "./model/analyze/index.mjs";
import { shownName, texOfName } from "./forms.js";

/** Most inputs a table holds: the pinned model's limit. circuit-model raises it, not this tool. */
export const CAP = MAX_INPUTS;

const OUTPUT_NAME = /^[A-Za-z][A-Za-z0-9_]*$/;
const rowsOf = (n) => 1 << n;

/** "A, B C" or "A B C" to ["A","B","C"]. Returns { variables } or { error }. */
export function parseVariableList(text) {
  const names = String(text).split(/[\s,;]+/).filter(Boolean);
  if (!names.length) return { error: S.table.nameOne };
  for (const n of names) if (!isVariableName(n)) return { error: fill(S.table.badInput, { name: n }) };
  if (new Set(names).size !== names.length) return { error: S.table.sameInput };
  if (names.length > CAP) return { error: fill(S.table.tooMany, { n: names.length, max: CAP }) };
  return { variables: names };
}

/**
 * Expressions, one per line as  name = expression . A bare expression is named F (F1, F2 ... when there are several).
 * `variables` (optional) fixes the input order and lets an input appear that no expression uses.
 */
export function fromExpressions(text, { variables } = {}) {
  const lines = String(text).split(/\r?\n/).map((l) => l.replace(/\s*(\/\/|#).*$/, "").trim()).filter(Boolean);
  if (!lines.length) return { empty: true };
  const parsed = [];
  for (const [i, line] of lines.entries()) {
    const m = /^([^=]+?)\s*=\s*(.+)$/.exec(line);
    const name = m ? m[1].trim() : null;
    const body = m ? m[2] : line;
    if (m && !OUTPUT_NAME.test(name)) return { error: fill(S.table.line, { n: i + 1 }) + fill(S.table.badOutput, { name }) };
    try { parsed.push({ name, text: body, expr: parse(body) }); } catch (e) { return { error: fill(S.table.line, { n: i + 1 }) + e.message }; }
  }
  let vars = [...new Set(parsed.flatMap((p) => variablesOf(p.expr)))].sort(compareNames);
  if (variables) {
    const missing = vars.filter((v) => !variables.includes(v));
    if (missing.length) return { error: fill(S.table.missing, { names: missing.join(", ") }) };
    vars = variables;
  }
  if (vars.length === 0) vars = ["A"];   // constants only: a one-input table, so there is a row to show
  if (vars.length > CAP) return { error: fill(S.table.uses, { n: vars.length, max: CAP }) };
  const bare = parsed.filter((p) => !p.name).length;
  let k = 0;
  const outputs = parsed.map((p) => ({ name: p.name ?? (bare === 1 ? "F" : `F${++k}`), table: truthTable(p.expr, vars), expression: p.text }));
  const names = outputs.map((o) => o.name);
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) return { error: fill(S.table.sameLine, { name: dup }) };
  return { state: { variables: vars, outputs } };
}

/**
 * INT5: the functions written as expressions (`F = A&B | ~C`, one per line or separated by `;`): { functions } (function/0.1 objects
 * sharing their inputs), { empty: true } for no text, or { error } saying what is wrong. `schema` (optional) is checked too.
 */
export function functionsFromExpressions(text, schema) {
  const r = fromExpressions(String(text).replace(/;/g, "\n"));
  if (r.empty) return { empty: true };
  if (r.error) return { error: r.error };
  try { return { functions: toFunctions(r.state, schema) }; } catch (e) { return { error: e.message }; }
}

/** A blank table (every row 0) for hand entry. */
export function blank(variables, outputNames = ["F"]) {
  return { variables, outputs: outputNames.map((name) => ({ name, table: "0".repeat(rowsOf(variables.length)) })) };
}

/** Next value of a cell when clicked: 0, then 1, then a don't care, then 0 again. */
export const nextCell = (ch) => (ch === "0" ? "1" : ch === "1" ? "-" : "0");

/** The state with one cell changed. The expression the column came from no longer describes it, so it is dropped. */
export function setCell(state, output, row, ch) {
  const outputs = state.outputs.map((o, i) => (i === output ? { name: o.name, table: o.table.slice(0, row) + ch + o.table.slice(row + 1) } : o));
  return { ...state, outputs };
}

/** An output with its expression in the new input names (by place). An expression that no longer gives the table is dropped. */
function renamedOutput(out, from, to) {
  if (!out.expression) return out;
  const { expression, ...bare } = out;
  const text = expression.replace(/[A-Za-z][0-9]*/g, (name) => to[from.indexOf(name)] ?? name);
  try { return truthTable(parse(text), to) === out.table ? { ...bare, expression: text } : bare; } catch { return bare; }
}

/** Change the inputs. The same count keeps every column (the inputs are only renamed); another count starts the columns over at 0. */
export function setVariables(state, variables) {
  if (variables.length === state.variables.length) return { ...state, variables, outputs: state.outputs.map((out) => renamedOutput(out, state.variables, variables)) };
  return blank(variables, state.outputs.map((o) => o.name));
}

/**
 * For a names field that acts while it is being typed. Returns (state, change) => change(base): base is the table as it
 * was before the typing started, so a half-typed list loses no cells. Any other edit makes a new state, which becomes the base.
 */
export function retyping() {
  let base, last;
  return (state, change) => {
    if (state !== last) base = state;
    return (last = change(base));
  };
}

/** Rename the outputs (a list of names, one per column; blank names get F, F1 ...). Returns { state } or { error }. */
export function setOutputNames(state, names) {
  if (names.length !== state.outputs.length) return { error: S.table.names };
  for (const n of names) if (!OUTPUT_NAME.test(n)) return { error: fill(S.table.badOutput, { name: n }) };
  if (new Set(names).size !== names.length) return { error: S.table.sameOutput };
  return { state: { ...state, outputs: state.outputs.map((o, i) => ({ ...o, name: names[i] })) } };
}

/** Add an output column. */
export function addOutput(state, name) {
  const used = new Set(state.outputs.map((o) => o.name));
  let n = state.outputs.length, pick = name;
  while (!pick || used.has(pick)) pick = `F${n++}`;
  return { ...state, outputs: [...state.outputs, { name: pick, table: "0".repeat(rowsOf(state.variables.length)) }] };
}
/** Remove output i. The last one stays. */
export const removeOutput = (state, i) => (state.outputs.length < 2 ? state : { ...state, outputs: state.outputs.filter((_, k) => k !== i) });

/** One more input, the least significant (`name`, else the first free letter). Every row is kept: no output depends on it yet. */
export function addInput(state, name) {
  if (state.variables.length >= CAP) return state;
  const used = new Set([...state.variables, ...state.outputs.map((o) => o.name)]);
  const pick = name || [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((l) => !used.has(l));
  const twice = (t) => [...t].map((c) => c + c).join("");
  return { ...state, variables: [...state.variables, pick], outputs: state.outputs.map((o) => ({ name: o.name, table: twice(o.table) })) };
}

/** Without the last input: the rows where it is 0 are kept. One input always stays. */
export function removeInput(state) {
  if (state.variables.length < 2) return state;
  const half = (t) => [...t].filter((_, r) => r % 2 === 0).join("");
  return { ...state, variables: state.variables.slice(0, -1), outputs: state.outputs.map((o) => ({ name: o.name, table: half(o.table) })) };
}

/** The table a person starts from when there is none yet: F of A and B, every row 0, as function/0.1 objects. */
export const starterFunctions = (schema) => toFunctions(blank(["A", "B"], ["F"]), schema);

/**
 * The id behind a name shown with a host's display names ({ id: { text } }). Several ids can share a text (a port and
 * the variable a function calls it): one in `current` (the table's own ids) wins, then one that is a variable name.
 */
export function idOfShown(names, shown, current = []) {
  const ids = Object.keys(names ?? {}).filter((id) => names[id]?.text === shown);
  return ids.find((id) => current.includes(id)) ?? ids.find((id) => !parseVariableList(id).error) ?? ids[0] ?? shown;
}

const cellsOf = (line) => {
  if (line.includes("|")) return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  return (line.includes("\t") ? line.split("\t") : line.includes(",") ? line.split(",") : line.trim().split(/\s+/)).map((c) => c.trim());
};

/**
 * A table pasted as CSV, tab-separated, Markdown or spaced text: a heading row of names, then one row per input
 * combination (in any order). The inputs are the first n columns, where the table has 2^n rows; the rest are outputs.
 * `idOf` turns a heading name into an id (a host's display name back to its signal). Returns { state } or { error }.
 */
export function fromPasted(text, idOf = (name) => name) {
  const rows = String(text ?? "").split(/\r?\n/).filter((l) => l.trim()).map(cellsOf)
    .filter((cells) => !cells.every((c) => /^:?-+:?$/.test(c)));   // a Markdown rule line
  if (!rows.length) return { error: S.table.paste };
  const [shownHead, ...data] = rows;
  const head = shownHead.map(idOf);
  if (head.every((c) => /^[01xX-]$/.test(c))) return { error: S.table.heading };
  const n = Math.log2(data.length);
  if (!Number.isInteger(n) || n < 1) return { error: many(S.table.rowCount, data.length) };
  if (n >= head.length) return { error: fill(S.table.noColumn, { rows: data.length, inputs: n }) };
  const v = parseVariableList(head.slice(0, n).join(" "));
  if (v.error) return v;
  const names = head.slice(n);
  for (const name of names) if (!OUTPUT_NAME.test(name)) return { error: fill(S.table.badOutput, { name }) };
  if (new Set(head).size !== head.length) return { error: S.table.sameColumn };
  const tables = names.map(() => Array(data.length).fill(null));
  for (const [i, cells] of data.entries()) {
    if (cells.length !== head.length) return { error: fill(S.table.width, { row: i + 1, n: cells.length, head: head.length }) };
    const bits = cells.slice(0, n);
    const bad = bits.find((c) => c !== "0" && c !== "1");
    if (bad !== undefined) return { error: fill(S.table.bit, { row: i + 1, bad }) };
    const r = parseInt(bits.join(""), 2);
    if (tables[0][r] !== null) return { error: fill(S.table.twice, { bits: bits.join(" "), row: i + 1 }) };
    for (const [k, c] of cells.slice(n).entries()) {
      if (!/^[01xX-]$/.test(c)) return { error: fill(S.table.value, { row: i + 1, value: c }) };
      tables[k][r] = /[xX-]/.test(c) ? "-" : c;
    }
  }
  return { state: { variables: v.variables, outputs: names.map((name, k) => ({ name, table: tables[k].join("") })) } };
}
const plural = (k, one, many) => `${k} ${k === 1 ? one : many}`;

/** The rows of the table as the page and export.js use them. */
export function groupOf(state) {
  const n = state.variables.length, rows = [];
  for (let r = 0; r < rowsOf(n); r++) rows.push({ index: r, inputs: state.variables.map((_, i) => (r >> (n - 1 - i)) & 1), outputs: state.outputs.map((o) => o.table[r]) });
  return {
    inputs: state.variables.map((v) => ({ id: v, shown: shownName(state.names, v), tex: texOfName(state.names, v) })),
    outputs: state.outputs.map((o) => ({ id: o.name, shown: shownName(state.names, o.name), tex: texOfName(state.names, o.name) })),
    rows, dontCares: state.outputs.reduce((s, o) => s + [...o.table].filter((c) => c === "-").length, 0),
  };
}

/** The minterm and maxterm lists of each output, as text: "Σm(1, 2)", "ΠM(0, 3)". */
export const listsOf = (state) => state.outputs.map((o) => ({ name: o.name, sigma: sigma(o.table), pi: pi(o.table) }));

/** One `function/0.1` per output (the format every logic tool reads). Each is checked against the schema before it is returned. */
export function toFunctions(state, schema) {
  return state.outputs.map((o) => {
    const fn = fromTable({ id: o.name, output: o.name, variables: state.variables, table: o.table, expression: o.expression });
    if (schema) {
      const problems = checkFunction(schema, fn);
      if (problems.length) throw new Error(`${o.name}: ${problems.join("; ")}`);
    }
    return fn;
  });
}

/** Read function files (parsed JSON). All must share their inputs. Returns { state } or { error }. */
export function fromFunctions(list, schema) {
  if (!list.length) return { error: S.table.noFile };
  const outputs = [];
  for (const [i, fn] of list.entries()) {
    const label = list.length > 1 ? fill(S.table.file, { n: i + 1 }) : "";
    if (!fn || typeof fn !== "object") return { error: fill(S.table.notFunction, { label }) };
    const problems = checkFunction(schema, fn);
    if (problems.length) return { error: `${label}${problems[0]}${problems.length > 1 ? fill(S.table.more, { n: problems.length - 1 }) : ""}` };
    if (i > 0 && fn.variables.join(" ") !== list[0].variables.join(" ")) return { error: fill(S.table.differ, { label, these: fn.variables.join(", "), first: list[0].variables.join(", ") }) };
    outputs.push({ name: fn.output ?? fn.id, table: fn.table, ...(fn.expression ? { expression: fn.expression } : {}) });
  }
  const names = outputs.map((o) => o.name);
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) return { error: fill(S.table.sameFile, { name: dup }) };
  return { state: { variables: list[0].variables.slice(), outputs } };
}

/** A cell as people see it: a don't care is stored as "-" (the function format) and shown as X. */
export const shownCell = (c) => (c === "-" ? "X" : c);

/** The LaTeX tabular, one column per input and output; a don't care is X. */
export function latexTable(state) {
  const g = groupOf(state);
  const head = [...g.inputs, ...g.outputs].map((c) => `$${c.tex}$`).join(" & ");
  const rows = g.rows.map((r) => [...r.inputs, ...r.outputs.map(shownCell)].join(" & ") + " \\\\");
  return [`\\begin{tabular}{${"c".repeat(g.inputs.length)}|${"c".repeat(g.outputs.length)}}`, "\\hline", `${head} \\\\`, "\\hline", ...rows, "\\hline", "\\end{tabular}"].join("\n") + "\n";
}

/** CSV; a don't care is X. */
export function csvTable(state) {
  const g = groupOf(state);
  return [[...g.inputs, ...g.outputs].map((c) => c.shown).join(","), ...g.rows.map((r) => [...r.inputs, ...r.outputs.map(shownCell)].join(","))].join("\n") + "\n";
}

/** Markdown table, one column per input and per output. A don't care is shown as X. */
export function markdownTable(state) {
  const g = groupOf(state);
  const heads = [...g.inputs.map((c) => c.shown), ...g.outputs.map((c) => c.shown)];
  const cell = shownCell;
  return [`| ${heads.join(" | ")} |`, `|${heads.map(() => ":-:").join("|")}|`, ...g.rows.map((r) => `| ${[...r.inputs, ...r.outputs.map(cell)].join(" | ")} |`)].join("\n") + "\n";
}
