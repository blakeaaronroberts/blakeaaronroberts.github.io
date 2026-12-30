// The FSM editor's document and every edit to it. No DOM. Every edit returns a new document; none changes one in place.
//
// A document (format "fsm-diagram/0.3", the editor's own; 0.3 adds an arc's optional corners, via: [[x, y], ...]; 0.1 files load with default options: it is NOT a suite format; the machine itself is fsm/0.1):
//   { format, seq, machine, source, states: [State], arcs: [Arc] }
//   machine: the fsm/0.1 fields that are not states or transitions { schema, id, title, kind, inputs, outputs, reset,
//            reset_input?, unlisted?, encoding?, flipflop?, options }  (options is the editor's, see OPTION_VALUES)
//   source:  { kind: "diagram"|"table"|"equations", edited }  what the machine was last entered by
//   State: { id, x, y, title?, outputs, dontCares? }   x, y: the centre; only a Moore machine writes `outputs`; dontCares: input patterns ("01-") that cannot happen in this state, so their unspecified rows are don't cares
//   Arc:   { id, from, to, when, outputs, dontCares?, labelMode? }                       one arc is one transition; only a Mealy machine writes `outputs`
// Positions are not part of fsm/0.1. toLayout() gives them as { stateId: [x, y] }, for the side file in the project.
import { encode, toTable, widthFor } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { parse as parseExpr } from "../../shared/src/logic/model/logic/index.mjs";
import { layoutFsm } from "../../shared/src/logic/fsmdiagram.js";

export const FORMAT = "fsm-diagram/0.3";
/** Every version parse reads; FORMAT is the one written. */
export const FORMATS = ["fsm-diagram/0.1", "fsm-diagram/0.2", FORMAT];
export const OPTIONS_FORMAT = "fsm-options/0.1", OPTIONS_EXTRAS = "fsm-options/0.2";   // 0.2: options and `editor`, what else fsm/0.1 cannot hold
/** The machine options (editor-only until the site repins to model-v0.21.0; layer 2, never in fsm/0.1). The first value of each is the default. */
export const OPTION_VALUES = { clockEdge: ["rising", "falling"], resetStyle: ["sync", "async"], resetLevel: ["high", "low"], unused: ["reset", "dontcare"] };
/** The view a machine was last typed in (machine.source.kind). */
export const SOURCES = ["diagram", "table", "equations"];
/** An arc's condition as an expression, or as input patterns. */
export const LABEL_MODES = ["expression", "vector"];
export const FLIPFLOP_TYPES = ["d", "jk", "t", "sr"];   // sr is the editor's own until fsm/0.2: toFsm leaves it out
export const defaultOptions = () => ({ clockEdge: "rising", resetStyle: "sync", resetLevel: "high", unused: "reset", registeredOutputs: [] });
export const defaultSource = () => ({ kind: "diagram", edited: false });
export const GRID = 10, RADIUS = 70;   // a 7-module circle: an 8-character name at 25 px fits (see the "state fits" test)
export const ID_RE = /^[A-Za-z][A-Za-z0-9_]*$/, VAR_RE = /^[A-Za-z][0-9]*$/, LEVELS = ["0", "1", "-"];
/** State encodings; "user" takes each state's typed code. */
export const ENCODINGS = ["binary", "gray", "one_hot", "user"];

const snap = (v) => Math.round(v / GRID) * GRID;
const isPoint = (q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite);
const moved = (a, dx, dy) => (a.via ? { ...a, via: a.via.map((q) => [q[0] + Math.round(dx), q[1] + Math.round(dy)]) } : a);
const text = (v, max = 1000) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max);
const zeros = (names) => Object.fromEntries(names.map((n) => [n, "0"]));
/** `outputs` with exactly the names given: levels kept where there, "0" for a new name. */
const shape = (outputs, names) => Object.fromEntries(names.map((n) => [n, LEVELS.includes(outputs?.[n]) ? outputs[n] : "0"]));

/** A new Moore machine with input x, output z and one state, S0. */
export const newDoc = (title = "Machine") => ({
  format: FORMAT, seq: 0,
  machine: { schema: "fsm/0.1", id: "machine", title: text(title, 80), kind: "moore", inputs: ["x"], outputs: ["z"], reset: "S0", options: defaultOptions() },
  source: defaultSource(),
  states: [{ id: "S0", x: 120, y: 120, outputs: { z: "0" } }],
  arcs: [],
});

/** The state with this id, or null. */
export const state = (doc, id) => doc.states.find((s) => s.id === id) ?? null;
/** The arc with this id, or null. */
export const arc = (doc, id) => doc.arcs.find((a) => a.id === id) ?? null;
const mapState = (doc, id, fn) => ({ ...doc, states: doc.states.map((s) => (s.id === id ? fn(s) : s)) });
const mapArc = (doc, id, fn) => ({ ...doc, arcs: doc.arcs.map((a) => (a.id === id ? fn(a) : a)) });

