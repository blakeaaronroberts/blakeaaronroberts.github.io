// The `fsm/0.2` format (0.1 files still load) and its conversions. Plain JavaScript, no dependencies,
// no file access, no drawing: browser, Node and Deno.
//
//   checkFsm(schema, fsm)              problems (empty: valid); fsm/fsm.py is the Python twin
//   migrate(fsm)                       a 0.1 file as fsm/0.2 (a copy); a 0.2 file is returned as a copy
//   resetOf(fsm)                       { state, input?, sync, level } for either version
//   encode(fsm, encoding?)             state bits and codes
//   toTable(fsm, options?)             the transition table, one row per state and input combination
//   toEquations(fsm, options?)         next-state (or excitation) and output functions (function/0.1)
//   fromEquations(equations, options?) back to an fsm, by the states reachable from the reset code
//   equivalent(a, b)                   same outputs for every input sequence from reset?
//   simulateSteps(fsm, cycles, options?) the machine run directly, two steps per clock cycle
//
// options: { encoding: { type, codes?, bits? }, flipflop: "d" | "jk" | "t" | "sr" },
// defaulting to the file's own `encoding` and `flipflop`, then binary and d.

import { parse, evaluate, variablesOf } from "../logic/expr.mjs";
import { fromTable } from "../logic/function.mjs";
import { minimize } from "../logic/qm.mjs";
import { sopFromCubes } from "../logic/function.mjs";
import { toString } from "../logic/expr.mjs";
import { validate } from "../validate/jsonschema.mjs";

/** The most variables a function/0.1 file may have. */
export const MAX_VARIABLES = 8;

const bitsOf = (r, n) => [...Array(n)].map((_, i) => String((r >> (n - 1 - i)) & 1)).join("");
/** Every combination of n inputs, as strings, in row order. */
export const combinations = (n) => [...Array(1 << n)].map((_, r) => bitsOf(r, n));
const describeCombo = (inputs, combo) => (inputs.length ? inputs.map((n, i) => `${n}=${combo[i]}`).join(" ") : "(no inputs)");

/** A predicate on input combinations for a transition's `when`. Throws on a bad condition. */
function conditionOf(when, inputs) {
  if (Array.isArray(when)) {
    for (const c of when) {
      if (c.length !== inputs.length) throw new Error(`combination "${c}" has ${c.length} characters but there are ${inputs.length} inputs`);
    }
    return (combo) => when.some((c) => [...c].every((ch, i) => ch === "-" || ch === combo[i]));
  }
  const e = parse(when);
  const unknown = variablesOf(e).filter((n) => !inputs.includes(n));
  if (unknown.length) throw new Error(`condition "${when}" uses ${unknown.join(", ")}, which ${unknown.length > 1 ? "are not inputs" : "is not an input"}`);
  return (combo) => evaluate(e, Object.fromEntries(inputs.map((n, i) => [n, Number(combo[i])]))) === 1;
}

/** The reset of either version as { state, input?, sync, level }. */
export function resetOf(fsm) {
  if (typeof fsm.reset === "string") {
    return { state: fsm.reset, ...(fsm.reset_input !== undefined ? { input: fsm.reset_input } : {}), sync: true, level: 1 };
  }
  return { state: fsm.reset.state, ...(fsm.reset.input !== undefined ? { input: fsm.reset.input } : {}), sync: fsm.reset.sync ?? true, level: fsm.reset.level ?? 1 };
}

/** A 0.1 file as fsm/0.2: `reset` becomes an object, `reset_input` moves into it. Nothing else changes. A copy. */
export function migrate(fsm) {
  const out = JSON.parse(JSON.stringify(fsm));
  if (out.schema === "fsm/0.2") return out;
  if (out.schema !== "fsm/0.1") throw new Error(`cannot migrate schema "${out.schema}": only fsm/0.1 and fsm/0.2 are known`);
  const r = resetOf(out);
  out.schema = "fsm/0.2";
  out.reset = { state: r.state, ...(r.input !== undefined ? { input: r.input } : {}), sync: true, level: 1 };
  delete out.reset_input;
  return out;
}

