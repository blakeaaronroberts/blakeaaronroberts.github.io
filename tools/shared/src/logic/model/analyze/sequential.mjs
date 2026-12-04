// A clocked circuit read back as a state machine (CM5; plan: the site's
// proposals/wb1-fsm-plan.md, sections 2, 3 and 6).
//
//   circuitToFsm(circuit, { start }) -> { verdict, storage, clock, reset, names, kind,
//                                         equations, excitation, fsm, report }
//
// The state variables are the Q pins of the one-bit flip-flops (d_flipflop,
// d_flipflop_sr, jk_flipflop, t_flipflop). For every state code and input
// combination the simulator runs one clock cycle: `initial` sets each
// flip-flop to its bit of the code, step 0 holds the clock idle with the
// combination (outputs and flip-flop input pins are read there), step 1 makes
// the edge (each Q is read there). So the simulator's own clock rule, X rules,
// CE and asynchronous controls apply; nothing here models a flip-flop twice.
// The next-state and output tables go to fsm/fromEquations, which keeps the
// states reachable from the start code and lists the others.
//
// Refused, with a reason: no flip-flop; latches and gate loops (not yet,
// Blake's D3); word storage and memories; tri-state or unsimulated elements;
// more than one clock net or edge, a clock through a gate, a clock read as
// data; an asynchronous control driven by logic; more than 8 state bits and
// inputs together; a next-state or flip-flop input bit that is X or Z.
// An output that is X or Z is a don't care, counted in the report.
//
// JavaScript only, as the simulator (DECISIONS.md, 2026-11-23).

import { MODELS, CONNECTORS, outputPins } from "../sim/logic.mjs";
import { simulate } from "../sim/simulate.mjs";
import { flatten } from "../sim/flatten.mjs";
import { isWide } from "../sim/words.mjs";
import { fromTable } from "../logic/function.mjs";
import { isVariableName } from "../logic/expr.mjs";
import { fromEquations, combinations, MAX_VARIABLES } from "../fsm/fsm.mjs";
import { analyze, ordered, STORAGE_TYPES } from "./combinational.mjs";

const LOW = { PREn: { inactive: "1", active: "0" }, CLRn: { inactive: "1", active: "0" } };
const HIGH = { SET: { inactive: "0", active: "1" }, RST: { inactive: "0", active: "1" } };

/** The flip-flops read as state bits: their data pins and asynchronous controls. */
export const FLIPFLOPS = {
  d_flipflop: { data: ["D"], async: LOW },
  d_flipflop_sr: { data: ["D"], async: HIGH },
  jk_flipflop: { data: ["J", "K"], async: LOW },
  t_flipflop: { data: ["T"], async: LOW },
};
/** Level-sensitive storage: not analysed as a state machine yet (D3). */
export const LATCHES = new Set(["sr_latch", "d_latch"]);
/** Constant drivers that may sit on a clock or control net. */
const CONSTANTS = new Set(["vdd", "ground"]);
const ID = /^[A-Za-z][A-Za-z0-9_]*$/;

/** The label shown for a flip-flop: `ff_state1` (from the SystemVerilog importer) is state[1]. */
function labelOf(id) {
  const many = /^ff_(.+?)(\d+)$/.exec(id);
  if (many) return `${many[1]}[${many[2]}]`;
  const one = /^ff_(.+)$/.exec(id);
  return one ? one[1] : id;
}

function refusal(reasons, partial = {}) {
  return {
    verdict: { stateMachine: false, reasons },
    storage: partial.storage ?? null, clock: partial.clock ?? null, reset: null, names: partial.names ?? {},
    kind: null, equations: null, excitation: null, fsm: null, report: null,
  };
}

