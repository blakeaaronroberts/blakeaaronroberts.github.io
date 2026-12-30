// What is wrong with the machine's transitions and the tables it gives, worked out once per document. No DOM.
// Overlap: two arcs of one state both take an input combination (the first listed wins, as in the suite's model).
// Unspecified: no arc of a state takes an input combination.
import { combinations } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { parse as parseExpr, evaluate, variablesOf } from "../../shared/src/logic/model/logic/index.mjs";
import { dontCareCovers, problems, toFsm, whenText } from "./doc.js";

/** The predicate of an arc's condition on an input combination string, or null when it cannot be read. */
export function conditionOf(when, inputs) {
  try {
    if (Array.isArray(when)) {
      if (when.some((p) => p.length !== inputs.length || /[^01-]/.test(p))) return null;
      return (combo) => when.some((p) => [...p].every((ch, i) => ch === "-" || ch === combo[i]));
    }
    const e = parseExpr(when);
    if (variablesOf(e).some((n) => !inputs.includes(n))) return null;
    return (combo) => evaluate(e, Object.fromEntries(inputs.map((n, i) => [n, Number(combo[i])]))) === 1;
  } catch { return null; }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cache = new WeakMap();

/**
 * { problems, complete, overlaps, unspecified, readable }. Cached by the document object, so an edit (a new document) is a new result.
 *   overlaps:    [{ state, inputs, arcs: [arc ids], conflict }]  conflict: the arcs differ in next state or outputs
 *   unspecified: [{ state, inputs, stay, dc }]                   stay: the machine's `unlisted: "stay"` covers it; dc: the state's don't-care list covers it (not flagged)
 */
export function analyze(doc) {
  const hit = cache.get(doc);
  if (hit) return hit;
  const inputs = doc.machine.inputs, combos = combinations(inputs.length);
  const conds = new Map(doc.arcs.map((a) => [a.id, conditionOf(a.when, inputs)]));
  const readable = [...conds.values()].every(Boolean);
  const overlaps = [], unspecified = [];
  if (readable) {
    for (const s of doc.states) {
      const mine = doc.arcs.filter((a) => a.from === s.id);
      for (const combo of combos) {
        const taken = mine.filter((a) => conds.get(a.id)(combo));
        if (!taken.length) unspecified.push({ state: s.id, inputs: combo, stay: doc.machine.unlisted === "stay", dc: dontCareCovers(s, combo) });
        else if (taken.length > 1) overlaps.push({ state: s.id, inputs: combo, arcs: taken.map((a) => a.id), conflict: taken.some((a) => a.to !== taken[0].to || !same(a.outputs, taken[0].outputs)) });
      }
    }
  }
  const probs = problems(doc);
  const out = { problems: probs, complete: !probs.length, readable, overlaps, unspecified };
  cache.set(doc, out);
  return out;
}

/** The flags as [{ text, state, arcs }]: a plain sentence, the state it is about, and the arcs of an overlap ([] for a gap). */
export function flags(doc) {
  const a = analyze(doc), name = (c) => (doc.machine.inputs.length ? doc.machine.inputs.map((n, i) => `${n}=${c[i]}`).join(" ") : "(no inputs)");
  return [
    ...a.overlaps.map((o) => ({ text: `Overlapping transitions in ${o.state} for ${name(o.inputs)}${o.conflict ? " (they disagree)" : ""}.`, state: o.state, arcs: o.arcs })),
    ...a.unspecified.filter((u) => !u.stay && !u.dc).map((u) => ({ text: `${u.state} has no transition for ${name(u.inputs)}.`, state: u.state, arcs: [] })),
  ];
}
/** Plain sentences for the flags. */
export const flagText = (doc) => flags(doc).map((f) => f.text);

export { whenText };