/** The first of S0, S1, ... that no state uses. */
export function freeStateId(doc) {
  for (let i = 0; ; i++) if (!state(doc, `S${i}`)) return `S${i}`;
}

/** Add a state at a point, with the next free id. */
export function addState(doc, at = [0, 0]) {
  const id = freeStateId(doc);
  return { doc: { ...doc, states: [...doc.states, { id, x: snap(at[0]), y: snap(at[1]), outputs: zeros(doc.machine.outputs) }] }, id };
}

/** The states with these ids, and the arcs between them, for a later paste (SHELL1.10). */
export function copyStates(doc, ids) {
  const set = new Set(ids);
  return { states: structuredClone(doc.states.filter((s) => set.has(s.id))), arcs: structuredClone(doc.arcs.filter((a) => set.has(a.from) && set.has(a.to))) };
}

/** Paste a copy shifted by `offset`: fresh state names (the first free S<n>), fresh arc ids, arcs between the pasted states kept. Returns { doc, states, arcs } (the new ids). */
export function pasteStates(doc, clip, offset = [0, 0]) {
  let d = doc;
  const map = new Map(), arcs = [];
  for (const s of clip.states) {
    const id = freeStateId(d);
    map.set(s.id, id);
    d = { ...d, states: [...d.states, { ...structuredClone(s), id, x: s.x + Math.round(offset[0]), y: s.y + Math.round(offset[1]) }] };
  }
  for (const a of clip.arcs) {
    const seq = d.seq + 1, id = `a${seq}`;
    arcs.push(id);
    d = { ...d, seq, arcs: [...d.arcs, { ...moved(structuredClone(a), offset[0], offset[1]), id, from: map.get(a.from), to: map.get(a.to) }] };
  }
  return { doc: d, states: [...map.values()], arcs };
}

/** The corners of the arcs whose two states are both among `ids`, moved by (dx, dy) with them. */
export function shiftCorners(doc, ids, dx, dy) {
  const set = new Set(ids);
  return { ...doc, arcs: doc.arcs.map((a) => (set.has(a.from) && set.has(a.to) ? moved(a, dx, dy) : a)) };
}

/** Move corner `i` of an arc to `at`. */
export const moveCorner = (doc, id, i, at) => mapArc(doc, id, (a) => (a.via?.[i] ? { ...a, via: a.via.map((q, j) => (j === i ? at.map(Math.round) : q)) } : a));

/** Move a state by dx, dy; its arcs follow. */
export const moveState = (doc, id, dx, dy) => mapState(doc, id, (s) => ({ ...s, x: s.x + Math.round(dx), y: s.y + Math.round(dy) }));

/** Remove a state and every arc that touches it. The last state stays (a machine has one). A removed reset state hands over to the first left. */
export function removeState(doc, id, how = "delete", to = null) {
  if (!state(doc, id) || doc.states.length < 2) return doc;
  const states = doc.states.filter((s) => s.id !== id), m = { ...doc.machine };
  // BUG50: "reconnect" keeps the touching arcs and points their ends at another state. An arc from and to the removed state becomes a loop there.
  if (how === "reconnect" && to && to !== id && states.some((s) => s.id === to)) {
    if (m.reset === id) m.reset = to;
    if (m.encoding?.codes) { const { [id]: _gone, ...codes } = m.encoding.codes; m.encoding = { ...m.encoding, codes }; }
    return { ...doc, machine: m, states, arcs: doc.arcs.map((a) => { if (a.from !== id && a.to !== id) return a; const { via: _v, ...r } = a; return { ...r, from: a.from === id ? to : a.from, to: a.to === id ? to : a.to }; }) };
  }
  if (m.reset === id) m.reset = states[0].id;
  if (m.encoding?.codes) { const { [id]: _gone, ...codes } = m.encoding.codes; m.encoding = { ...m.encoding, codes }; }
  return { ...doc, machine: m, states, arcs: doc.arcs.filter((a) => a.from !== id && a.to !== id) };
}

/** Rename a state everywhere. An id that is not a state id, or is taken, leaves the document as it was. */
export function renameState(doc, id, to) {
  to = String(to).trim();
  if (to === id || !state(doc, id) || !ID_RE.test(to) || to.length > 256 || state(doc, to)) return doc;
  const m = { ...doc.machine };
  if (m.reset === id) m.reset = to;
  if (m.encoding?.codes?.[id] !== undefined) { const { [id]: code, ...rest } = m.encoding.codes; m.encoding = { ...m.encoding, codes: { ...rest, [to]: code } }; }
  return {
    ...doc, machine: m,
    states: doc.states.map((s) => (s.id === id ? { ...s, id: to } : s)),
    arcs: doc.arcs.map((a) => ({ ...a, from: a.from === id ? to : a.from, to: a.to === id ? to : a.to })),
  };
}