const ZERO_TWO = ["clock_edge", "output_kind"];

/** Number of state bits an encoding type needs for n states. */
export function widthFor(type, n, codes) {
  if (type === "one_hot") return n;
  if (type === "user") return Object.values(codes ?? {})[0]?.length ?? 0;
  return Math.max(1, Math.ceil(Math.log2(n)));
}

/**
 * The state encoding: { type, width, bits, codes: { state: code }, stateOf: { code: state } }.
 * `encoding` overrides the file's own; default binary.
 */
export function encode(fsm, encoding = fsm.encoding ?? { type: "binary" }) {
  const states = fsm.states.map((s) => s.id);
  const n = states.length;
  const type = encoding.type ?? "binary";
  const width = widthFor(type, n, encoding.codes);
  const codes = {};
  states.forEach((s, i) => {
    if (type === "binary") codes[s] = bitsOf(i, width);
    else if (type === "gray") codes[s] = bitsOf(i ^ (i >> 1), width);
    else if (type === "one_hot") codes[s] = bitsOf(1 << i, width);
    else if (type === "user") {
      if (!encoding.codes?.[s]) throw new Error(`user encoding has no code for state "${s}"`);
      codes[s] = encoding.codes[s];
    } else throw new Error(`unknown encoding type "${type}"`);
  });
  const bits = encoding.bits ?? [...Array(width)].map((_, i) => `S${width - 1 - i}`);
  if (bits.length !== width) throw new Error(`encoding names ${bits.length} bits but the codes have ${width}`);
  const clash = bits.filter((b) => fsm.inputs.includes(b) || fsm.outputs.includes(b) || b === fsm.reset_input);
  if (clash.length) throw new Error(`state bit name ${clash.join(", ")} is also an input or output; name the bits with encoding.bits`);
  const stateOf = Object.fromEntries(Object.entries(codes).map(([s, c]) => [c, s]));
  if (Object.keys(stateOf).length !== n) throw new Error("two states have the same code");
  return { type, width, bits, codes, stateOf };
}

/**
 * Check an fsm object: the schema, then everything it cannot say. Returns a
 * list of problems; empty means valid.
 */
