// W3: every input row of a combinational circuit, computed by the simulator (simlevels.js, circuit-model's engine), as
// truth-table rows and as a timing diagram. One place for "what this circuit does on each row", so the canvas, the
// Timing Diagram and the truth table show the same circuit. No DOM.
//
//   sweep(doc, pack, { inputs, outputs, title })   (no title and no tick labels unless a title is asked for: Blake, 2026-11-29) -> { rows, timing, signals } or { error, code }
//
// `inputs` are input port ids; `outputs` are port ids or labelled wire nets. `rows[k]` = { inputs: {id: "0"|"1"},
// outputs: {id: "0"|"1"|"X"|"Z"} } in binary order (the first input is the most significant bit). `timing` is a
// WaveDrom source with one step per row; `signals` are the same levels in the shape framesFromSignals takes.

import { calculateSteps, circuitOf } from "./simlevels.js";
import { framesOf } from "./levelframes.js";
import { deriveNets, wiresForRefs } from "./doc.js";
import { namingLabel } from "../../shared/src/svlabels.js";

export const MAX_SWEEP_INPUTS = 6;   // 64 rows: the most a timing diagram holds (demo.js truthTable has the same cap)

/** The ids that carry a name's level in the simulator's results: the port itself, or every wire with that net label. */
function idsFor(doc, name) {
  if (doc.ports.some((p) => p.id === name)) return [name];
  return Object.entries(doc.groups?.wire_labels ?? {}).filter(([, label]) => typeof label === "string" && label.trim() === name).map(([id]) => id);
}

/** The name the Timing Diagram knows a port by, as timing/src/nodes.js gives it: a drawn label, else the id (an imported port keeps its SystemVerilog name). */
const timingName = (doc, id) => {
  const label = namingLabel(doc.ports.find((p) => p.id === id));
  return typeof label === "string" && label.trim() ? label.trim() : id;
};

/** The design's own input and output ports, in schematic order. */
export function portsOf(doc) {
  // Ports that share a name are one net: it is listed once.
  const ids = (dir) => [...new Map(doc.ports.filter((p) => p.dir === dir).map((p) => [p.label?.trim() || p.id, p.id])).values()];
  return { inputs: ids("in"), outputs: ids("out") };
}

/**
 * Why a circuit that can store a level has no truth table. EMB1.8: in a domain Workbench (`mode` combinational or sequential)
 * a next step, not a dead end (the same sentence as figures.js nextStep("no-truth-table"); a test compares them).
 */
export const STATEFUL_NEXT_STEP = "This circuit stores state. Switch to Sequential to draw its state table.";
const stateful = (mode) => mode === "combinational" ? STATEFUL_NEXT_STEP
  : mode === "sequential" ? "The circuit can store a level (a flip-flop, a latch or feedback)."
  : "The circuit can store a level (a flip-flop, a latch or feedback), so it has no truth table.";

/** Simulate every input combination. Returns rows for the truth table, or { code, error } with a sentence for the user. */
export function sweep(doc, pack, { inputs = portsOf(doc).inputs, outputs = portsOf(doc).outputs, title = null, mode = null } = {}) {
  if (!inputs.length || !outputs.length) return { code: "no-ports", error: "Choose at least one input and one output net." };
  if (inputs.length > MAX_SWEEP_INPUTS) return { code: "too-many-inputs", error: `A timing diagram holds at most 64 cases; choose ${MAX_SWEEP_INPUTS} or fewer inputs.` };
  let sim;
  try { sim = circuitOf(doc, pack); } catch (e) { return { code: "error", error: e.message }; }
  if (sim.stateful) return { code: "not-combinational", error: stateful(mode) };
  const n = 2 ** inputs.length;
  const rowInputs = Array.from({ length: n }, (_, k) => Object.fromEntries(inputs.map((id, i) => [id, String((k >> (inputs.length - 1 - i)) & 1)])));
  let results;
  try { results = calculateSteps(doc, pack, [rowInputs[0], ...rowInputs]).results; }   // frames[0] is Frame 0; results[k] is row k
  catch (e) { return { code: "error", error: e.message }; }
  const ids = new Map(outputs.map((name) => [name, idsFor(doc, name)]));
  const rows = rowInputs.map((ins, k) => ({
    inputs: ins,
    outputs: Object.fromEntries(outputs.map((name) => {
      const level = ids.get(name).map((id) => results[k]?.[id]).find((v) => v !== undefined);
      return [name, level ? String(level).toUpperCase() : "X"];
    })),
  }));
  const levelsOf = (name) => rows.map((r) => r.inputs[name] ?? r.outputs[name]);
  const wave = (levels) => levels.map((v, i) => (i && v === levels[i - 1] ? "." : v.toLowerCase())).join("");
  const line = (name) => ({ name: timingName(doc, name), wave: wave(levelsOf(name)) });
  return {
    rows,
    timing: { signal: [...inputs.map(line), {}, ...outputs.map(line)], ...(title ? { head: { text: title } } : {}), config: { steps: n } },
    signals: [
      ...inputs.map((name) => ({ name: timingName(doc, name), levels: levelsOf(name) })),
      ...outputs.map((name) => ({ name: timingName(doc, name), levels: levelsOf(name), calculated: levelsOf(name).map(() => true) })),
    ],
  };
}

/**
 * W3: one frame index, every view. The input vector frame `frame` shows (Frame 0 included), read from that frame's own
 * levels on each input port or on a wire of its net: { vector: {id: "0"|"1"}, row } where `row` is the truth-table row
 * and K-map minterm (first input most significant), or null when an input is not 0 or 1 in that frame.
 */
export function vectorOfFrame(doc, pack, frame, inputs = portsOf(doc).inputs) {
  const f = framesOf(doc)[frame];
  if (!f || !inputs.length) return null;
  const nets = deriveNets(doc, pack), vector = {};
  for (const id of inputs) {
    const refs = Object.values(nets).find((r) => r.includes(id)) ?? [id];
    const ids = [id, ...wiresForRefs(doc, pack, refs)];
    const level = ids.map((x) => f.levels?.[x]).find((v) => v !== undefined);
    if (level !== "0" && level !== "1") return null;
    vector[id] = level;
  }
  return { vector, row: inputs.reduce((n, id) => n * 2 + Number(vector[id]), 0) };
}