export const setStateTitle = (doc, id, title) => mapState(doc, id, (s) => { const { title: _t, ...rest } = s; const t = text(title, 200); return t ? { ...rest, title: t } : rest; });
/** Set a Moore output of a state to 0, 1 or - (don't care). */
export const setStateOutput = (doc, id, name, level) => (LEVELS.includes(level) && doc.machine.outputs.includes(name) ? mapState(doc, id, (s) => ({ ...s, outputs: { ...s.outputs, [name]: level } })) : doc);

/** BUG36: the input a new arc from `from` starts with: 0 when the state already leaves on 1, 1 when it leaves on 0, else 1. */
function defaultWhen(doc, from) {
  const x = doc.machine.inputs[0], used = doc.arcs.filter((a) => a.from === from && !Array.isArray(a.when)).map((a) => String(a.when).trim());
  if (used.some((w) => w === "1" || w === x)) return "0";
  return "1";
}

/** Join two states, or one to itself, with optional corners. */
export function addArc(doc, from, to, via = []) {
  if (!state(doc, from) || !state(doc, to)) throw new Error("an arc joins two states");
  const seq = doc.seq + 1, id = `a${seq}`;
  return { doc: { ...doc, seq, arcs: [...doc.arcs, { id, from, to, when: defaultWhen(doc, from), outputs: zeros(doc.machine.outputs), ...(via.length ? { via: via.map((q) => [...q]) } : {}) }] }, id };
}

/** Per-state don't-care input patterns: each a string of 0, 1, - as long as the inputs. Duplicates dropped. */
const cleanPatterns = (list, n) => [...new Set((Array.isArray(list) ? list : []).map(String).filter((p) => p.length === n && /^[01-]*$/.test(p)))];
/** Add one pattern ("1-") to a state's don't-care list. A pattern of the wrong length or alphabet leaves the document as it was. */
export function addStateDontCare(doc, id, pattern) {
  const p = String(pattern).trim(), n = doc.machine.inputs.length;
  if (!state(doc, id) || p.length !== n || !/^[01-]*$/.test(p)) return doc;
  return mapState(doc, id, (s) => ({ ...s, dontCares: cleanPatterns([...(s.dontCares ?? []), p], n) }));
}
/** Drop one don't-care input pattern of a state. */
export function removeStateDontCare(doc, id, pattern) {
  return mapState(doc, id, (s) => { const { dontCares: _d, ...rest } = s; const left = (s.dontCares ?? []).filter((p) => p !== pattern); return left.length ? { ...rest, dontCares: left } : rest; });
}
/** Does a state's don't-care list cover an input combination? */
export const dontCareCovers = (s, combo) => (s.dontCares ?? []).some((p) => [...p].every((ch, i) => ch === "-" || ch === combo[i]));

/** `when` as typed: a list of patterns ("01-, 1-0") stays a list, anything else is an expression. */
export const whenOf = (s) => { const t = String(s).trim(); return /^[01-]+(\s*,\s*[01-]+)*$/.test(t) && (t.includes(",") || t.length > 1) ? t.split(/\s*,\s*/) : t; };
export const whenText = (when) => (Array.isArray(when) ? when.join(", ") : String(when));

/** An arc's condition; an empty one becomes "1" (always). */
export const setWhen = (doc, id, value) => mapArc(doc, id, (a) => ({ ...a, when: whenOf(text(value, 400)) || "1" }));
/** Set an arc's output level. 0 or 1 takes a don't-care mark off it; "-" alone does not add one (setArcDontCare does). */
export const setArcOutput = (doc, id, name, level) => (LEVELS.includes(level) && doc.machine.outputs.includes(name) ? mapArc(doc, id, (a) => {
  const { dontCares, ...rest } = a, left = level === "-" ? dontCares ?? [] : (dontCares ?? []).filter((n) => n !== name);
  return { ...rest, ...(left.length ? { dontCares: left } : {}), outputs: { ...a.outputs, [name]: level } };
}) : doc);
export const mapArcWhen = (doc, id, when) => mapArc(doc, id, (a) => ({ ...a, when }));
export const removeArc = (doc, id) => ({ ...doc, arcs: doc.arcs.filter((a) => a.id !== id) });

// ---- the machine ----

/** "a, b  c" as a list of distinct names, or null when one of them is not a name of the kind (VAR_RE or ID_RE). */
export function nameList(value, re, max) {
  const out = [];
  for (const n of String(value).split(/[\s,]+/).filter(Boolean)) {
    if (!re.test(n) || n.length > 256) return null;
    if (!out.includes(n)) out.push(n);
  }
  return out.length <= max ? out : null;
}

