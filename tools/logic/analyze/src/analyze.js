// L5.2: the analyzer's core. No DOM. Turns what was typed (a circuit, or Boolean expressions) into a verdict and
// truth tables, using the pinned circuit-model library (tools/shared/src/logic/model, tag in its MANIFEST.json):
// analyze/ (C17: verdict and one function per output bit) and logic/ (expressions, tables, minimal forms).
// This file only reshapes their output for display; it computes no logic of its own.

import { circuitToFunctions, MAX_INPUTS } from "../../../shared/src/logic/model/analyze/index.mjs";
import { parse, variablesOf, truthTable, fromTable } from "../../../shared/src/logic/model/logic/index.mjs";
import { compareNames, isVariableName } from "../../../shared/src/logic/model/logic/expr.mjs";
import { formsOf } from "../../../shared/src/logic/forms.js";
import { portLabels } from "../../../shared/src/portlabels.js";
import { readMachine } from "../../../shared/src/logic/machine.js";
import { expressionOfFunction } from "../../../shared/src/logic/handoff.js";
import { S, fill, plural } from "./strings.js";

/**
 * L1.4, L5.5: opened files that are all `function/0.1` (one per file, or an array in a file) as one `output = expression`
 * line each, or `output(inputs) = table` when it has don't cares (an expression cannot hold them); null when any file is something else, so the caller reads the text as a circuit.
 */
export function linesOfFunctionFiles(texts) {
  if (!texts.length) return null;
  const lines = [];
  for (const t of texts) {
    let v;
    try { v = JSON.parse(t); } catch { return null; }
    const list = Array.isArray(v) ? v : [v];
    if (!list.length || !list.every((fn) => fn?.schema === "function/0.1")) return null;
    for (const fn of list) {
      const name = fn.output ?? fn.id;
      lines.push(fn.table?.includes("-") ? `${name}(${fn.variables.join(", ")}) = ${fn.table.replace(/-/g, "X")}` : `${name} = ${expressionOfFunction(fn) ?? "0"}`);
    }
  }
  return lines;
}

/** Most inputs a table holds. The pinned model's limit (the `function` format allows 8 variables); circuit-model raises it, not this tool. */
export const CAP = MAX_INPUTS;

/** The plain message for a circuit that stores state (WB1.1), or null when the analysis has no such reason. */
export function sequentialMessage(r, mode = null) {
  const why = r?.verdict?.reasons?.find((x) => x.kind === "sequential");
  if (!why) return null;
  const type = r.circuit?.elements?.find((e) => e.id === why.element)?.type;
  const named = type ? (S.storage[type] ?? type.replace(/_/g, " ")) : S.storageElement;
  const what = fill(S.storesState, { element: why.element ?? S.anElement, article: /^[aeiou]/i.test(named) ? "an" : "a", named });
  // EMB1.7: in a domain Workbench `mode` is set (the mode the Workbench passes, as figures.js reads it): a next step, not "has no truth table".
  if (mode === "combinational") return S.switchSequential;
  const stores = mode ? `${what}.` : fill(S.noTruthTable, { what });
  return r.machine?.refusal ? `${stores} ${r.machine.refusal}` : stores;
}

/** The plain message for a circuit that is not a state machine, when a state machine is what was asked for (WB1.4). */
export function machineOnlyMessage(r, mode = null) {
  const stores = sequentialMessage(r, mode);
  if (stores) return stores;
  if (mode === "combinational") return null;   // EMB1.7: the State machine part is not drawn in Combinational
  if (mode) return S.addFlipFlop;
  return S.noState;
}