export function checkFsm(schema, fsm) {
  const problems = validate(schema, fsm).map((e) => `${e.path || "(top level)"} ${e.message}`);
  if (problems.length) return problems;

  const v2 = fsm.schema === "fsm/0.2";
  if (!v2) {
    for (const k of ZERO_TWO) if (fsm[k] !== undefined) problems.push(`/${k} needs schema fsm/0.2`);
    if (typeof fsm.reset !== "string") problems.push("/reset as an object needs schema fsm/0.2");
    if (fsm.flipflop === "sr") problems.push('/flipflop "sr" needs schema fsm/0.2');
    fsm.transitions.forEach((t, i) => { if (t.dont_care !== undefined) problems.push(`/transitions/${i}/dont_care needs schema fsm/0.2`); });
  } else {
    if (typeof fsm.reset === "string") problems.push("/reset must be an object { state, input?, sync?, level? } in fsm/0.2");
    if (fsm.reset_input !== undefined) problems.push("/reset_input is fsm/0.1 only: use reset.input in fsm/0.2");
  }
  if (problems.length) return problems;
  const rst = resetOf(fsm);

  const ids = fsm.states.map((s) => s.id);
  const seen = new Set();
  ids.forEach((id, i) => {
    if (seen.has(id)) problems.push(`/states/${i} repeats the state id "${id}"`);
    seen.add(id);
  });
  const rpath = v2 ? "/reset/state" : "/reset";
  if (!seen.has(rst.state)) problems.push(`${rpath} "${rst.state}" is not a state`);
  if (rst.input !== undefined && fsm.inputs.includes(rst.input)) {
    problems.push(`${v2 ? "/reset/input" : "/reset_input"} "${rst.input}" is also listed in inputs`);
  }
  const moore = fsm.kind === "moore";
  const ok = fsm.output_kind;
  if (ok === "moore" && fsm.kind !== "moore") problems.push('/output_kind "moore" needs kind "moore"');
  if (ok === "mealy" && fsm.kind !== "mealy") problems.push('/output_kind "mealy" needs kind "mealy"');
  if (ok === "mixed" && fsm.kind !== "mealy") problems.push('/output_kind "mixed" is saved as a Mealy machine: kind must be "mealy"');
  const sameKeys = (o) => {
    const keys = Object.keys(o ?? {});
    const missing = fsm.outputs.filter((n) => !keys.includes(n));
    const extra = keys.filter((n) => !fsm.outputs.includes(n));
    return [missing, extra];
  };
  fsm.states.forEach((s, i) => {
    if (!moore && s.outputs !== undefined) problems.push(`/states/${i} has outputs, but a Mealy machine's outputs sit on transitions`);
    if (moore && fsm.outputs.length) {
      const [missing, extra] = sameKeys(s.outputs);
      if (missing.length) problems.push(`/states/${i} ("${s.id}") does not give output ${missing.join(", ")}`);
      if (extra.length) problems.push(`/states/${i} ("${s.id}") gives ${extra.join(", ")}, which ${extra.length > 1 ? "are not outputs" : "is not an output"}`);
    }
  });
  const conditions = fsm.transitions.map((t, i) => {
    if (!seen.has(t.from)) problems.push(`/transitions/${i}/from "${t.from}" is not a state`);
    if (t.dont_care) {
      if (t.to !== undefined) problems.push(`/transitions/${i} is a don't care and has no "to"`);
      if (t.outputs !== undefined) problems.push(`/transitions/${i} is a don't care and has no outputs`);
    } else if (t.to === undefined) problems.push(`/transitions/${i} has no "to" and is not marked dont_care`);
    else if (!seen.has(t.to)) problems.push(`/transitions/${i}/to "${t.to}" is not a state`);
    if (moore && t.outputs !== undefined) problems.push(`/transitions/${i} has outputs, but a Moore machine's outputs sit on states`);
    if (!moore && fsm.outputs.length && !t.dont_care) {
      const [missing, extra] = sameKeys(t.outputs);
      if (missing.length) problems.push(`/transitions/${i} does not give output ${missing.join(", ")}`);
      if (extra.length) problems.push(`/transitions/${i} gives ${extra.join(", ")}, which ${extra.length > 1 ? "are not outputs" : "is not an output"}`);
    }
    try {
      return conditionOf(t.when, fsm.inputs);
    } catch (err) {
      problems.push(`/transitions/${i}/when: ${err.message}`);
      return null;
    }
  });
  const stay = fsm.unlisted === "stay";
  if (stay && !moore) problems.push(`/unlisted "stay" is for Moore machines only: a Mealy stay would need outputs`);

  if (fsm.encoding) {
    const e = fsm.encoding;
    if (e.type === "user") {
      const codes = e.codes ?? {};
      for (const id of ids) if (!(id in codes)) problems.push(`/encoding/codes has no code for state "${id}"`);
      for (const k of Object.keys(codes)) if (!seen.has(k)) problems.push(`/encoding/codes names "${k}", which is not a state`);
      const lengths = new Set(Object.values(codes).map((c) => c.length));
      if (lengths.size > 1) problems.push("/encoding/codes are not all the same length");
      const byCode = new Map();
      for (const [k, c] of Object.entries(codes)) {
        if (byCode.has(c)) problems.push(`/encoding/codes gives "${byCode.get(c)}" and "${k}" the same code ${c}`);
        byCode.set(c, k);
      }
    } else if (e.codes !== undefined) {
      problems.push(`/encoding/codes is for type "user" only`);
    }
    if (e.bits !== undefined) {
      const width = widthFor(e.type, ids.length, e.codes);
      if (e.bits.length !== width) problems.push(`/encoding/bits names ${e.bits.length} bits but the encoding has ${width}`);
      for (const b of e.bits) {
        if (fsm.inputs.includes(b) || b === rst.input) problems.push(`/encoding/bits "${b}" is also an input`);
        else if (fsm.outputs.includes(b)) problems.push(`/encoding/bits "${b}" is also an output`);
      }
    }
  }

  // Complete and not overlapping, per state and input combination.
  if (problems.length === 0) {
    for (const s of ids) {
      const mine = fsm.transitions.map((t, i) => [t, i]).filter(([t]) => t.from === s);
      for (const combo of combinations(fsm.inputs.length)) {
        const hits = mine.filter(([, i]) => conditions[i](combo)).map(([, i]) => i);
        if (hits.length === 0 && !stay) problems.push(`state "${s}", inputs ${describeCombo(fsm.inputs, combo)}: no transition`);
        if (hits.length > 1) problems.push(`state "${s}", inputs ${describeCombo(fsm.inputs, combo)}: transitions ${hits.join(" and ")} both apply`);
      }
    }
  }
  return problems;
}