/** `doc` with these outputs: a name that goes also leaves the arcs' don't cares and the registered outputs. */
const refill = (doc, outputs) => {
  const o = doc.machine.options;
  return {
    ...doc, machine: { ...doc.machine, outputs, ...(o?.registeredOutputs ? { options: { ...o, registeredOutputs: o.registeredOutputs.filter((n) => outputs.includes(n)) } } : {}) },
    states: doc.states.map((s) => ({ ...s, outputs: shape(s.outputs, outputs) })),
    arcs: doc.arcs.map(({ dontCares, ...a }) => { const left = (dontCares ?? []).filter((n) => outputs.includes(n)); return { ...a, outputs: shape(a.outputs, outputs), ...(left.length ? { dontCares: left } : {}) }; }),
  };
};

/** Set one machine field: kind, id, title, inputs, outputs, reset, encoding ("binary" ... "user"). A bad value leaves the document as it was. */
export function setMachine(doc, name, value) {
  const m = doc.machine;
  switch (name) {
    case "kind": {   // the type alone; gaps.js changeKind also carries the outputs across
      if (value !== "moore" && value !== "mealy") return doc;
      const { unlisted, ...rest } = m;   // "stay" is for a Moore machine only
      return { ...doc, machine: { ...rest, kind: value, ...(unlisted && value === "moore" ? { unlisted } : {}) } };
    }
    case "title": return { ...doc, machine: { ...m, title: text(value, 80) } };
    case "id": return ID_RE.test(String(value).trim()) ? { ...doc, machine: { ...m, id: String(value).trim() } } : doc;
    case "inputs": {
      const l = nameList(value, VAR_RE, 8);
      if (!l) return doc;
      if (l.length === m.inputs.length && l.every((n) => m.inputs.includes(n))) {   // the same inputs in another order: each pattern follows its names
        const at = l.map((n) => m.inputs.indexOf(n)), turn = (p) => at.map((i) => p[i]).join("");
        return { ...doc, machine: { ...m, inputs: l }, states: doc.states.map((s) => (s.dontCares ? { ...s, dontCares: s.dontCares.map(turn) } : s)), arcs: doc.arcs.map((a) => (Array.isArray(a.when) ? { ...a, when: a.when.map(turn) } : a)) };
      }
      const states = doc.states.map((s) => { const { dontCares: _d, ...rest } = s; const k = cleanPatterns(s.dontCares, l.length); return k.length ? { ...rest, dontCares: k } : rest; });
      return { ...doc, machine: { ...m, inputs: l }, states };
    }
    case "outputs": { const l = nameList(value, ID_RE, 256); return l ? refill(doc, l) : doc; }
    case "reset": return state(doc, value) ? { ...doc, machine: { ...m, reset: value } } : doc;
    case "encoding": return setEncoding(doc, value);
    case "options": return setOptions(doc, value);
    case "flipflop": return FLIPFLOP_TYPES.includes(value) ? { ...doc, machine: { ...m, flipflop: value } } : doc;
    case "unlisted": { const { unlisted: _u, ...rest } = m; return value === "stay" && m.kind === "moore" ? { ...doc, machine: { ...rest, unlisted: "stay" } } : value === "error" ? { ...doc, machine: rest } : doc; }
    default: return doc;
  }
}

/** Options as read from a file or typed: a clean { clockEdge, resetStyle, resetLevel, unused, registeredOutputs }, or null when anything is not allowed. */
export function cleanOptions(o, outputs = null) {
  if (o == null) return defaultOptions();
  if (typeof o !== "object" || Array.isArray(o)) return null;
  const out = defaultOptions();
  for (const k of Object.keys(o)) {
    if (k === "registeredOutputs") {
      if (!Array.isArray(o[k]) || o[k].some((n) => typeof n !== "string" || (outputs && !outputs.includes(n)))) return null;
      out[k] = [...new Set(o[k])];
    } else if (OPTION_VALUES[k]?.includes(o[k])) out[k] = o[k];
    else return null;
  }
  return out;
}

/** One option, or { name: value, ... } at once. A value that is not allowed leaves the document as it was. */
export function setOptions(doc, value, v) {
  const patch = typeof value === "string" ? { [value]: v } : value;
  const o = cleanOptions({ ...doc.machine.options, ...patch }, doc.machine.outputs);
  return o ? { ...doc, machine: { ...doc.machine, options: o } } : doc;
}
export const setOption = setOptions;

/** What the machine was last entered by; `edited` is true once the user has typed into that table or equations. */
export function setSource(doc, kind, edited = false) {
  return SOURCES.includes(kind) ? { ...doc, source: { kind, edited: !!edited } } : doc;
}

