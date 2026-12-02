// The stimulus grid's model (SIM1.1): scenario/0.2 as rows and columns, and the edits the grid makes. No DOM.
// A scenario gives only the inputs that change in a step (step 0 gives all of them); the grid shows every cell, so
// each row is expanded by carrying the last value forward, and written back compressed. Every edit returns a new
// scenario; nothing is changed in place. simulate() is the judge of validity: run() returns its error as text.
//
//   inputsOf(circuit)                       the input ports, in circuit order
//   newScenario(circuit, { id })            one step, every input 0
//   fit(circuit, scenario)                  the scenario for this circuit: new inputs added (0), gone ones dropped
//   toGrid(scenario) / fromGrid(grid, base) { inputs, rows: [{ label, duration, cells }] } and back
//   setCell, setDuration, setLabel, addStep, removeStep, generate
//   parse(text) / stringify(scenario)
//   run(circuit, scenario, { delays })      { ok: true, trace } or { ok: false, error }

import { simulate } from "../../shared/src/sim/simulate.mjs";

export const LEVELS = ["0", "1", "X", "Z"];
const MAX_STEPS = 10000;

const idOf = (s) => { const t = String(s ?? "").replace(/[^A-Za-z0-9_]/g, "_"); return /^[A-Za-z]/.test(t) ? t : `s_${t}`; };

export const inputsOf = (circuit) => (circuit.ports ?? []).filter((p) => p.dir === "in").map((p) => p.id);

export function newScenario(circuit, { id } = {}) {
  const inputs = inputsOf(circuit);
  return {
    schema: "scenario/0.2", id: idOf(id ?? `${circuit.id ?? "circuit"}_scenario`), circuit: circuit.id ?? "circuit",
    inputs, steps: [{ duration: 1, values: Object.fromEntries(inputs.map((n) => [n, "0"])) }],
  };
}

export function toGrid(scenario) {
  const inputs = [...scenario.inputs], now = {};
  const rows = scenario.steps.map((step) => {
    for (const n of inputs) if (Object.hasOwn(step.values ?? {}, n)) now[n] = step.values[n];
    return { label: step.label ?? "", duration: step.duration, cells: Object.fromEntries(inputs.map((n) => [n, now[n] ?? "0"])) };
  });
  return { inputs, rows };
}

/** The scenario for a grid. `base` keeps the fields the grid does not show (id, circuit, initial, force, title). */
export function fromGrid(grid, base = {}) {
  const steps = grid.rows.map((row, i) => {
    const prev = i > 0 ? grid.rows[i - 1].cells : null;
    const values = {};
    for (const n of grid.inputs) if (!prev || prev[n] !== row.cells[n]) values[n] = row.cells[n];
    return { ...(row.label ? { label: row.label } : {}), duration: row.duration, values };
  });
  const out = { ...base, schema: "scenario/0.2", inputs: [...grid.inputs], steps };
  if (Array.isArray(out.force)) {
    const last = steps.length - 1;
    out.force = out.force.filter((f) => f.from <= last).map((f) => ({ ...f, ...(f.to === undefined ? {} : { to: Math.min(f.to, last) }) }));
    if (!out.force.length) delete out.force;
  }
  return out;
}

const edit = (scenario, fn) => { const g = toGrid(scenario); fn(g); return fromGrid(g, scenario); };
const inRange = (g, i) => { if (!Number.isInteger(i) || i < 0 || i >= g.rows.length) throw new Error(`step ${i} is not in the scenario (0 to ${g.rows.length - 1})`); };

export function fit(circuit, scenario) {
  const inputs = inputsOf(circuit), g = toGrid(scenario);
  const rows = g.rows.map((r) => ({ ...r, cells: Object.fromEntries(inputs.map((n) => [n, r.cells[n] ?? "0"])) }));
  return fromGrid({ inputs, rows }, { ...scenario, circuit: circuit.id ?? scenario.circuit });
}

export function setCell(scenario, step, input, level) {
  if (!LEVELS.includes(level)) throw new Error(`level must be 0, 1, X or Z, not ${JSON.stringify(level)}`);
  return edit(scenario, (g) => {
    inRange(g, step);
    if (!g.inputs.includes(input)) throw new Error(`"${input}" is not an input of the scenario`);
    g.rows[step].cells[input] = level;   // this cell only: every other step shows the level it showed before
  });
}