/**
 * The machine as a function: next(state, combo) and outputs(state, combo).
 * Assumes a valid fsm (see checkFsm). On a dont_care transition next() is
 * null and a Mealy machine's outputs are all "-".
 */
export function behaviour(fsm) {
  const conditions = fsm.transitions.map((t) => conditionOf(t.when, fsm.inputs));
  const stateById = new Map(fsm.states.map((s) => [s.id, s]));
  function step(state, combo) {
    const i = fsm.transitions.findIndex((t, k) => t.from === state && conditions[k](combo));
    if (i < 0) {
      if (fsm.unlisted === "stay") return { to: state, outputs: stateById.get(state).outputs ?? {} };
      throw new Error(`state "${state}", inputs ${describeCombo(fsm.inputs, combo)}: no transition`);
    }
    const t = fsm.transitions[i];
    if (t.dont_care) return { to: null, outputs: fsm.kind === "mealy" ? Object.fromEntries(fsm.outputs.map((n) => [n, "-"])) : stateById.get(state).outputs ?? {} };
    return { to: t.to, outputs: fsm.kind === "mealy" ? t.outputs ?? {} : stateById.get(state).outputs ?? {} };
  }
  return {
    next: (state, combo) => step(state, combo).to,
    outputs: (state, combo) => (fsm.kind === "moore" ? stateById.get(state).outputs ?? {} : step(state, combo).outputs),
  };
}

function settings(fsm, options) {
  const enc = encode(fsm, options.encoding ?? fsm.encoding ?? { type: "binary" });
  const flipflop = options.flipflop ?? fsm.flipflop ?? "d";
  if (!["d", "jk", "t", "sr"].includes(flipflop)) throw new Error(`unknown flip-flop type "${flipflop}"`);
  return { enc, flipflop };
}

/**
 * The transition table: one row per state and input combination, with the
 * next state, both codes and the outputs.
 */
export function toTable(fsm, options = {}) {
  const { enc } = settings(fsm, options);
  const m = behaviour(fsm);
  const rows = [];
  for (const s of fsm.states) {
    for (const combo of combinations(fsm.inputs.length)) {
      const to = m.next(s.id, combo);
      rows.push({ state: s.id, code: enc.codes[s.id], inputs: combo, next: to ?? "-", next_code: to === null ? "-".repeat(enc.width) : enc.codes[to], outputs: { ...m.outputs(s.id, combo) } });
    }
  }
  return { inputs: fsm.inputs, outputs: fsm.outputs, bits: enc.bits, codes: enc.codes, rows };
}

/** Excitation for one flip-flop bit going from q to next. */
const EXCITE = {
  d: (q, n) => ({ D: n }),
  jk: (q, n) => (q === "0" ? { J: n, K: "-" } : { J: "-", K: n === "1" ? "0" : "1" }),
  t: (q, n) => ({ T: q === n ? "0" : "1" }),
  // 0 to 0: S=0, R=-; 0 to 1: S=1, R=0; 1 to 0: S=0, R=1; 1 to 1: S=-, R=0.
  sr: (q, n) => (q === "0" ? { S: n, R: n === "1" ? "0" : "-" } : { S: n === "1" ? "-" : "0", R: n === "1" ? "0" : "1" }),
};
/** The excitation functions' names for a bit. */
const excitationNames = (flipflop, bit) =>
  flipflop === "d" ? [[`${bit}_next`, "D"]] : flipflop === "jk" ? [[`J_${bit}`, "J"], [`K_${bit}`, "K"]] : flipflop === "sr" ? [[`S_${bit}`, "S"], [`R_${bit}`, "R"]] : [[`T_${bit}`, "T"]];