/** How an arc's label reads: "expression" (Boolean) or "vector" (input patterns). Stored on the arc; the condition itself is not rewritten. */
export const setLabelMode = (doc, id, mode) => (LABEL_MODES.includes(mode) ? mapArc(doc, id, (a) => ({ ...a, labelMode: mode })) : doc);

/** An arc's bend: how far, in px, the middle of its curve is from the straight line (sign: which side). Not a number clears it (the route is worked out again). */
export function setCurve(doc, id, value) {
  const v = value === null || value === "" || value === undefined ? null : Number(value);
  if (v !== null && !Number.isFinite(v)) return doc;
  const a = arc(doc, id);
  if (!a) return doc;
  return mapArc(doc, id, (x) => { const { curve: _c, ...rest } = x; return v === null ? rest : { ...rest, curve: Math.max(-300, Math.min(300, Math.round(v))) }; });
}

/** What the tables and equations are made of: the machine without its options, encoding and title, the states' outputs and don't cares, the arcs' ends, conditions and outputs. Positions, curves and label modes are not in it. */
export function structure(doc) {
  const { options: _o, encoding: _e, title: _t, flipflop: _f, ...m } = doc.machine;
  return JSON.stringify({ m, s: doc.states.map((s) => [s.id, s.outputs, s.dontCares ?? []]), a: doc.arcs.map((a) => [a.from, a.to, a.when, a.outputs, a.dontCares ?? []]) });
}

/** Mark or unmark one of a Mealy arc's outputs as a don't care. Marking sets the level to "-"; unmarking sets "0". Only marked ones count (D7). */
export function setArcDontCare(doc, id, name, on) {
  if (!doc.machine.outputs.includes(name) || !arc(doc, id)) return doc;
  return mapArc(doc, id, (a) => {
    const marks = new Set(a.dontCares ?? []);
    on ? marks.add(name) : marks.delete(name);
    const { dontCares: _d, ...rest } = a;
    return { ...rest, ...(marks.size ? { dontCares: [...marks] } : {}), outputs: { ...a.outputs, [name]: on ? "-" : "0" } };
  });
}

/** The encoding type. "user" starts from the codes the machine has now, so every state has one. */
export function setEncoding(doc, type) {
  if (!ENCODINGS.includes(type)) return doc;
  const { encoding: old, ...m } = doc.machine, bits = old?.bits ? { bits: old.bits } : {};   // the bit names stay; toFsm leaves them out while they do not fit
  if (type !== "user") return { ...doc, machine: type === "binary" && !old?.bits ? m : { ...m, encoding: { type, ...bits } } };
  let codes = {};
  try { codes = { ...encode(toFsm(doc)).codes }; } catch { codes = {}; }
  return { ...doc, machine: { ...m, encoding: { type: "user", codes, ...bits } } };
}

/** One state's code; only binary strings. The encoding becomes "user" with every other state's code kept. */
export function setCode(doc, id, code) {
  code = String(code).trim();
  if (!state(doc, id) || !/^[01]+$/.test(code) || code.length > 64) return doc;
  const base = doc.machine.encoding?.type === "user" ? doc : setEncoding(doc, "user");
  const e = base.machine.encoding;
  return { ...base, machine: { ...base.machine, encoding: { ...e, type: "user", codes: { ...e.codes, [id]: code } } } };
}

/** The state bits' names, most significant first, from "Q1, Q0" ("" goes back to S1, S0, ...): { doc } or { doc, error }, the sentence that says why not. */
export function setBits(doc, value) {
  const names = String(value).split(/[\s,]+/).filter(Boolean), m = doc.machine, no = (error) => ({ doc, error });
  const { bits: _b, ...enc } = m.encoding ?? { type: "binary" };
  if (!names.length) { const { encoding: _e, ...rest } = m; return { doc: { ...doc, machine: enc.type === "binary" ? rest : { ...m, encoding: enc } } }; }
  if (names.some((n) => !VAR_RE.test(n) || n.length > 256)) return no("A state bit name is one letter, then digits if any, for example Q1.");
  if (new Set(names).size !== names.length) return no("Two state bits have the same name.");
  const clash = names.find((n) => m.inputs.includes(n) || m.outputs.includes(n) || n === m.reset_input);
  if (clash) return no(`${clash} is also an input or output.`);
  const width = widthFor(enc.type, doc.states.length, enc.codes);
  if (names.length !== width) return no(`The codes have ${width} state bit${width === 1 ? "" : "s"}, but ${names.length} name${names.length === 1 ? " was" : "s were"} given.`);
  return { doc: { ...doc, machine: { ...m, encoding: { ...enc, bits: names } } } };
}

