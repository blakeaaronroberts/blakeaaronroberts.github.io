// A machine run on an input sequence, and the data for its timing diagram (FSM2.6). No DOM.
// Cycle k: the machine is in state_k, sees inputs_k (outputs follow at once for Mealy, from the state for Moore), and the edge
// takes it to next_k. A reset input at its active level sends the next state to the reset state (taken at the edge, also when the option says asynchronous).
import { dontCareCovers } from "./doc.js";
import { transitionTable } from "./tabled.js";

/** The longest input sequence that is run. */
export const MAX_CYCLES = 256;

/**
 * Text to cycles: [{ input: "0"|"1", ... }]. Cycles are separated by spaces, commas, semicolons or lines; each is one 0 or 1 per
 * input, in the machine's input order, then the reset input when there is one ("10 01" for inputs A, B). With a single signal,
 * "1011" is four cycles. Throws a plain sentence on anything else.
 */
export function parseSequence(text, inputs, resetInput = null) {
  const names = [...inputs, ...(resetInput ? [resetInput] : [])];
  const tokens = String(text ?? "").split(/[\s,;]+/).filter(Boolean);
  if (!tokens.length) return [];
  if (!names.length) throw new Error("The machine has no inputs, so there is no sequence to give.");
  const cycles = [];
  for (const t of tokens) {
    if (/[^01]/.test(t)) throw new Error(`"${t}" is not made of 0s and 1s.`);
    const parts = names.length === 1 ? [...t] : [t];
    for (const p of parts) {
      if (p.length !== names.length) throw new Error(`"${p}" has ${p.length} values; the machine has ${names.length} input${names.length === 1 ? "" : "s"} (${names.join(", ")}).`);
      cycles.push(Object.fromEntries(names.map((n, i) => [n, p[i]])));
    }
  }
  if (cycles.length > MAX_CYCLES) throw new Error(`${cycles.length} cycles is more than ${MAX_CYCLES}.`);
  return cycles;
}

/**
 * Run the machine from its reset state. Returns { cycles: [{ cycle, inputs, state, code, outputs, next }], final, finalCode }.
 * Throws a plain sentence when a cycle reaches an input combination the machine does not cover; with { partial: true } it gives the
 * cycles before that one and the sentence as `error` instead.
 */
export function runSequence(doc, cycles, { partial = false } = {}) {
  const m = doc.machine, t = transitionTable(doc), rowOf = new Map(t.rows.map((r) => [`${r.state}|${r.inputs}`, r]));
  let state = m.reset;
  const out = [];
  let error;
  const step = (values, k) => {
    const combo = m.inputs.map((n) => values[n]).join(""), row = rowOf.get(`${state}|${combo}`);
    if (!row || /[^01]/.test(combo) || combo.length !== m.inputs.length) throw new Error(`Cycle ${k} does not give every input a 0 or 1.`);
    const reset = m.reset_input !== undefined && values[m.reset_input] === (m.options?.resetLevel === "low" ? "0" : "1");
    let next = row.next;
    if (reset) next = m.reset;
    else if (next === "-") {
      const s = doc.states.find((x) => x.id === state), why = dontCareCovers(s, combo) ? " (marked don't care)" : "";
      throw new Error(`${state} has no transition for ${m.inputs.length ? m.inputs.map((n, i) => `${n}=${combo[i]}`).join(" ") : "(no inputs)"}${why}, so cycle ${k} cannot continue.`);
    }
    out.push({ cycle: k, inputs: { ...values }, state, code: row.code, outputs: { ...row.outputs }, next });
    state = next;
  };
  try { cycles.forEach(step); } catch (err) { if (!partial) throw err; error = String(err.message ?? err); }
  const enc = t.codes;
  return { cycles: out, final: state, finalCode: enc[state], ...(error ? { error } : {}) };
}

/**
 * Timing-diagram data from a run: { cycles, signals: [{ name, kind: "clock"|"bit"|"state", values }] }, one value per cycle.
 * The clock is one period per cycle (values "1"); state values are state names, outputs and inputs are "0", "1" or "-".
 */
export function timingData(run, doc) {
  const m = doc.machine, n = run.cycles.length, col = (f) => run.cycles.map(f);
  return {
    cycles: n,
    signals: [
      { name: "CLK", kind: "clock", values: col(() => "1") },
      ...m.inputs.map((name) => ({ name, kind: "bit", values: col((c) => c.inputs[name]) })),
      ...(m.reset_input ? [{ name: m.reset_input, kind: "bit", values: col((c) => c.inputs[m.reset_input]) }] : []),
      { name: "state", kind: "state", values: col((c) => c.state) },
      ...m.outputs.map((name) => ({ name, kind: "bit", values: col((c) => c.outputs[name]) })),
    ],
  };
}