/**
 * Next-state (or excitation) and output equations as function/0.1 objects.
 * Codes no state uses are don't cares. Variables: the state bits, then the
 * inputs, then the reset input (next-state functions); outputs use the state
 * bits (Moore) or the state bits and the inputs (Mealy).
 */
export function toEquations(fsm, options = {}) {
  const { enc, flipflop } = settings(fsm, options);
  const m = behaviour(fsm);
  const rst = resetOf(fsm);
  if (!rst.sync && rst.input !== undefined) throw new Error("an asynchronous reset is not in the equations: it acts on the flip-flops, not on the next-state functions");
  const reset = rst.input !== undefined ? [rst.input] : [];
  const nextVars = [...enc.bits, ...fsm.inputs, ...reset];
  const outVars = fsm.kind === "moore" ? [...enc.bits] : [...enc.bits, ...fsm.inputs];
  for (const vars of [nextVars, outVars]) {
    if (vars.length > MAX_VARIABLES) throw new Error(`${vars.length} variables (${vars.join(", ")}) is more than a function file holds (${MAX_VARIABLES})`);
  }
  const w = enc.width;
  const k = fsm.inputs.length;
  const resetCode = enc.codes[rst.state];

  const next = [];
  enc.bits.forEach((bit, b) => {
    for (const [name, pin] of excitationNames(flipflop, bit)) {
      let table = "";
      for (const row of combinations(nextVars.length)) {
        const code = row.slice(0, w);
        const state = enc.stateOf[code];
        if (state === undefined) { table += "-"; continue; }
        const combo = row.slice(w, w + k);
        const active = reset.length && row[w + k] === String(rst.level);
        const to = active ? null : m.next(state, combo);
        if (!active && to === null) { table += "-"; continue; }
        const toCode = active ? resetCode : enc.codes[to];
        table += EXCITE[flipflop](code[b], toCode[b])[pin];
      }
      next.push(fromTable({ id: `${fsm.id}_${name}`, variables: nextVars, table, output: name, title: `${name} for ${fsm.id}` }));
    }
  });

  const outputs = fsm.outputs.map((name) => {
    let table = "";
    for (const row of combinations(outVars.length)) {
      const state = enc.stateOf[row.slice(0, w)];
      table += state === undefined ? "-" : m.outputs(state, row.slice(w))[name];
    }
    return fromTable({ id: `${fsm.id}_${name}`, variables: outVars, table, output: name, title: `${name} for ${fsm.id}` });
  });

  return {
    fsm: fsm.id, kind: fsm.kind, inputs: [...fsm.inputs], outputs: [...fsm.outputs],
    ...(rst.input !== undefined ? { reset_input: rst.input } : {}),
    ...(rst.input !== undefined && rst.level !== 1 ? { reset_level: rst.level } : {}),
    flipflop, encoding: enc.type, bits: enc.bits, codes: enc.codes, reset_code: resetCode,
    next, output_functions: outputs,
  };
}

/** Evaluate a function object on a row: the table where it is defined, else its first minimal SOP (what the circuit builds). */
function valueOf(fn, row) {
  const r = parseInt(row, 2);
  const ch = fn.table[r];
  if (ch !== "-") return { value: ch, dontCare: false };
  const e = parse(fn.minimal?.sop?.[0] ?? fn.sop);
  const env = Object.fromEntries(fn.variables.map((n, i) => [n, Number(row[i])]));
  return { value: String(evaluate(e, env)), dontCare: true };
}