/** The code a state has now (binary unless the machine says otherwise), or "" when the encoding cannot be worked out. */
export function codeOf(doc, id) {
  try { return encode(toFsm(doc)).codes[id] ?? ""; } catch { return doc.machine.encoding?.codes?.[id] ?? ""; }
}

// ---- to and from fsm/0.1 ----

/** The machine as an fsm/0.1 object: states and transitions in document order, outputs only where the kind keeps them. */
export function toFsm(doc) {
  const m = doc.machine, moore = m.kind === "moore";
  const fsm = {
    schema: "fsm/0.1", id: m.id, ...(m.title ? { title: m.title } : {}), kind: m.kind, inputs: [...m.inputs], outputs: [...m.outputs],
    states: doc.states.map((s) => ({ id: s.id, ...(s.title ? { title: s.title } : {}), ...(moore ? { outputs: shape(s.outputs, m.outputs) } : {}) })),
    reset: m.reset,
    ...(m.reset_input ? { reset_input: m.reset_input } : {}),
    transitions: doc.arcs.map((a) => ({ from: a.from, to: a.to, when: Array.isArray(a.when) ? [...a.when] : a.when, ...(moore ? {} : { outputs: shape(a.outputs, m.outputs) }) })),
  };
  if (m.unlisted) fsm.unlisted = m.unlisted;
  if (m.encoding) {
    const { bits, ...enc } = JSON.parse(JSON.stringify(m.encoding));
    const fits = Array.isArray(bits) && bits.length === widthFor(enc.type, doc.states.length, enc.codes) && new Set(bits).size === bits.length && bits.every((b) => VAR_RE.test(b));
    if (enc.type !== "binary" || fits || !bits) fsm.encoding = { ...enc, ...(fits ? { bits } : {}) };   // names for another number of bits are left out
  }
  if (m.flipflop && m.flipflop !== "sr") fsm.flipflop = m.flipflop;
  return fsm;
}

/**
 * toFsm for the suite's table and circuit, which know no unspecified input: a state's don't-care inputs that no arc takes stay in the
 * state (outputs 0). Appended last, so an arc always wins. The file (toFsmText) never has these.
 */
export function toCompleteFsm(doc) {
  const fsm = toFsm(doc);
  for (const s of doc.states) if (s.dontCares?.length) fsm.transitions.push({ from: s.id, to: s.id, when: doc.machine.inputs.length ? [...s.dontCares] : "1", ...(fsm.kind === "moore" ? {} : { outputs: zeros(fsm.outputs) }) });
  return fsm;
}

/** The machine alone as fsm/0.1 file text. */
export const toFsmText = (doc) => `${JSON.stringify(toFsm(doc), null, 2)}\n`;

/** Positions for the side file: { stateId: [x, y] }. */
export const toLayout = (doc) => Object.fromEntries(doc.states.map((s) => [s.id, [s.x, s.y]]));

/**
 * A document from an fsm/0.1 object and, optionally, positions { stateId: [x, y] }. A state without a position is placed by the
 * suite's diagram layout (fsmdiagram.js), so a machine from any source opens as a drawing.
 */
export function fromFsm(fsm, positions = {}) {
  if (!fsm || typeof fsm !== "object" || fsm.schema !== "fsm/0.1") throw new Error("this is not an fsm/0.1 file");
  if (!Array.isArray(fsm.states) || !fsm.states.length) throw new Error("the machine has no states");
  const auto = new Map();
  if (fsm.states.some((s) => !Array.isArray(positions?.[s.id]))) {
    const lay = layoutFsm(fsm, { max: 1e9, em: 20 });
    for (const s of lay.states ?? []) auto.set(s.id, [s.x + 100, s.y + 100]);
  }
  const outs = (fsm.outputs ?? []).map(String);
  const at = (s) => { const p = positions?.[s.id]; return Array.isArray(p) && p.every(Number.isFinite) ? p : auto.get(s.id) ?? [100, 100]; };
  const { states, transitions, ...rest } = fsm;
  const machine = { ...rest, title: text(fsm.title ?? "", 80), inputs: (fsm.inputs ?? []).map(String), outputs: outs };
  const doc = {
    format: FORMAT, seq: 0, machine: { ...machine, options: defaultOptions() }, source: defaultSource(),
    states: states.map((s) => { const [x, y] = at(s); return { id: s.id, x: snap(x), y: snap(y), ...(s.title ? { title: text(s.title, 200) } : {}), outputs: shape(s.outputs, outs) }; }),
    arcs: [],
  };
  for (const t of transitions ?? []) {
    doc.seq += 1;
    doc.arcs.push({ id: `a${doc.seq}`, from: t.from, to: t.to, when: Array.isArray(t.when) ? t.when.map(String) : String(t.when ?? "1"), outputs: shape(t.outputs, outs) });
  }
  return doc;
}