/**
 * Read a clocked circuit as a finite state machine.
 *
 * options.start: the start code (a string of 0 and 1, one per state bit, most
 * significant first) used when no reset is found; default all zeros. A found
 * synchronous or asynchronous reset gives the start code instead
 * (report.start_ignored says so).
 *
 * Returns { verdict, storage, clock, reset, names, kind, equations, excitation, fsm, report }:
 *   verdict     { stateMachine, reasons: [{ kind, message, element?, pin?, ... }] }
 *   storage     [{ variable, element, type, label, edge }] most significant first (element order)
 *   clock       { port, edge, net }
 *   reset       { kind: "none", code } | { kind: "sync", input, code } | { kind: "async", ports, pins, code }
 *   names       variable, stand-in or output name -> the name to show
 *   kind        "moore" | "mealy"
 *   equations   the shape fsm/toEquations returns (flipflop "d": `${bit}_next` per bit)
 *   excitation  [{ element, pin, bit, function }] one per wired data pin and CE
 *   fsm         fsm/0.1 (states S<code>, user encoding), from fromEquations
 *   report      fromEquations' report plus { probes, start, reachable, unknown_outputs, mealy?, start_ignored? }
 * Everything but verdict (and what was found before the refusal) is null when refused.
 */
export function circuitToFsm(circuit, options = {}) {
  let c;
  try {
    c = flatten(circuit);
  } catch (err) {
    return refusal([{ kind: "invalid", message: err.message }]);
  }
  const elements = c.elements ?? [];
  const byId = new Map(elements.map((e) => [e.id, e]));

  // ---- what kind of storage -------------------------------------------------------
  const reasons = [];
  const flops = [];
  for (const e of elements) {
    if (CONNECTORS.has(e.type)) continue;
    const model = MODELS[e.type];
    if (FLIPFLOPS[e.type]) flops.push(e);
    else if (LATCHES.has(e.type)) {
      reasons.push({ kind: "latch", element: e.id, message: `${e.id} is a ${e.type}; latches are not analyzed as state machines yet` });
    } else if (model?.sequential || STORAGE_TYPES.has(e.type)) {
      reasons.push({ kind: "word_storage", element: e.id, message: `${e.id} is a ${e.type}; registers, counters and memories are not analyzed as state machines yet` });
    } else if (model && isWide(model, e)) {
      reasons.push({ kind: "word_pins", element: e.id, message: `${e.id}: a ${e.type} with word pins is not analyzed yet; the analysis reads one bit per pin` });
    }
  }
  if (!reasons.length) {
    let structural;
    try {
      structural = analyze(c).reasons;
    } catch (err) {
      return refusal([{ kind: "invalid", message: err.message }]);
    }
    for (const r of structural) {
      if (r.kind === "loop") reasons.push({ ...r, message: `${r.message}; feedback loops without a clock are not analyzed as state machines yet` });
      else if (r.kind === "tristate" || r.kind === "not_simulated") reasons.push(r);
    }
  }
  if (!reasons.length && !flops.length) reasons.push({ kind: "no_storage", message: "the circuit has no flip-flop, so it is not a state machine" });
  if (reasons.length) return refusal(reasons);

  // ---- nets, ports and the clock ---------------------------------------------------
  const netOfRef = new Map();
  for (const [net, refs] of Object.entries(c.nets ?? {})) for (const ref of refs) netOfRef.set(ref, net);
  const portDir = new Map((c.ports ?? []).map((p) => [p.id, p.dir]));
  const inputs = ordered(c, "in");
  const outputs = ordered(c, "out");
  /** A net's members: input ports, element output pins (drivers) and everything else (readers). */
  function members(net) {
    const ins = [], drivers = [], readers = [];
    for (const ref of c.nets[net] ?? []) {
      if (portDir.get(ref) === "in") { ins.push(ref); continue; }
      if (portDir.has(ref)) { readers.push(ref); continue; }
      const dot = ref.lastIndexOf(".");
      const e = byId.get(ref.slice(0, dot));
      const model = e && MODELS[e.type];
      if (model && outputPins(model, e).includes(ref.slice(dot + 1))) drivers.push(ref);
      else readers.push(ref);
    }
    return { ins, drivers, readers };
  }

  const edges = new Set(flops.map((e) => e.params?.edge ?? "rising"));
  const clockNets = new Set();
  for (const e of flops) {
    const net = netOfRef.get(`${e.id}.CLK`);
    if (net === undefined) reasons.push({ kind: "no_clock", element: e.id, pin: "CLK", message: `${e.id}.CLK is not connected` });
    else clockNets.add(net);
  }
  if (clockNets.size > 1) {
    reasons.push({ kind: "two_clocks", nets: [...clockNets].sort(), message: "Flip-flops clocked from different nets are not analyzed yet" });
  }
  if (edges.size > 1) reasons.push({ kind: "mixed_edges", message: "some flip-flops change on the rising edge and some on the falling edge" });
  let clock = null;
  if (!reasons.length) {
    const net = [...clockNets][0];
    const { ins, drivers, readers } = members(net);
    if (drivers.length) {
      reasons.push({ kind: "derived_clock", nets: [net], drivers, message: `the clock comes from ${drivers.join(", ")}, not straight from an input; flip-flops clocked through a gate are not analyzed yet` });
    } else if (ins.length === 0) {
      reasons.push({ kind: "no_clock", nets: [net], message: `the clock net ${net} is driven by nothing` });
    } else if (ins.length > 1) {
      reasons.push({ kind: "two_clocks", nets: [net], message: `inputs ${ins.join(" and ")} both drive the clock net ${net}` });
    }
    const flopClocks = new Set(flops.map((e) => `${e.id}.CLK`));
    const other = readers.filter((r) => !flopClocks.has(r));
    if (other.length) reasons.push({ kind: "clock_as_data", pins: other, message: `the clock also drives ${other.join(", ")}; a clock that is read as data is not analyzed` });
    if (!reasons.length) clock = { port: ins[0], edge: [...edges][0], net };
  }
  if (reasons.length) return refusal(reasons);
  const idle = clock.edge === "falling" ? "1" : "0";
  const active = clock.edge === "falling" ? "0" : "1";

  // ---- asynchronous controls --------------------------------------------------------
  const asyncPorts = new Map(); // port -> { inactive, active, pins }
  for (const e of flops) {
    for (const [pin, lv] of Object.entries(FLIPFLOPS[e.type].async)) {
      const net = netOfRef.get(`${e.id}.${pin}`);
      if (net === undefined) continue; // unconnected: inactive
      const { ins, drivers } = members(net);
      const logic = drivers.filter((d) => !CONSTANTS.has(byId.get(d.slice(0, d.lastIndexOf(".")))?.type));
      if (logic.length) {
        reasons.push({ kind: "reset_from_logic", element: e.id, pin, message: `${e.id}.${pin} is driven by ${logic.join(", ")}; an asynchronous control driven by logic is not analyzed` });
        continue;
      }
      for (const p of ins) {
        if (p === clock.port) continue; // reported as clock_as_data above
        const seen = asyncPorts.get(p);
        if (seen && seen.inactive !== lv.inactive) {
          reasons.push({ kind: "async_reset_conflict", port: p, message: `input ${p} drives asynchronous controls of opposite polarity (${seen.pins[0]} and ${e.id}.${pin})` });
        } else if (seen) seen.pins.push(`${e.id}.${pin}`);
        else asyncPorts.set(p, { ...lv, pins: [`${e.id}.${pin}`] });
      }
    }
  }
  if (reasons.length) return refusal(reasons, { clock });

  // ---- variables and names ----------------------------------------------------------
  const data = inputs.ids.filter((id) => id !== clock.port && !asyncPorts.has(id)); // port order
  const w = flops.length;
  const count = w + data.length;
  if (count > MAX_VARIABLES) {
    return refusal([{ kind: "too_many_variables", count, message: `A state machine takes at most ${MAX_VARIABLES} state bits and inputs together; this circuit has ${count}.` }], { clock });
  }
  const outIds = outputs.ids;
  const outNames = [];
  const taken = new Set([...portDir.keys()]);
  outIds.forEach((id, i) => {
    let name = ID.test(id) ? id : `Y${i}`;
    while (outNames.includes(name)) name = `${name}_`;
    outNames.push(name);
  });
  let dataVars = data;
  if (!data.every(isVariableName)) {
    dataVars = [];
    for (let round = 0; dataVars.length < data.length; round++) {
      for (let k = 0; k < 26 && dataVars.length < data.length; k++) {
        const name = String.fromCharCode(65 + k) + (round ? String(round) : "");
        if (!outNames.includes(name)) dataVars.push(name);
      }
    }
  }
  const usedNames = new Set([...taken, ...dataVars, ...outNames]);
  const prefix = ["Q", "S", "P", "X"].find((p) => flops.every((_, i) => !usedNames.has(`${p}${w - 1 - i}`))) ?? "Q";
  const bits = flops.map((_, i) => `${prefix}${w - 1 - i}`);
  const storage = flops.map((e, i) => ({ variable: bits[i], element: e.id, type: e.type, label: labelOf(e.id), edge: clock.edge }));
  const names = {};
  storage.forEach((s) => { names[s.variable] = s.label; });
  data.forEach((id, i) => { names[dataVars[i]] = inputs.display[id]; });
  outIds.forEach((id, i) => { names[outNames[i]] = outputs.display[id]; });

  if (options.start !== undefined && !(typeof options.start === "string" && options.start.length === w && /^[01]+$/.test(options.start))) {
    return refusal([{ kind: "bad_start", message: `the start state must be ${w} bits of 0 and 1, one per state bit` }], { clock, storage, names });
  }

  // ---- the probes: one clock cycle per state code and input combination ----------
  const excPins = []; // { element, pin, bit, net }
  flops.forEach((e, i) => {
    for (const pin of [...FLIPFLOPS[e.type].data, "CE"]) {
      const net = netOfRef.get(`${e.id}.${pin}`);
      if (net === undefined && pin === "CE") continue; // not wired: always enabled
      excPins.push({ element: e.id, pin, bit: bits[i], net });
    }
  });
  const held = Object.fromEntries([...asyncPorts].map(([p, lv]) => [p, lv.inactive]));
  const scenarioInputs = [clock.port, ...asyncPorts.keys(), ...data];
  const level = (values, net) => (net === undefined ? "Z" : values[net]);
  const run = (scenario) => {
    try {
      return { trace: simulate(c, scenario) };
    } catch (err) {
      return { error: err.message };
    }
  };
  const initialOf = (code) => Object.fromEntries(flops.map((e, i) => [e.id, code[i]]));
  const rows = new Map(); // code + combo (port order) -> { outputs, exc, next }
  let probes = 0;
  for (const code of combinations(w)) {
    for (const combo of combinations(data.length)) {
      const values = { [clock.port]: idle, ...held, ...Object.fromEntries(data.map((id, i) => [id, combo[i]])) };
      const { trace, error } = run({
        schema: "scenario/0.2", id: "probe", circuit: c.id, inputs: scenarioInputs, initial: initialOf(code),
        steps: [{ duration: 1, values }, { duration: 1, values: { [clock.port]: active } }],
      });
      probes++;
      if (error) return refusal([{ kind: "simulation_error", message: error }], { clock, storage, names });
      const warning = (trace.warnings ?? []).find((x) => x.kind === "derived_clock");
      if (warning) return refusal([{ kind: "derived_clock", message: warning.message }], { clock, storage, names });
      const [s0, s1] = trace.steps;
      rows.set(code + combo, {
        outputs: outIds.map((id) => level(s0.values, netOfRef.get(id))),
        exc: excPins.map((x) => level(s0.values, x.net)),
        next: flops.map((e) => s1.values[`${e.id}.Q`]).join(""),
      });
    }
  }
  const known = (v) => v === "0" || v === "1";
  const describeInputs = (combo) => Object.fromEntries(data.map((id, i) => [inputs.display[id], combo[i]]));
  for (const [key, row] of rows) {
    const code = key.slice(0, w), combo = key.slice(w);
    const bad = row.exc.findIndex((v) => !known(v));
    const badNext = [...row.next].findIndex((v) => !known(v));
    if (bad >= 0 || badNext >= 0) {
      const [element, pin] = bad >= 0 ? [excPins[bad].element, excPins[bad].pin] : [flops[badNext].id, "Q"];
      const v = bad >= 0 ? row.exc[bad] : row.next[badNext];
      const shown = Object.entries(describeInputs(combo)).map(([n, x]) => `${n} = ${x}`).join(", ") || "no inputs";
      return refusal([{ kind: "unknown_level", element, pin, level: v, state: code, inputs: describeInputs(combo),
        message: `${element}.${pin} is ${v} when the state is ${code} and ${shown}, so no state machine is drawn.` }], { clock, storage, names });
    }
  }
  const nextOf = (code, combo) => rows.get(code + combo).next;
  function reach(from) {
    const order = [from];
    const seen = new Set(order);
    for (let i = 0; i < order.length; i++) {
      for (const combo of combinations(data.length)) {
        const to = nextOf(order[i], combo);
        if (!seen.has(to)) { seen.add(to); order.push(to); }
      }
    }
    return order;
  }

  // ---- reset and start --------------------------------------------------------------
  let reset;
  if (asyncPorts.size) {
    const found = new Set();
    for (const code of combinations(w)) {
      const values = { [clock.port]: idle, ...Object.fromEntries([...asyncPorts].map(([p, lv]) => [p, lv.active])), ...Object.fromEntries(data.map((id) => [id, "0"])) };
      const { trace, error } = run({ schema: "scenario/0.2", id: "reset_probe", circuit: c.id, inputs: scenarioInputs, initial: initialOf(code), steps: [{ duration: 1, values }] });
      probes++;
      if (error) return refusal([{ kind: "simulation_error", message: error }], { clock, storage, names });
      found.add(flops.map((e) => trace.steps[0].values[`${e.id}.Q`]).join(""));
    }
    const [code] = found;
    if (found.size !== 1 || ![...code].every(known)) {
      return refusal([{ kind: "async_reset_partial", ports: [...asyncPorts.keys()],
        message: `asserting ${[...asyncPorts.keys()].join(", ")} does not send every state to one code` }], { clock, storage, names });
    }
    reset = { kind: "async", ports: [...asyncPorts.keys()], pins: [...asyncPorts.values()].flatMap((lv) => lv.pins), code };
  } else {
    // A synchronous reset: an input R where R = 1 sends every state reachable from
    // there to one code c, whatever the other inputs, while with R = 0 the next state
    // is not one constant (else R is just data). Exactly one input must qualify.
    const zeros = "0".repeat(w);
    const found = [];
    data.forEach((_, r) => {
      const combos = combinations(data.length);
      const on = combos.filter((x) => x[r] === "1"), off = combos.filter((x) => x[r] === "0");
      const target = nextOf(zeros, on[0]);
      const reachable = reach(target);
      if (!reachable.every((s) => on.every((x) => nextOf(s, x) === target))) return;
      const offNext = new Set(reachable.flatMap((s) => off.map((x) => nextOf(s, x))));
      if (offNext.size > 1) found.push({ r, code: target });
    });
    if (found.length === 1) reset = { kind: "sync", input: dataVars[found[0].r], code: found[0].code, index: found[0].r };
    else reset = { kind: "none", code: options.start ?? "0".repeat(w) };
  }
  const start = reset.code;
  const startIgnored = reset.kind !== "none" && options.start !== undefined;

  // ---- variable order: bits, inputs, then the synchronous reset ---------------------
  const order = data.map((_, i) => i).filter((i) => reset.kind !== "sync" || i !== reset.index);
  if (reset.kind === "sync") order.push(reset.index);
  const fsmInputs = order.filter((i) => reset.kind !== "sync" || i !== reset.index).map((i) => dataVars[i]);
  const nextVars = [...bits, ...order.map((i) => dataVars[i])];
  /** The probe for a row over nextVars (bits, then inputs in `order`). */
  const rowAt = (row) => {
    const combo = new Array(data.length);
    order.forEach((i, j) => { combo[i] = row[w + j]; });
    return rows.get(row.slice(0, w) + combo.join(""));
  };
  const resetOff = (combo) => (reset.kind === "sync" ? combo + "0" : combo); // over fsmInputs
  const reachable = reach(start);

  // Outputs must not read a synchronous reset in a reachable state (the fsm format cannot say it).
  if (reset.kind === "sync") {
    for (const code of reachable) for (const combo of combinations(fsmInputs.length)) {
      const a = rowAt(code + combo + "0").outputs, b = rowAt(code + combo + "1").outputs;
      const k = a.findIndex((v, j) => known(v) && known(b[j]) && v !== b[j]);
      if (k >= 0) {
        return refusal([{ kind: "output_reads_reset", output: outNames[k],
          message: `output ${outputs.display[outIds[k]]} changes with the reset input ${names[reset.input]} in state ${code}` }], { clock, storage, names });
      }
    }
  }

  // ---- Moore or Mealy --------------------------------------------------------------------
  const outAt = (code, combo, k) => {
    const v = rowAt(code + resetOff(combo)).outputs[k];
    return known(v) ? v : "-";
  };
  let mealy = null;
  for (const code of reachable) {
    for (let k = 0; k < outIds.length && !mealy; k++) {
      for (const combo of combinations(fsmInputs.length)) {
        const v = outAt(code, combo, k);
        if (v === "-") continue;
        const flip = fsmInputs.findIndex((_, j) => {
          const other = combo.slice(0, j) + (combo[j] === "0" ? "1" : "0") + combo.slice(j + 1);
          const u = outAt(code, other, k);
          return u !== "-" && u !== v;
        });
        if (flip >= 0) { mealy = { output: outNames[k], input: fsmInputs[flip], state: code }; break; }
        if (combinations(fsmInputs.length).some((x) => { const u = outAt(code, x, k); return u !== "-" && u !== v; })) {
          mealy = { output: outNames[k], input: fsmInputs[0], state: code };
          break;
        }
      }
    }
    if (mealy) break;
  }
  const kind = mealy ? "mealy" : "moore";

  // ---- equations ---------------------------------------------------------------------------
  const fsmId = (options.id ?? `${c.id ?? "circuit"}_fsm`).replace(/[^A-Za-z0-9_]/g, "_").replace(/^([^A-Za-z])/, "F$1");
  const fn = (name, variables, table, title) => fromTable({ id: `${fsmId}_${name}`, variables, table, output: name, title });
  const allRows = combinations(nextVars.length);
  const next = bits.map((bit, b) => fn(`${bit}_next`, nextVars, allRows.map((row) => rowAt(row).next[b]).join(""), `${bit}_next for ${fsmId}`));
  const excitation = excPins.map((x, j) => ({
    element: x.element, pin: x.pin, bit: x.bit,
    function: fn(`${x.pin}_${x.bit}`, nextVars, allRows.map((row) => rowAt(row).exc[j]).join(""), `${x.element}.${x.pin} for ${fsmId}`),
  }));
  const varies = [];
  const outVars = kind === "moore" ? [...bits] : [...bits, ...fsmInputs];
  const outputFunctions = outNames.map((name, k) => {
    let table = "";
    for (const row of combinations(outVars.length)) {
      if (kind === "mealy") { table += outAt(row.slice(0, w), row.slice(w), k); continue; }
      const seen = new Set(combinations(fsmInputs.length).map((x) => outAt(row, x, k)).filter((v) => v !== "-"));
      if (seen.size > 1) varies.push({ output: name, code: row }); // an unreachable code only (else Mealy)
      table += seen.size === 1 ? [...seen][0] : "-";
    }
    return fn(name, outVars, table, `${name} for ${fsmId}`);
  });
  const unknownOutputs = [];
  outIds.forEach((id, k) => {
    const n = [...rows.values()].filter((r) => !known(r.outputs[k])).length;
    if (n) unknownOutputs.push({ output: outNames[k], count: n, of: rows.size });
  });

  const equations = {
    fsm: fsmId, kind, inputs: fsmInputs, outputs: [...outNames],
    ...(reset.kind === "sync" ? { reset_input: reset.input } : {}),
    flipflop: "d", encoding: "user", bits: [...bits], codes: {}, reset_code: start,
    next, output_functions: outputFunctions,
  };
  const { fsm, report } = fromEquations(equations, { id: fsmId });
  if (reset.kind === "sync") delete reset.index;

  const verdictReasons = unknownOutputs.map((u) => ({ kind: "unknown_output", output: u.output,
    message: `output ${names[u.output]} is X or Z on ${u.count} of ${u.of} probes; those rows are don't cares` }));
  return {
    verdict: { stateMachine: true, reasons: verdictReasons },
    storage, clock, reset, names, kind, equations, excitation, fsm,
    report: {
      ...report, probes, start, reachable: reachable.length, unknown_outputs: unknownOutputs,
      ...(mealy ? { mealy } : {}), ...(varies.length ? { output_varies: varies } : {}), ...(startIgnored ? { start_ignored: true } : {}),
    },
  };
}
