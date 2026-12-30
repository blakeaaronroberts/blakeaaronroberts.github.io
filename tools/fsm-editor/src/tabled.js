// The state table and the transition table as data (the LaTeX is tables.js), and a table back into a document. No DOM.
// The transition table has one row per state and input combination. A complete machine's rows equal the suite's toTable; an
// incomplete one still gets rows: an unspecified combination has next "-" and outputs "-", an overlapping one takes the first
// arc, as the model does.
import { combinations, encode } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { LEVELS, dontCareCovers, setSource, toFsm } from "./doc.js";
import { analyze, conditionOf } from "./analysis.js";

const dash = (names) => Object.fromEntries(names.map((n) => [n, "-"]));

/** State table: [{ state, code, reset, outputs }] (outputs only for a Moore machine, else {}). */
export function stateTable(doc) {
  const fsm = toFsm(doc), enc = encode(fsm), moore = fsm.kind === "moore";
  return fsm.states.map((s) => ({ state: s.id, code: enc.codes[s.id], reset: s.id === fsm.reset, outputs: moore ? { ...s.outputs } : {} }));
}

/**
 * Transition table: { inputs, outputs, bits, rows } with rows { state, code, inputs, next, next_code, outputs, status, dontCare }.
 * status: "ok" | "overlap" | "unspecified" | "dontcare" (unspecified, in the state's don't-care list: next and outputs "-", not a flaw). dontCare: the output names that are don't cares (a Mealy output marked on its arc, or
 * every output of an unspecified row). Unspecified rows with `unlisted: "stay"` stay in the state, with the state's outputs.
 */
export function transitionTable(doc) {
  const fsm = toFsm(doc), enc = encode(fsm), a = analyze(doc), m = doc.machine, moore = m.kind === "moore";
  if (!a.readable) throw new Error(a.problems[0]);
  const flagged = (list, state, combo) => list.find((f) => f.state === state && f.inputs === combo);
  const conds = new Map(doc.arcs.map((x) => [x.id, conditionOf(x.when, m.inputs)]));
  const rows = [];
  for (const s of doc.states) {
    for (const combo of combinations(m.inputs.length)) {
      const arc = doc.arcs.find((x) => x.from === s.id && conds.get(x.id)(combo));
      const row = { state: s.id, code: enc.codes[s.id], inputs: combo };
      if (arc) {
        const outs = moore ? { ...s.outputs } : { ...arc.outputs };
        Object.assign(row, { next: arc.to, next_code: enc.codes[arc.to], outputs: outs, status: flagged(a.overlaps, s.id, combo) ? "overlap" : "ok", dontCare: m.outputs.filter((n) => outs[n] === "-" && (moore || arc.dontCares?.includes(n))) });
      } else if (m.unlisted === "stay" && moore) {
        Object.assign(row, { next: s.id, next_code: enc.codes[s.id], outputs: { ...s.outputs }, status: "ok", dontCare: [] });
      } else {
        Object.assign(row, { next: "-", next_code: "-".repeat(enc.bits.length), outputs: dash(m.outputs), status: dontCareCovers(s, combo) ? "dontcare" : "unspecified", dontCare: [...m.outputs] });
      }
      rows.push(row);
    }
  }
  return { inputs: [...m.inputs], outputs: [...m.outputs], bits: enc.bits, codes: enc.codes, rows };
}

/**
 * A document from edited tables. `rows`: transition rows ({ state, inputs, next, outputs? }); `states`: optional Moore outputs
 * { stateId: { name: level } }. States and their places stay; the arcs are rebuilt, one per state, next state and outputs, with
 * the input combinations as a pattern list. A row with next "-" and status "dontcare" is in its state's don't-care list, with
 * status "unspecified" it is not, with no status it is as it was. The table becomes the source.
 */
export function tableToDoc(doc, rows, states = {}) {
  const m = doc.machine, moore = m.kind === "moore", ids = new Set(doc.states.map((s) => s.id));
  if (!Array.isArray(rows)) throw new Error("the table has no rows");
  const groups = new Map(), open = new Map(ids.size ? doc.states.map((s) => [s.id, new Map()]) : []);   // open: state -> its rows without a next state, combination -> don't care?
  for (const r of rows) {
    if (!ids.has(r.state)) throw new Error(`"${r.state}" is not a state`);
    if (r.next === "-") {
      if (typeof r.inputs === "string" && r.inputs.length === m.inputs.length && !/[^01]/.test(r.inputs)) open.get(r.state).set(r.inputs, r.status ? r.status === "dontcare" : dontCareCovers(doc.states.find((s) => s.id === r.state), r.inputs));
      continue;
    }
    if (!ids.has(r.next)) throw new Error(`"${r.next}" is not a state`);
    if (typeof r.inputs !== "string" || r.inputs.length !== m.inputs.length || /[^01]/.test(r.inputs)) throw new Error(`"${r.inputs}" is not a combination of ${m.inputs.length} inputs`);
    const outs = Object.fromEntries(m.outputs.map((n) => [n, moore ? "0" : (LEVELS.includes(r.outputs?.[n]) ? r.outputs[n] : "0")]));
    const key = JSON.stringify([r.state, r.next, moore ? 0 : outs]);
    if (!groups.has(key)) groups.set(key, { from: r.state, to: r.next, outputs: outs, combos: [] });
    groups.get(key).combos.push(r.inputs);
  }
  const old = new Map();
  for (const x of doc.arcs) { const k = `${x.from}>${x.to}`; (old.get(k) ?? old.set(k, []).get(k)).push(x); }
  let seq = doc.seq;
  const arcs = [...groups.values()].map((g) => {
    const prior = old.get(`${g.from}>${g.to}`)?.shift();
    const id = prior?.id ?? `a${++seq}`;
    const dc = m.outputs.filter((n) => g.outputs[n] === "-" && (prior?.dontCares ?? []).includes(n));
    return { ...(prior?.labelMode ? { labelMode: prior.labelMode } : {}), id, from: g.from, to: g.to, when: m.inputs.length ? [...new Set(g.combos)].sort() : "1", outputs: g.outputs, ...(dc.length ? { dontCares: dc } : {}) };
  });
  // The patterns stay as they were when they still say the same about every open row; else a pattern that covers a cleared row goes, and the marked rows it leaves are listed.
  const marks = (s) => {
    const rows = [...open.get(s.id)];
    if (rows.every(([combo, dc]) => dontCareCovers(s, combo) === dc)) return s;
    const { dontCares = [], ...rest } = s, clear = rows.filter(([, dc]) => !dc).map(([combo]) => combo);
    const kept = dontCares.filter((p) => !clear.some((combo) => dontCareCovers({ dontCares: [p] }, combo)));
    const all = [...kept, ...rows.filter(([combo, dc]) => dc && !dontCareCovers({ dontCares: kept }, combo)).map(([combo]) => combo)];
    return all.length ? { ...rest, dontCares: all } : rest;
  };
  const out = {
    ...doc, seq, arcs,
    states: doc.states.map(marks).map((s) => (moore && states[s.id] ? { ...s, outputs: Object.fromEntries(m.outputs.map((n) => [n, LEVELS.includes(states[s.id][n]) ? states[s.id][n] : s.outputs[n]])) } : s)),
  };
  return setSource(out, "table", true);
}