// ---- the editor's own file (autosave and the Save file button) ----

/** The editor's own document as text (fsm-diagram). */
export const serialize = (doc) => `${JSON.stringify(doc, null, 2)}\n`;

/** Read an editor file; throws a plain message when it is not one or does not hold together. */
export function parse(textIn) {
  let d;
  try { d = JSON.parse(textIn); } catch { throw new Error("this is not a state machine file"); }
  if (!d || !FORMATS.includes(d.format)) throw new Error(`this is not a ${FORMAT} file`);
  const m = d.machine;
  if (!m || !Array.isArray(m.inputs) || !Array.isArray(m.outputs) || !Array.isArray(d.states) || !d.states.length || !Array.isArray(d.arcs)) throw new Error("the file is missing parts of the machine");
  const ids = new Set(d.states.map((s) => s.id));
  if (ids.size !== d.states.length || ![...ids].every((i) => typeof i === "string" && ID_RE.test(i))) throw new Error("the states need distinct names");
  if (!ids.has(m.reset)) throw new Error("the reset state is not a state");
  if (d.arcs.some((a) => !ids.has(a.from) || !ids.has(a.to))) throw new Error("an arc joins a state that is not there");
  if (d.states.some((s) => s.dontCares != null && (!Array.isArray(s.dontCares) || s.dontCares.some((p) => typeof p !== "string" || p.length !== m.inputs.length || /[^01-]/.test(p))))) throw new Error("a state has a don't care pattern that does not fit the inputs");
  const options = cleanOptions(m.options, m.outputs);
  if (!options) throw new Error("the machine options are not allowed values");
  if (d.source != null && !(SOURCES.includes(d.source.kind))) throw new Error("the source is not diagram, table or equations");
  if (d.arcs.some((a) => (a.labelMode != null && !LABEL_MODES.includes(a.labelMode)) || (a.dontCares != null && (!Array.isArray(a.dontCares) || a.dontCares.some((n) => !m.outputs.includes(n)))))) throw new Error("an arc has a label mode or don't care that is not allowed");
  if (d.arcs.some((a) => a.curve != null && !Number.isFinite(a.curve))) throw new Error("an arc has a curve that is not a number");
  if (d.arcs.some((a) => a.via != null && !(Array.isArray(a.via) && a.via.every(isPoint)))) throw new Error("an arc has a corner that is not a point");
  return {
    format: FORMAT, seq: Number.isFinite(d.seq) ? d.seq : d.arcs.length,
    machine: { ...m, kind: m.kind === "mealy" ? "mealy" : "moore", title: text(m.title ?? "", 80), options },
    source: d.source ? { kind: d.source.kind, edited: !!d.source.edited } : defaultSource(),
    states: d.states.map((s) => ({ ...s, x: Number(s.x) || 0, y: Number(s.y) || 0, outputs: shape(s.outputs, m.outputs) })),
    arcs: d.arcs.map((a, i) => ({ ...a, id: String(a.id ?? `a${i + 1}`), when: Array.isArray(a.when) ? a.when.map(String) : String(a.when ?? "1"), outputs: shape(a.outputs, m.outputs) })),
  };
}

// ---- checking ----

/**
 * What stops the machine becoming tables, in plain sentences; empty when it can. The file schema is checked by the suite's
 * model (checkFsm) wherever the schema is at hand; this is what an editor can say without it.
 */
export function problems(doc) {
  const out = [], m = doc.machine;
  if (!doc.states.some((s) => s.id === m.reset)) out.push("The reset state is not a state.");
  if (m.reset_input && m.inputs.includes(m.reset_input)) out.push("The reset input is also an input.");
  for (const a of doc.arcs) {
    try { if (!Array.isArray(a.when)) parseExpr(a.when); else if (a.when.some((p) => p.length !== m.inputs.length)) throw new Error("length"); }
    catch { out.push(`The condition "${whenText(a.when)}" on ${a.from} to ${a.to} cannot be read.`); }
  }
  if (out.length) return out;
  try { toTable(toCompleteFsm(doc)); } catch (err) { out.push(String(err.message ?? err)); }
  return out;
}

// ---- the side file and reading either file ----

