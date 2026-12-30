// Edits that close what analysis.js flags, and the change of machine type (FSM2 remainder). No DOM. Each returns a new document.
//   fixGaps(doc, state, how)   every unspecified input combination of one state: "dontcare" | "stay" | "reset"
//   changeKind(doc, kind)      Moore to Mealy without a change of behaviour; Mealy to Moore where the arcs agree
import * as D from "./doc.js";
import { analyze, conditionOf } from "./analysis.js";
import { expressionOf, primes } from "./labels.js";
import { untangle } from "./layout.js";
import { combinations } from "../../shared/src/logic/model/fsm/fsm.mjs";

export const GAP_FIXES = ["dontcare", "stay", "reset"];

/** Close every gap of state `id`: mark the combinations as don't cares, or take them on an arc to the state itself or to the reset state (outputs 0 on a new Mealy arc). */
export function fixGaps(doc, id, how) {
  const m = doc.machine, combos = analyze(doc).unspecified.filter((u) => u.state === id && !u.stay && !u.dc).map((u) => u.inputs);
  if (!combos.length || !GAP_FIXES.includes(how)) return doc;
  if (how === "dontcare") return primes(combos).reduce((d, p) => D.addStateDontCare(d, id, p), doc);
  const to = how === "stay" ? id : m.reset, when = (list, vector) => { const p = primes(list); return !m.inputs.length ? "1" : vector ? p : expressionOf(p, m.inputs); };
  const old = m.kind === "moore" ? doc.arcs.find((a) => a.from === id && a.to === to) : null;   // a Moore arc takes the inputs too; a Mealy arc has its own outputs
  if (old) {
    const takes = conditionOf(old.when, m.inputs), vector = old.labelMode === "vector" || (!old.labelMode && Array.isArray(old.when));
    return D.mapArcWhen(doc, old.id, when([...combinations(m.inputs.length).filter(takes), ...combos], vector));
  }
  const r = D.addArc(doc, id, to);
  return untangle(D.mapArcWhen(r.doc, r.id, when(combos, false)));
}

/** { doc, disagree: [state ids] } for the machine as `kind`. */
export function changeKind(doc, kind) {
  const names = doc.machine.outputs;
  if (kind === doc.machine.kind || !["moore", "mealy"].includes(kind)) return { doc, disagree: [] };
  if (kind === "mealy") {
    let d = doc;
    if (d.machine.unlisted === "stay") { d = D.setMachine({ ...d, states: d.states.map(({ dontCares: _d, ...s }) => s) }, "unlisted", "error"); for (const s of doc.states) d = fixGaps(d, s.id, "stay"); }   // Mealy has no "stay": the arcs say it, also where a mark lay hidden under it
    const arcs = d.arcs.map(({ dontCares: _d, ...a }) => {
      const outputs = { ...D.state(d, a.from).outputs }, dc = names.filter((n) => outputs[n] === "-");
      return { ...a, outputs, ...(dc.length ? { dontCares: dc } : {}) };
    });
    return { doc: D.setMachine({ ...d, arcs }, "kind", "mealy"), disagree: [] };
  }
  const disagree = [];
  const states = doc.states.map((s) => {
    const mine = doc.arcs.filter((a) => a.from === s.id), outputs = { ...s.outputs };
    for (const n of names) {
      const levels = new Set(mine.map((a) => a.outputs[n]).filter((v) => v !== "-"));
      if (levels.size > 1) { if (!disagree.includes(s.id)) disagree.push(s.id); }
      else if (mine.length) outputs[n] = [...levels][0] ?? "-";
    }
    return { ...s, outputs };
  });
  return { doc: D.setMachine({ ...doc, states }, "kind", "moore"), disagree };
}
