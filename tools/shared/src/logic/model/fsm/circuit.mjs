// fsm to circuit, scenario and a trace with state names.
//
//   toCircuit(fsm, options?)                 circuit/0.2: D flip-flops, next-state and output logic
//   toScenario(fsm, cycles, options)         scenario/0.2: the reset state as `initial`, two steps per cycle
//   withStates(trace, fsm, options?)         the trace plus `state` (the state name at every step)
//
// Approved elements only: d_flipflop, and_gate, or_gate (2 inputs each),
// not_gate, vdd and ground. JK and T circuits are refused while their symbols
// are drafts. The logic is each equation's first minimal SOP; a complemented
// state bit comes from the flip-flop's Qn. The layout is a plain arrangement by
// logic level, a starting point for the editor (as logic/circuit.mjs), not a
// drawing.

import { parse, key as keyOf } from "../logic/expr.mjs";
import { encode, toEquations, resetOf } from "./fsm.mjs";

const COLUMN = 16;
const ROW = 8;
const CLOCK = "CLK";

const latexName = (name) => name.replace(/^([A-Za-z]+)_?([0-9]+)$/, "$1_{$2}");

/** The net that holds port `id` in a circuit (outputs share their source's net). */
export const netOfPort = (circuit, id) => Object.keys(circuit.nets).find((n) => circuit.nets[n].includes(id));

/** The flip-flop id for a state bit. */
export const flipflopId = (bit) => `ff_${bit}`;

/**
 * Build the circuit. options: { id, title, encoding } (encoding overrides the
 * file's own). Returns circuit/0.2.
 */
export function toCircuit(fsm, options = {}) {
  const flipflop = options.flipflop ?? fsm.flipflop ?? "d";
  if (flipflop !== "d") throw new Error(`a ${flipflop.toUpperCase()} circuit needs the ${flipflop}_flipflop symbol, which is still a draft; use D flip-flops`);
  const eq = toEquations(fsm, { encoding: options.encoding, flipflop: "d" });
  const names = [...fsm.inputs, ...(resetOf(fsm).input ? [resetOf(fsm).input] : []), ...fsm.outputs, ...eq.bits];
  if (names.includes(CLOCK)) throw new Error(`the name ${CLOCK} is taken by the clock input`);
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) throw new Error(`the name ${dup} is used twice (inputs, outputs and state bits share one name space in the circuit)`);

  const elements = []; // { id, type, level }
  const readers = new Map(); // source ref -> [reader refs]
  const level = new Map(); // source ref -> logic level
  const connect = (source, reader) => {
    if (!readers.has(source)) readers.set(source, []);
    readers.get(source).push(reader);
  };
  // Sources: input ports and the flip-flops (Q, and Qn for a complemented bit).
  const inputs = [...fsm.inputs, ...(resetOf(fsm).input ? [resetOf(fsm).input] : [])];
  for (const n of inputs) level.set(n, 0);
  for (const b of eq.bits) {
    elements.push({ id: flipflopId(b), type: "d_flipflop", level: 0 });
    level.set(`${flipflopId(b)}.Q`, 0);
    level.set(`${flipflopId(b)}.Qn`, 0);
    connect(CLOCK, `${flipflopId(b)}.CLK`);
  }
  let count = 0;
  const memo = new Map(); // expression key -> source ref
  function gate(type, sources) {
    const id = `g${++count}`;
    const pins = sources.length === 1 ? ["A"] : ["A", "B"];
    sources.forEach((s, i) => connect(s, `${id}.${pins[i]}`));
    const lv = 1 + Math.max(...sources.map((s) => level.get(s)));
    elements.push({ id, type, level: lv });
    level.set(`${id}.Y`, lv);
    return `${id}.Y`;
  }
  function constant(v) {
    const id = v === 1 ? "vdd" : "gnd";
    if (!elements.some((e) => e.id === id)) {
      elements.push({ id, type: v === 1 ? "vdd" : "ground", level: 0 });
      level.set(`${id}.1`, 0);
    }
    return `${id}.1`;
  }
  const isBit = (name) => eq.bits.includes(name);
  function build(n) {
    const k = keyOf(n);
    if (memo.has(k)) return memo.get(k);
    let out;
    switch (n.t) {
      case "var": out = isBit(n.name) ? `${flipflopId(n.name)}.Q` : n.name; break;
      case "const": out = constant(n.v); break;
      case "not":
        out = n.a.t === "var" && isBit(n.a.name) ? `${flipflopId(n.a.name)}.Qn` : gate("not_gate", [build(n.a)]);
        break;
      case "and": case "or": {
        const type = n.t === "and" ? "and_gate" : "or_gate";
        const tree = (list) => {
          if (list.length === 1) return list[0];
          const mid = Math.ceil(list.length / 2);
          return gate(type, [tree(list.slice(0, mid)), tree(list.slice(mid))]);
        };
        out = tree(n.args.map(build));
        break;
      }
      default: throw new Error(`unexpected node ${n.t} in a minimal SOP`);
    }
    memo.set(k, out);
    return out;
  }
  const first = (fn) => parse(fn.minimal.sop[0]);
  eq.bits.forEach((b) => connect(build(first(eq.next.find((f) => f.output === `${b}_next`))), `${flipflopId(b)}.D`));
  fsm.outputs.forEach((name) => connect(build(first(eq.output_functions.find((f) => f.output === name))), name));

  // Positions: one column per level; ports to the left and right.
  const perLevel = new Map();
  const placed = elements.map((e) => {
    const k = perLevel.get(e.level) ?? 0;
    perLevel.set(e.level, k + 1);
    return { id: e.id, type: e.type, at: [e.level * COLUMN, -k * ROW] };
  });
  const last = Math.max(0, ...elements.map((e) => e.level));
  const ports = [
    { id: CLOCK, dir: "in", at: [-COLUMN, 0], label: `$\\mathit{${CLOCK}}$`, side: "left" },
    ...inputs.map((n, i) => ({ id: n, dir: "in", at: [-COLUMN, -(i + 1) * ROW], label: `$${latexName(n)}$`, side: "left" })),
    ...fsm.outputs.map((n, i) => ({ id: n, dir: "out", at: [(last + 1) * COLUMN, -i * ROW], label: `$\\mathit{${n.replace(/_/g, "\\_")}}$`, side: "right" })),
  ];

  const nets = {};
  const wires = [];
  const netName = (source) => {
    if (!source.includes(".")) return source;
    const [el, pin] = source.split(".");
    const bit = eq.bits.find((b) => flipflopId(b) === el);
    if (bit) return pin === "Q" ? bit : `${bit}_n`;
    return `n_${el}`;
  };
  // A gate output that drives an output port is named after that output.
  const outputSet = new Set(fsm.outputs);
  for (const [source, rs] of readers) {
    const port = rs.find((r) => outputSet.has(r));
    nets[source.startsWith("g") && port ? port : netName(source)] = [source, ...rs];
    rs.forEach((r) => wires.push({ id: `w${wires.length + 1}`, from: source, to: r }));
  }
  // Every state bit gets its own net (so the trace shows it), used or not.
  for (const b of eq.bits) if (!(b in nets)) nets[b] = [`${flipflopId(b)}.Q`];
  for (const n of inputs) if (!(n in nets)) nets[n] = [n];

  const circuit = { schema: "circuit/0.2", id: options.id ?? `${fsm.id}_circuit` };
  circuit.title = options.title ?? `${fsm.title ?? fsm.id}: state register and logic`;
  Object.assign(circuit, { grid_cm: 0.25, elements: placed, ports, wires, nets });
  return circuit;
}