/** Condition text for a set of input combinations: the first minimal SOP over the inputs ("1" for all). */
function conditionText(combos, inputs) {
  if (inputs.length === 0) return "1";
  const set = new Set(combos);
  const table = combinations(inputs.length).map((c) => (set.has(c) ? "1" : "0")).join("");
  return toString(sopFromCubes(minimize(table).sop.covers[0], inputs));
}

/**
 * Equations back to an fsm. `eq` has the shape toEquations returns (bits,
 * inputs, outputs, kind, flipflop, reset_code, next, output_functions,
 * optional reset_input). The states are the codes reachable from the reset
 * code; their names come from options.names (code to id) or eq.codes, or
 * default to "S" and the code. Returns { fsm, report } where report lists
 * unreachable codes and reachable rows that fell on a don't care.
 */
export function fromEquations(eq, options = {}) {
  const w = eq.bits.length;
  const k = eq.inputs.length;
  const names = options.names ?? Object.fromEntries(Object.entries(eq.codes ?? {}).map(([s, c]) => [c, s]));
  const nameOf = (code) => names[code] ?? `S${code}`;
  const report = { unreachable: [], dont_cares: [], reset_problems: [] };
  const byName = (list, wanted) => Object.fromEntries(list.map((f) => [f.output, f]));
  const nextFns = byName(eq.next);
  const outFns = byName(eq.output_functions);
  const hasReset = eq.reset_input !== undefined;

  function nextCode(code, combo, rst) {
    const row = code + combo + (hasReset ? rst : "");
    let out = "";
    eq.bits.forEach((bit, b) => {
      const get = (name) => {
        const f = nextFns[name];
        if (!f) throw new Error(`no equation for ${name}`);
        const v = valueOf(f, row);
        if (v.dontCare) report.dont_cares.push({ function: name, state: nameOf(code), inputs: combo });
        return v.value;
      };
      const q = code[b];
      if (eq.flipflop === "d") out += get(`${bit}_next`);
      else if (eq.flipflop === "sr") { const sv = get(`S_${bit}`), rv = get(`R_${bit}`); out += sv === "1" ? "1" : rv === "1" ? "0" : q; }
      else if (eq.flipflop === "t") out += get(`T_${bit}`) === "1" ? (q === "1" ? "0" : "1") : q;
      // A JK flip-flop reads only J when Q is 0 and only K when Q is 1.
      else out += q === "0" ? get(`J_${bit}`) : get(`K_${bit}`) === "1" ? "0" : "1";
    });
    return out;
  }
  function outputsAt(code, combo) {
    const row = eq.kind === "moore" ? code : code + combo;
    return Object.fromEntries(eq.outputs.map((n) => [n, valueOf(outFns[n], row).value]));
  }

  const order = [eq.reset_code];
  const seen = new Set(order);
  const edges = new Map();
  for (let i = 0; i < order.length; i++) {
    const code = order[i];
    const list = [];
    for (const combo of combinations(k)) {
      const to = nextCode(code, combo, String(1 - (eq.reset_level ?? 1)));
      list.push({ combo, to, outputs: eq.kind === "mealy" ? outputsAt(code, combo) : null });
      if (!seen.has(to)) { seen.add(to); order.push(to); }
      if (hasReset) {
        const r = nextCode(code, combo, String(eq.reset_level ?? 1));
        if (r !== eq.reset_code) report.reset_problems.push({ state: nameOf(code), inputs: combo, goes_to: nameOf(r) });
      }
    }
    edges.set(code, list);
  }
  for (const code of combinations(w)) if (!seen.has(code)) report.unreachable.push({ code, name: names[code] ?? null });

  const states = order.map((code) => {
    const s = { id: nameOf(code) };
    if (eq.kind === "moore") s.outputs = outputsAt(code, "");
    return s;
  });
  const transitions = [];
  for (const code of order) {
    const groups = new Map();
    for (const e of edges.get(code)) {
      const key = `${e.to}|${JSON.stringify(e.outputs)}`;
      if (!groups.has(key)) groups.set(key, { to: e.to, outputs: e.outputs, combos: [] });
      groups.get(key).combos.push(e.combo);
    }
    for (const g of groups.values()) {
      const t = { from: nameOf(code), to: nameOf(g.to), when: conditionText(g.combos, eq.inputs) };
      if (g.outputs) t.outputs = g.outputs;
      transitions.push(t);
    }
  }
  const fsm = { schema: "fsm/0.1", id: options.id ?? eq.fsm ?? "fsm", kind: eq.kind, inputs: [...eq.inputs], outputs: [...eq.outputs], states, reset: nameOf(eq.reset_code) };
  // fsm/0.1 unless the machine needs a 0.2 field (an active-low reset or SR flip-flops).
  if (eq.flipflop === "sr" || (hasReset && (eq.reset_level ?? 1) !== 1)) {
    fsm.schema = "fsm/0.2";
    fsm.reset = { state: fsm.reset, ...(hasReset ? { input: eq.reset_input } : {}), sync: true, level: eq.reset_level ?? 1 };
  } else if (hasReset) fsm.reset_input = eq.reset_input;
  fsm.transitions = transitions;
  fsm.encoding = { type: "user", codes: Object.fromEntries(order.map((c) => [nameOf(c), c])), bits: [...eq.bits] };
  fsm.flipflop = eq.flipflop;
  return { fsm, report };
}

