// SystemVerilog export (F22.3): the circuit as a module, and a testbench that steps through its frames. The language is
// circuit-model's (export/sv.mjs, C11.3; pinned copy in tools/shared/src/sv/, tag in MODEL_PIN.json); this file only says
// what the editor hands it. No DOM.
//
// - The module is the file Save writes, with the top level's nets joined by net labels (as the simulator sees them,
//   simlevels.networkOf). Module bodies go as saved: the flattener simulates them that way too.
// - Net names are the saved ones (doc.savedNets): a SystemVerilog file's own signal names (sum0, c1) come back out.
// - The testbench has one step of TB_STEP time units per frame, Frame 0 first, with every input port's level in that frame
//   (an input with no level floats, z, as in the editor's own run). With no frame after Frame 0, a combinational circuit
//   with at most TB_ROWS_MAX inputs gets every input row instead. Anything else is refused with a reason.
// - What the exporter refuses comes back as problems; nothing is approximated.

import { exportModule, exportTestbench } from "../../shared/src/sv/export/sv.mjs";
import * as D from "./doc.js";
import { framesOf } from "./levelframes.js";
import { circuitOf, networkOf } from "./simlevels.js";
import { liveScenario } from "./scenario.js";

/** Time units per testbench step. */
export const TB_STEP = 10;
/** The most inputs for which a testbench walks every row (2^8 = 256 steps). */
export const TB_ROWS_MAX = 8;

const LEVELS = new Set(["0", "1", "X", "Z"]);
const isN = (name) => /^n\d+$/.test(name);

/** The saved nets, joined where net labels join them. A joined net takes a port's name, else a name the file gave it. */
export function electricalNets(doc, pack) {
  const saved = D.savedNets(doc, pack), net = networkOf(doc, pack);
  const ports = new Set(doc.ports.map((p) => p.id));
  const byKey = new Map();
  for (const [name, refs] of Object.entries(saved)) {
    const key = net.keyForRef(refs[0]) ?? name;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(name);
  }
  const out = {};
  for (const names of byKey.values()) {
    const name = names.find((n) => ports.has(n)) ?? names.find((n) => !isN(n)) ?? names[0];
    out[name] = names.flatMap((n) => saved[n]);
  }
  return out;
}

/** The circuit the exporter reads: the saved file of `doc` (the whole file, top level), with its electrical nets. */
export function exportCircuitOf(doc, pack) {
  const circuit = JSON.parse(D.serialize(doc, pack));
  circuit.nets = electricalNets(doc, pack);
  return circuit;
}

/** One line per problem, as the status bar shows it. */
export const problemText = (p) => `${p.where}: ${p.message}`;

const isBuffer = (e) => e.type === "buffer";

/**
 * exportModule for a circuit. BUF1: the pinned exporter has no `buffer` yet, so until the model has one a buffer goes out
 * as the gate with its pins (not_gate) and that line is written back as `assign Y = A;`. The model's own form wins when it has one.
 */
export function exportModuleWithBuffers(circuit) {
  const r = exportModule(circuit);
  const bufs = circuit.elements.filter(isBuffer);
  if (r.text !== null || !bufs.length) return r;
  const via = exportModule({ ...circuit, elements: circuit.elements.map((e) => (isBuffer(e) ? { ...e, type: "not_gate" } : e)) });
  if (via.text === null) return via;
  let text = via.text;
  for (const b of bufs) {
    const re = new RegExp(`^(\\s*)not\\s+${b.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\(([^,]+),\\s*([^)]+)\\);`, "m");
    if (!re.test(text)) return { text: null, problems: [{ where: b.id, construct: "element buffer", message: `${b.id} could not be written as a buffer` }] };
    text = text.replace(re, "$1assign $2 = $3;");
  }
  return { ...via, text };
}

/** The module file: { name, text } or { problems }. */
export function moduleFile(doc, pack) {
  const r = exportModuleWithBuffers(exportCircuitOf(doc, pack));
  return r.text === null ? { problems: r.problems } : { name: `${doc.id}.sv`, text: r.text };
}

/** The level of each input port in one frame (by wire or port id): one level per net; two that differ give X. */
function inputLevels(inputs, net, levels) {
  const byKey = new Map();
  for (const [id, level] of Object.entries(levels ?? {})) {
    if (!LEVELS.has(level)) continue;
    const key = net.keyOf(id);
    if (key === null || key === undefined) continue;
    byKey.set(key, byKey.has(key) && byKey.get(key) !== level ? "X" : level);
  }
  return Object.fromEntries(inputs.map((id) => [id, byKey.get(net.keyOf(id)) ?? "Z"]));
}

/** The scenario the testbench is made from: { scenario } or { problems }. */
export function testbenchScenario(doc, pack, circuit = exportCircuitOf(doc, pack)) {
  const inputs = circuit.ports.filter((p) => p.dir === "in").map((p) => p.id);
  const frames = framesOf(doc);
  const scenario = { schema: "scenario/0.2", id: `${circuit.id}_tb`, circuit: `${circuit.id}.json`, inputs, steps: [] };
  if (frames.length > 1) {
    const net = networkOf(doc, pack);
    scenario.steps = frames.map((f, i) => ({ duration: TB_STEP, values: inputLevels(inputs, net, f.levels), label: f.name ?? `Frame ${i}` }));
  } else if (!circuitOf(doc, pack).stateful && inputs.length && inputs.length <= TB_ROWS_MAX) {
    scenario.steps = [...Array(1 << inputs.length)].map((_, r) => ({ duration: TB_STEP,
      values: Object.fromEntries(inputs.map((id, k) => [id, String((r >> (inputs.length - 1 - k)) & 1)])) }));
  } else {
    return { problems: [{ where: circuit.id, construct: "testbench", message: `capture frames first: the testbench steps through the frames (every input row is used only for a combinational circuit with 1 to ${TB_ROWS_MAX} inputs)` }] };
  }
  // A level holds until the step that changes it, so each step after the first lists only what changes.
  scenario.steps = scenario.steps.map((step, k) => k === 0 ? step
    : { ...step, values: Object.fromEntries(Object.entries(step.values).filter(([id, v]) => scenario.steps[k - 1].values[id] !== v)) });
  // Hand-set levels (F24) go along, so the exporter can say why it refuses them.
  const live = liveScenario(doc, pack, frames.length);
  if (Object.keys(live.initial).length) scenario.initial = live.initial;
  if (live.force.length) scenario.force = live.force.map((f) => ({ net: f.id, level: f.level, from: f.from, to: f.to }));
  return { scenario };
}

/** The testbench file: { name, text, steps } or { problems }. It instantiates the module moduleFile() gives. */
export function testbenchFile(doc, pack) {
  const circuit = exportCircuitOf(doc, pack);
  const dut = exportModuleWithBuffers(circuit);
  // the expected levels come from the simulator, which has no buffer until the model is re-pinned (BUF1)
  const buf = circuit.elements.find(isBuffer);
  if (buf && dut.text !== null && exportModule(circuit).text === null) return { problems: [{ where: buf.id, construct: "testbench", message: `${buf.id} is a buffer, which the simulator does not model yet, so a testbench cannot be made` }] };
  if (dut.text === null) return { problems: dut.problems };
  const s = testbenchScenario(doc, pack, circuit);
  if (s.problems) return s;
  const r = exportTestbench(circuit, s.scenario);
  return r.text === null ? { problems: r.problems } : { name: `${r.name}.sv`, text: r.text, steps: s.scenario.steps.length };
}