/** What the text is: a circuit (JSON) or lines of `output = expression`. */
export const detect = (text) => (/^\s*[{[]/.test(text) ? "circuit" : "expressions");

const OUTPUT_NAME = /^[A-Za-z][A-Za-z0-9_]*(\[\d+\])?$/;

/** `Y(A, B) = 01X0`: a table, first input the most significant bit, X or - for a don't care. */
const TABLE_LINE = /^([^=(]+?)\s*\(([^)]*)\)\s*=\s*([01Xx\-\s]+)$/;

/** Read a table line's inputs and digits: { variables, table } or { error }. */
function readTable(inputs, digits, cap) {
  const variables = inputs.split(/[\s,]+/).filter(Boolean), table = digits.replace(/\s/g, "").replace(/x/gi, "-");
  if (!variables.length) return { error: S.listInputs };
  const bad = variables.find((v) => !isVariableName(v));
  if (bad) return { error: fill(S.badInput, { name: bad }) };
  if (new Set(variables).size !== variables.length) return { error: S.sameName };
  if (variables.length > cap) return { error: fill(S.tooManyInputs, { n: variables.length, max: cap }) };
  if (table.length !== 1 << variables.length) return { error: plural(S.tableDigits, variables.length, { digits: 1 << variables.length, length: table.length }) };
  return { variables, table };
}

/** The table of `from` written over `to`, which holds every input of `from`. */
function tableOver(table, from, to) {
  const n = to.length, place = from.map((v) => n - 1 - to.indexOf(v));
  return Array.from({ length: 1 << n }, (_, r) => table[place.reduce((k, shift) => k * 2 + ((r >> shift) & 1), 0)]).join("");
}

/** One table per group of functions that share their variables. Rows list each input bit and each output value. */
function groupsOf(functions, names, labels = {}) {
  const groups = new Map();
  for (const fn of functions) {
    const key = fn.variables.join(" ");
    if (!groups.has(key)) groups.set(key, { inputs: fn.variables.map((v) => ({ id: v, shown: labels[v]?.text ?? names?.[v] ?? v, ...(labels[v] ? { tex: labels[v].tex } : {}) })), outputs: [], fns: [] });
    const g = groups.get(key);
    const label = labels[fn.output ?? fn.id];
    g.outputs.push({ id: fn.output ?? fn.id, shown: label?.text ?? names?.[fn.output] ?? fn.output ?? fn.id, ...(label ? { tex: label.tex } : {}) });
    g.fns.push(fn);
  }
  return [...groups.values()].map((g) => {
    const n = g.inputs.length, rows = [];
    for (let r = 0; r < 1 << n; r++) {
      rows.push({ index: r, inputs: g.inputs.map((_, i) => (r >> (n - 1 - i)) & 1), outputs: g.fns.map((fn) => fn.table[r]) });
    }
    const dontCares = g.fns.reduce((sum, fn) => sum + [...fn.table].filter((c) => c === "-").length, 0);
    return { inputs: g.inputs, outputs: g.outputs, rows, dontCares, functions: g.fns, forms: g.fns.map((fn, i) => ({ ...formsOf(fn, g.outputs[i].shown), ...(g.outputs[i].tex ? { tex: g.outputs[i].tex } : {}) })) };
  });
}

// The page shows kind and message; the nets and elements are kept for a host (the load result's detail, W2).
const reasonsText = (reasons) => reasons.map((r) => ({ kind: r.kind, message: r.message, ...(r.nets ? { nets: r.nets } : {}), ...(r.element ? { element: r.element } : {}), ...(r.elements ? { elements: r.elements } : {}) }));

function fromCircuit(text, cap, start) {
  let circuit;
  try { circuit = JSON.parse(text); } catch (e) { return { mode: "circuit", error: fill(S.badJson, { message: e.message }) }; }
  if (!circuit || typeof circuit !== "object" || !Array.isArray(circuit.elements)) return { mode: "circuit", error: S.notCircuit };
  let r;
  try { r = circuitToFunctions(circuit); } catch (e) { return { mode: "circuit", error: fill(S.failed, { message: e.message }) }; }
  const reasons = reasonsText(r.verdict.reasons);
  const undecided = reasons.some((x) => x.kind === "not_simulated");
  const sequential = reasons.some((x) => x.kind === "sequential");
  // Shown by label (outputs by their port, inputs by the port the variable stands for); `names` stays the circuit's own, for code.
  const byPort = portLabels(circuit), member = {};
  for (const [bus, ids] of Object.entries(circuit.groups ?? {})) if (Array.isArray(ids)) ids.forEach((id, i) => { member[`${bus}[${ids.length - 1 - i}]`] = id; });
  const outputs = new Set((r.functions ?? []).map((f) => f.output ?? f.id)), labels = {};
  for (const fn of r.functions ?? []) {
    const id = fn.output ?? fn.id;
    if (byPort[id]) labels[id] = byPort[id];
    for (const v of fn.variables) { const port = member[r.names?.[v]] ?? r.names?.[v] ?? v; if (!outputs.has(v) && byPort[port]) labels[v] = byPort[port]; }
  }
  const groups = r.functions ? groupsOf(r.functions, r.names, labels) : [];
  // WB1.2: a circuit with stored state is read as a state machine (circuit-model's circuitToFsm), or refused with a reason.
  const machine = sequential ? readMachine(circuit, { start }) : null;
  return {
    mode: "circuit", circuit, title: circuit.title ?? circuit.id ?? "", cap,
    verdict: { combinational: r.verdict.combinational, undecided, sequential, stateMachine: !!machine?.verdict.stateMachine, reasons },
    machine,
    groups, functions: r.functions ?? [], names: r.names,
    renames: groups.flatMap((g) => g.inputs).filter((c, i, all) => c.shown !== c.id && all.findIndex((d) => d.id === c.id) === i),
  };
}

function fromExpressions(text, cap) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s*(\/\/|#).*$/, "").trim()).filter(Boolean);
  if (!lines.length) return { mode: "expressions", empty: true };
  const parsed = [];
  for (const [i, line] of lines.entries()) {
    const t = TABLE_LINE.exec(line);
    if (t && OUTPUT_NAME.test(t[1])) {
      const read = readTable(t[2], t[3], cap);
      if (read.error) return { mode: "expressions", error: fill(S.line, { n: i + 1 }) + read.error };
      parsed.push({ name: t[1], ...read });
      continue;
    }
    const m = /^([^=]+?)\s*=\s*(.+)$/.exec(line);
    if (!m) return { mode: "expressions", error: fill(S.line, { n: i + 1 }) + S.writeLine };
    const name = m[1].trim();
    if (!OUTPUT_NAME.test(name)) return { mode: "expressions", error: fill(S.line, { n: i + 1 }) + fill(S.badOutput, { name }) };
    try { parsed.push({ name, text: m[2], expr: parse(m[2]) }); } catch (e) { return { mode: "expressions", error: fill(S.line, { n: i + 1 }) + e.message }; }
  }
  const variables = [...new Set(parsed.flatMap((p) => p.variables ?? variablesOf(p.expr)))].sort(compareNames);
  if (variables.length > cap) return { mode: "expressions", error: fill(S.usesInputs, { n: variables.length, max: cap }) };
  const functions = parsed.map((p) => fromTable({ id: p.name, output: p.name, variables, table: p.table ? tableOver(p.table, p.variables, variables) : truthTable(p.expr, variables), expression: p.text }));
  return {
    mode: "expressions", title: "", cap,
    verdict: { combinational: true, undecided: false, sequential: false, reasons: [], from: "expressions" },
    groups: groupsOf(functions, null), functions, names: {},
  };
}

/** Analyze what was typed. Always returns an object; `error` is a message for the person typing, never a throw. */
export function analyzeText(text, { cap = CAP, start } = {}) {
  if (!String(text).trim()) return { mode: detect(text), empty: true };
  return detect(text) === "circuit" ? fromCircuit(text, cap, start) : fromExpressions(text, cap);
}