export const LAYOUT = "fsm-layout/0.2";
const LAYOUTS = ["fsm-layout/0.1", LAYOUT];
const arcKey = (a) => JSON.stringify([a.from, a.to, a.when]);
/** The arcs that have corners, as { from, to, when, via }: fsm/0.1 has no arc ids, so the ends and the condition name them. */
export const toCorners = (doc) => doc.arcs.filter((a) => a.via?.length).map((a) => ({ from: a.from, to: a.to, when: a.when, via: a.via }));
/** `doc` with those corners put back, each on the first matching arc that has none. */
export function withCorners(doc, corners) {
  const arcs = [...doc.arcs];
  for (const c of Array.isArray(corners) ? corners : []) {
    if (!Array.isArray(c?.via) || !c.via.every(isPoint)) continue;
    const i = arcs.findIndex((a) => !a.via && arcKey(a) === arcKey(c));
    if (i >= 0) arcs[i] = { ...arcs[i], via: c.via.map((q) => [...q]) };
  }
  return { ...doc, arcs };
}
/** The positions and arc corners as the side file's text: { schema, states: { stateId: [x, y] }, corners? }. */
export const layoutText = (doc) => {
  const corners = toCorners(doc);
  return `${JSON.stringify({ schema: LAYOUT, states: toLayout(doc), ...(corners.length ? { corners } : {}) }, null, 2)}\n`;
};
/** The positions in a side file's text; {} when it is not one (the layout then places the states). */
export function readLayout(t) {
  try { const l = JSON.parse(t); return LAYOUTS.includes(l?.schema) && l.states && typeof l.states === "object" ? l.states : {}; } catch { return {}; }
}
/** The arc corners in a side file's text; [] when there are none. */
export function readCorners(t) {
  try { const l = JSON.parse(t); return l?.schema === LAYOUT && Array.isArray(l.corners) ? l.corners : []; } catch { return []; }
}

/** What else fsm/0.1 cannot hold: { flipflop?: "sr", states?: { id: don't-care patterns }, arcs?: [{ from, to, when, curve?, labelMode?, dontCares? }] }, or null. */
export function toExtras(doc) {
  const states = Object.fromEntries(doc.states.filter((s) => s.dontCares?.length).map((s) => [s.id, s.dontCares]));
  const arcs = doc.arcs.filter((a) => a.curve != null || a.labelMode || a.dontCares?.length)
    .map((a) => ({ from: a.from, to: a.to, when: a.when, ...(a.curve != null ? { curve: a.curve } : {}), ...(a.labelMode ? { labelMode: a.labelMode } : {}), ...(a.dontCares?.length ? { dontCares: a.dontCares } : {}) }));
  const out = { ...(doc.machine.flipflop === "sr" ? { flipflop: "sr" } : {}), ...(Object.keys(states).length ? { states } : {}), ...(arcs.length ? { arcs } : {}) };
  return Object.keys(out).length ? out : null;
}
/** `doc` with those put back, each arc on the first matching one; what does not fit the machine is left out. */
export function withExtras(doc, x) {
  if (!x || typeof x !== "object") return doc;
  let d = x.flipflop === "sr" && !doc.machine.flipflop ? setMachine(doc, "flipflop", "sr") : doc;
  for (const s of doc.states) for (const p of Array.isArray(x.states?.[s.id]) ? x.states[s.id] : []) d = addStateDontCare(d, s.id, p);
  const used = new Set();
  for (const c of Array.isArray(x.arcs) ? x.arcs : []) {
    const a = c && d.arcs.find((b) => !used.has(b.id) && arcKey(b) === arcKey(c));
    if (!a) continue;
    used.add(a.id);
    if (Number.isFinite(c.curve)) d = setCurve(d, a.id, c.curve);
    d = setLabelMode(d, a.id, c.labelMode);
    for (const n of Array.isArray(c.dontCares) ? c.dontCares : []) if (a.outputs[n] === "-") d = setArcDontCare(d, a.id, n, true);
  }
  return d;
}

/** The options as the project's fsm-options.json text, until fsm/0.2 carries them; `editor` holds toExtras when there is any. */
export const optionsText = (doc) => { const editor = toExtras(doc); return `${JSON.stringify({ schema: editor ? OPTIONS_EXTRAS : OPTIONS_FORMAT, ...doc.machine.options, ...(editor ? { editor } : {}) }, null, 2)}\n`; };
/** `doc` with an fsm-options.json text put back; one that is not such a file, or does not fit, changes nothing. */
export function withOptions(doc, t) {
  let j;
  try { j = JSON.parse(t); } catch { return doc; }
  if (![OPTIONS_FORMAT, OPTIONS_EXTRAS].includes(j?.schema)) return doc;
  const { schema: _s, editor, ...o } = j, options = cleanOptions(o, doc.machine.outputs);
  return withExtras(options ? { ...doc, machine: { ...doc.machine, options } } : doc, editor);
}

/** A document from the text of an fsm/0.1 file (with the side files' texts, fsm-layout.json and fsm-options.json, if there are any) or of an editor file. */
export function readAny(t, layout = "", options = "") {
  let j;
  try { j = JSON.parse(t); } catch { throw new Error("this is not a state machine file"); }
  return FORMATS.includes(j?.format) ? parse(t) : withOptions(withCorners(fromFsm(j, readLayout(layout)), readCorners(layout)), options);
}