/**
 * Do two machines with the same inputs and outputs behave the same from reset?
 * Outputs a machine leaves as don't care ("-") match anything. Returns
 * { equal: true } or { equal: false, path, reason } (the input combinations
 * from reset that show the difference).
 */
export function equivalent(a, b) {
  if (a.kind !== b.kind) return { equal: false, path: [], reason: "one is Moore and one is Mealy" };
  if (a.inputs.join() !== b.inputs.join() || a.outputs.join() !== b.outputs.join()) return { equal: false, path: [], reason: "inputs or outputs differ" };
  const ma = behaviour(a), mb = behaviour(b);
  const differ = (oa, ob) => a.outputs.find((n) => oa[n] !== "-" && ob[n] !== "-" && oa[n] !== ob[n]);
  const ra = resetOf(a).state, rb = resetOf(b).state;
  const queue = [[ra, rb, []]];
  const seen = new Set([`${ra}|${rb}`]);
  while (queue.length) {
    const [sa, sb, path] = queue.shift();
    for (const combo of combinations(a.inputs.length)) {
      const bad = differ(ma.outputs(sa, combo), mb.outputs(sb, combo));
      if (bad) return { equal: false, path: [...path, combo], reason: `output ${bad} differs in states ${sa} and ${sb}` };
      const na = ma.next(sa, combo), nb = mb.next(sb, combo);
      if (na === null || nb === null) continue; // a don't care matches anything
      const key = `${na}|${nb}`;
      if (!seen.has(key)) { seen.add(key); queue.push([na, nb, [...path, combo]]); }
    }
  }
  return { equal: true };
}

/**
 * Run the machine directly. `cycles` is a list of input objects ({ A: "1" },
 * including the reset input if there is one), one per clock cycle. Two steps
 * per cycle, as toScenario writes them: the clock low with the cycle's inputs,
 * then the clock high (the edge). Each step gives the state and the outputs
 * after it settles.
 */
export function simulateSteps(fsm, cycles) {
  const m = behaviour(fsm);
  const rst = resetOf(fsm);
  let state = rst.state;
  const steps = [];
  for (const values of cycles) {
    const combo = fsm.inputs.map((n) => values[n]).join("");
    if (!/^[01]*$/.test(combo) || combo.length !== fsm.inputs.length) throw new Error(`cycle inputs must give every input a 0 or 1: ${JSON.stringify(values)}`);
    steps.push({ state, outputs: { ...m.outputs(state, combo) } });
    const next = rst.input !== undefined && values[rst.input] === String(rst.level) ? rst.state : m.next(state, combo);
    if (next === null) throw new Error(`state "${state}", inputs ${describeCombo(fsm.inputs, combo)}: a don't care, the machine has no defined next state`);
    state = next;
    steps.push({ state, outputs: { ...m.outputs(state, combo) } });
  }
  return steps;
}
