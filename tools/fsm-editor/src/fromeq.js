// Equations as an entry point (FSM2.4): next-state or excitation equations and output equations back into a document. No DOM.
// Reads the shape equations.js (and the suite's toEquations) gives. The states are the codes reachable from the reset code;
// the suite's fromEquations does the walk. SR equations are first turned into D equations (q+ = S + R'q), because the suite's
// model has no SR (layer 2, until fsm/0.2 is pinned).
import { combinations, fromEquations as modelFromEquations } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { parse, evaluate, fromTable } from "../../shared/src/logic/model/logic/index.mjs";
import { FORMAT, defaultOptions, fromFsm, setSource } from "./doc.js";
import { pinFunctionName } from "./excitation.js";

const valueAt = (fn, row) => {
  const ch = fn.table[parseInt(row, 2)];
  if (ch !== "-") return ch;
  return String(evaluate(parse(fn.minimal?.sop?.[0] ?? fn.sop), Object.fromEntries(fn.variables.map((n, i) => [n, Number(row[i])]))));
};

/** Equations whose reset input resets at 0, as ones where it resets at 1 (what the suite reads): the reset input is the last variable, so each pair of rows changes places. */
function resetHigh(eq) {
  const flip = (f) => { const rows = combinations(f.variables.length), at = rows.map((r) => valueAt(f, r)); return fromTable({ id: f.id, variables: f.variables, table: at.map((_, i) => at[i ^ 1]).join(""), output: f.output, title: f.title }); };
  const { reset_level: _l, ...rest } = eq;
  return { ...rest, next: eq.next.map(flip) };
}

/** SR excitation equations as D equations over the same variables, plus the rows where S and R are both 1. */
function srToD(eq) {
  const byName = Object.fromEntries(eq.next.map((f) => [f.output, f])), conflicts = [];
  const next = eq.bits.map((bit, b) => {
    const S = byName[pinFunctionName("sr", "S", bit)], R = byName[pinFunctionName("sr", "R", bit)];
    if (!S || !R) throw new Error(`no equation for ${!S ? `S_${bit}` : `R_${bit}`}`);
    const vars = S.variables;
    let table = "";
    for (const row of combinations(vars.length)) {
      const q = row[b], s = valueAt(S, row), r = valueAt(R, row);
      if (s === "1" && r === "1") { conflicts.push({ bit, row }); table += "0"; continue; }
      table += s === "1" ? "1" : r === "1" ? "0" : q;
    }
    return { schema: "function/0.1", id: `${eq.fsm}_${bit}_next`, variables: vars, output: `${bit}_next`, table, sop: "", minimal: { sop: [] } };
  });
  return { eq: { ...eq, flipflop: "d", next }, conflicts };
}

/**
 * { doc, report } from equations. `eq` is { fsm, kind, inputs, outputs, bits, flipflop (d|jk|t|sr), reset_code, next, output_functions, codes?, reset_input? }.
 * options: { names: { code: stateName }, id, title }. The document's source becomes "equations", edited.
 * report: { unreachable: [{ code, name }], unreachableText: [sentence], dont_cares, reset_problems, sr_conflicts, flipflop }.
 * Moore and Mealy are as `eq.kind` says; the layout places the states (fsmdiagram).
 */
export function fromEquations(eq, options = {}) {
  if (!eq || !Array.isArray(eq.next) || !Array.isArray(eq.output_functions) || !Array.isArray(eq.bits)) throw new Error("these are not equations of a state machine");
  if (eq.reset_level === "low" && eq.reset_input) eq = resetHigh(eq);
  let use = eq, conflicts = [];
  if (eq.flipflop === "sr") ({ eq: use, conflicts } = srToD(eq));
  if (!["d", "jk", "t"].includes(use.flipflop)) throw new Error(`unknown flip-flop type "${eq.flipflop}"`);
  const { fsm, report } = modelFromEquations(use, options);
  if (eq.flipflop === "sr") delete fsm.flipflop; // SR is not an fsm/0.1 flip-flop
  let doc = fromFsm(fsm);
  doc = { ...doc, machine: { ...doc.machine, ...(options.title ? { title: String(options.title).slice(0, 80) } : {}), options: { ...defaultOptions(), ...(eq.unused === "dontcare" ? { unused: "dontcare" } : {}) } } };
  doc = setSource(doc, "equations", true);
  const sentence = (u) => `The code ${u.code} is not reached from reset${u.name ? ` (it is ${u.name})` : ""}.`;
  return { doc, report: { ...report, flipflop: eq.flipflop, sr_conflicts: conflicts, unreachableText: report.unreachable.map(sentence) } };
}
export { FORMAT };
