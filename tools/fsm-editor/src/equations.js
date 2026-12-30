// Next-state (excitation) and output equations of a document, for D, JK, T and SR flip-flops. No DOM.
// Same shape as the suite's toEquations (function/0.1 objects), so fromEquations reads it, but built from the document's own
// transition table: a state's don't-care inputs, unspecified rows and (by option) unused codes are don't cares, and SR works.
import { MAX_VARIABLES, combinations, encode } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { fromTable } from "../../shared/src/logic/model/logic/index.mjs";
import { toFsm } from "./doc.js";
import { PINS, excite, pinFunctionName } from "./excitation.js";
import { transitionTable } from "./tabled.js";

/**
 * { fsm, kind, inputs, outputs, reset_input?, reset_level? ("low": the reset input resets at 0), flipflop, encoding, bits, codes, reset_code, unused, next, output_functions }.
 * options: { flipflop: "d"|"jk"|"t"|"sr" (default the machine's, else d), unused: "reset"|"dontcare" (default the machine option) }.
 * Unused state codes: "dontcare" leaves their rows "-"; "reset" sends them to the reset code (outputs stay "-": nobody sees them).
 * Throws a plain sentence when a function would have more than MAX_VARIABLES variables or the machine cannot be tabled.
 */
export function toEquations(doc, options = {}) {
  const m = doc.machine, flipflop = options.flipflop ?? m.flipflop ?? "d", unused = options.unused ?? m.options?.unused ?? "reset";
  const fsm = toFsm(doc), enc = encode(fsm), t = transitionTable(doc), reset = m.reset_input ? [m.reset_input] : [];
  const nextVars = [...enc.bits, ...m.inputs, ...reset], outVars = m.kind === "moore" ? [...enc.bits] : [...enc.bits, ...m.inputs];
  for (const vars of [nextVars, outVars]) if (vars.length > MAX_VARIABLES) throw new Error(`${vars.length} variables (${vars.join(", ")}) is more than an equation file holds (${MAX_VARIABLES}).`);
  const low = reset.length > 0 && m.options?.resetLevel === "low", active = low ? "0" : "1";
  const w = enc.width, k = m.inputs.length, resetCode = enc.codes[m.reset];
  const rowOf = new Map(t.rows.map((r) => [`${r.state}|${r.inputs}`, r]));
  const next = [];
  enc.bits.forEach((bit, b) => {
    for (const pin of PINS[flipflop]) {
      let table = "";
      for (const row of combinations(nextVars.length)) {
        const code = row.slice(0, w), state = enc.stateOf[code], rst = reset.length && row[w + k] === active;
        let toCode;
        if (rst) toCode = resetCode;
        else if (state === undefined) toCode = unused === "reset" ? resetCode : null;
        else toCode = rowOf.get(`${state}|${row.slice(w, w + k)}`).next_code;
        table += toCode === null ? "-" : excite(flipflop, code[b], toCode[b])[pin];
      }
      const name = pinFunctionName(flipflop, pin, bit);
      next.push(fromTable({ id: `${m.id}_${name}`, variables: nextVars, table, output: name, title: `${name} for ${m.id}` }));
    }
  });
  const output_functions = m.outputs.map((name) => {
    let table = "";
    for (const row of combinations(outVars.length)) {
      const state = enc.stateOf[row.slice(0, w)];
      if (state === undefined) { table += "-"; continue; }
      const r = rowOf.get(`${state}|${m.kind === "moore" ? "0".repeat(k) : row.slice(w)}`);
      // A Moore output sits on the state: any row of it has the level, even a don't-care row of an unspecified combination.
      table += m.kind === "moore" ? doc.states.find((s) => s.id === state).outputs[name] : r.outputs[name];
    }
    return fromTable({ id: `${m.id}_${name}`, variables: outVars, table, output: name, title: `${name} for ${m.id}` });
  });
  return {
    fsm: m.id, kind: m.kind, inputs: [...m.inputs], outputs: [...m.outputs], ...(reset.length ? { reset_input: reset[0] } : {}), ...(low ? { reset_level: "low" } : {}),
    flipflop, encoding: enc.type, bits: enc.bits, codes: enc.codes, reset_code: resetCode, unused, next, output_functions,
  };
}

/** One function as text: raw (canonical sum of minterms, don't cares left out) and minimized (don't cares used, first minimal cover). */
export const expressions = (fn) => ({ name: fn.output, variables: fn.variables, raw: fn.sop, minimized: fn.minimal.sop[0], table: fn.table });

/** Every equation as { name, raw, minimized }, next-state (excitation) functions first. */
export const equationTexts = (eq) => [...eq.next, ...eq.output_functions].map((f) => { const e = expressions(f); return { name: e.name, raw: e.raw, minimized: e.minimized }; });
