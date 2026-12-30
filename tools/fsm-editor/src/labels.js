// Arc label modes (FSM2.8): an arc's condition shown as a Boolean expression ("A'B") or as input patterns ("01"). The condition is
// stored in one form; converting rewrites it and never changes what it means. No DOM.
import { combinations } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { arc, mapArcWhen, setLabelMode } from "./doc.js";
import { conditionOf } from "./analysis.js";

/** Every prime pattern of a set of input combinations (merging pairs that differ in one place). */
export function primes(combos) {
  let level = new Set(combos), out = new Set();
  while (level.size) {
    const next = new Set(), used = new Set(), list = [...level];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      let at = -1;
      for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) { if (at >= 0 || a[k] === "-" || b[k] === "-") { at = -2; break; } at = k; }
      if (at >= 0) { next.add(a.slice(0, at) + "-" + a.slice(at + 1)); used.add(a); used.add(b); }
    }
    for (const x of list) if (!used.has(x)) out.add(x);
    level = next;
  }
  return [...out].sort();
}

/** The patterns of a condition: every input combination it takes, merged. null when the condition cannot be read or there are no inputs. */
export function patternsOf(when, inputs) {
  const c = conditionOf(when, inputs);
  if (!c || !inputs.length) return null;
  const on = combinations(inputs.length).filter((combo) => c(combo));
  return on.length ? primes(on) : [];
}

/** A list of patterns as an expression: a sum of products, "0" for none. */
export function expressionOf(patterns, inputs) {
  if (!patterns.length) return "0";
  return patterns.map((p) => { const lits = [...p].map((ch, i) => (ch === "1" ? inputs[i] : ch === "0" ? `${inputs[i]}'` : "")).join(""); return lits || "1"; }).join(" + ");
}

/** Show an arc's condition in `mode` ("expression" or "vector"): rewritten into that form, same meaning. A condition that cannot be read or a machine with no inputs only takes the mode. */
export function convertLabel(doc, id, mode) {
  const a = arc(doc, id), inputs = doc.machine.inputs;
  if (!a) return doc;
  const pats = patternsOf(a.when, inputs);
  const to = mode === "vector" ? (Array.isArray(a.when) ? a.when : pats) : Array.isArray(a.when) ? expressionOf(pats ?? [], inputs) : a.when;
  const next = to && (Array.isArray(to) ? to.length : true) ? mapArcWhen(doc, id, to) : doc;
  return setLabelMode(next, id, mode);
}