/**
 * A scenario/0.2 for the circuit: `initial` puts every flip-flop at the reset
 * code; each cycle is two steps, the clock low with that cycle's inputs, then
 * the clock high. options: { id, circuit (path), circuit_id, encoding }.
 */
export function toScenario(fsm, cycles, options = {}) {
  const enc = encode(fsm, options.encoding ?? fsm.encoding ?? { type: "binary" });
  const inputs = [...fsm.inputs, ...(resetOf(fsm).input ? [resetOf(fsm).input] : [])];
  const code = enc.codes[resetOf(fsm).state];
  const s = {
    schema: "scenario/0.2",
    id: options.id ?? `${fsm.id}_run`,
    title: options.title ?? `${fsm.title ?? fsm.id}: ${cycles.length} clock cycles from reset`,
    circuit: options.circuit ?? `${fsm.id}_circuit.json`,
  };
  if (options.circuit_id) s.circuit_id = options.circuit_id;
  s.inputs = [CLOCK, ...inputs];
  s.initial = Object.fromEntries(enc.bits.map((b, i) => [flipflopId(b), code[i]]));
  s.steps = [];
  cycles.forEach((values, k) => {
    s.steps.push({ label: `cycle ${k}`, duration: 1, values: { [CLOCK]: "0", ...Object.fromEntries(inputs.map((n) => [n, values[n]])) } });
    s.steps.push({ duration: 1, values: { [CLOCK]: "1" } });
  });
  return s;
}

/**
 * The trace with `state`: the fsm id, the state bit signals, the codes and the
 * state name at the end of every step (null where the bits match no state).
 */
export function withStates(trace, fsm, options = {}) {
  const enc = encode(fsm, options.encoding ?? fsm.encoding ?? { type: "binary" });
  const names = trace.steps.map((st) => enc.stateOf[enc.bits.map((b) => st.values[b]).join("")] ?? null);
  return { ...trace, state: { fsm: fsm.id, bits: [...enc.bits], codes: { ...enc.codes }, names } };
}