export function setDuration(scenario, step, duration) {
  if (!Number.isInteger(duration) || duration < 1) throw new Error(`duration must be a whole number of at least 1, not ${JSON.stringify(duration)}`);
  return edit(scenario, (g) => { inRange(g, step); g.rows[step].duration = duration; });
}

export const setLabel = (scenario, step, label) => edit(scenario, (g) => { inRange(g, step); g.rows[step].label = String(label ?? ""); });

/** A copy of step `after` (default the last) goes after it: every input holds. */
export function addStep(scenario, after = scenario.steps.length - 1) {
  if (scenario.steps.length >= MAX_STEPS) throw new Error(`a scenario has at most ${MAX_STEPS} steps`);
  return edit(scenario, (g) => {
    inRange(g, after);
    const r = g.rows[after];
    g.rows.splice(after + 1, 0, { label: "", duration: r.duration, cells: { ...r.cells } });
  });
}

export function removeStep(scenario, step) {
  if (scenario.steps.length <= 1) throw new Error("a scenario needs at least one step");
  return edit(scenario, (g) => { inRange(g, step); g.rows.splice(step, 1); });
}

/**
 * Fill columns with a pattern over every step. kinds:
 *   clock  { input, period = 2, high = period / 2 }   low first; the rising edge falls `high` steps before the period ends
 *   hold   { input, level }
 *   count  { inputs: [most significant first], every = 1, from = 0 }   a binary count, one tick per `every` steps
 */
export function generate(scenario, kind, opts = {}) {
  return edit(scenario, (g) => {
    const set = (input, f) => {
      if (!g.inputs.includes(input)) throw new Error(`"${input}" is not an input of the scenario`);
      g.rows.forEach((r, k) => { r.cells[input] = f(k); });
    };
    if (kind === "clock") {
      const period = opts.period ?? 2, high = opts.high ?? period / 2;
      if (!Number.isInteger(period) || period < 2) throw new Error("a clock's period is a whole number of steps, at least 2");
      if (!Number.isInteger(high) || high < 1 || high >= period) throw new Error("a clock's high time is a whole number of steps, at least 1 and less than the period");
      set(opts.input, (k) => (k % period >= period - high ? "1" : "0"));
    } else if (kind === "hold") {
      if (!LEVELS.includes(opts.level)) throw new Error(`level must be 0, 1, X or Z, not ${JSON.stringify(opts.level)}`);
      set(opts.input, () => opts.level);
    } else if (kind === "count") {
      const bits = opts.inputs ?? [], every = opts.every ?? 1, from = opts.from ?? 0;
      if (!bits.length || !Number.isInteger(every) || every < 1) throw new Error("a count needs inputs and a whole number of steps per tick, at least 1");
      bits.forEach((input, b) => {
        const weight = bits.length - 1 - b;
        set(input, (k) => String(((from + Math.floor(k / every)) % 2 ** bits.length >> weight) & 1));
      });
    } else throw new Error(`unknown generator "${kind}" (clock, hold, count)`);
  });
}

export const stringify = (scenario) => JSON.stringify(scenario, null, 2) + "\n";

/** Read a scenario file. Throws with the reason when it is not one; whether the circuit accepts it is run()'s question. */
export function parse(text) {
  let s;
  try { s = JSON.parse(text); } catch (e) { throw new Error(`not JSON: ${e.message}`); }
  if (!s || typeof s !== "object" || !/^scenario\/0\.[12]$/.test(s.schema ?? "")) throw new Error("not a scenario/0.1 or scenario/0.2 file");
  if (!Array.isArray(s.inputs) || !Array.isArray(s.steps) || s.steps.length === 0) throw new Error("a scenario needs inputs and at least one step");
  return s;
}

/** Simulate. Never throws: the engine's reason comes back as text. */
export function run(circuit, scenario, { delays = false } = {}) {
  try { return { ok: true, trace: simulate(circuit, scenario, delays ? { delays: true } : {}) }; }
  catch (e) { return { ok: false, error: e.message }; }
}
