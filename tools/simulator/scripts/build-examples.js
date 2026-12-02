// Write the simulator's example circuits and scenarios (SIM1.3):
//
//   quarto run tools/simulator/scripts/build-examples.js
//
// Each circuit is built through the Schematic Editor's own edit functions (as tools/schematic-editor/examples/*.js are) from
// the pinned symbol pack, so the Workbench opens it with a drawn layout. Each has a scenario that exercises it. Names are by
// what the circuit is, not by a textbook figure. Writes examples/<id>.json, examples/<id>.scenario.json and examples/index.json.

import { loadPack } from "../../schematic-editor/src/pack.js";
import { addElement, addWire, addPort, lint, newDoc, serialize, endpoint } from "../../schematic-editor/src/doc.js";

const packDir = new URL("../../schematic-editor/symbol-pack/", import.meta.url);
const out = new URL("../examples/", import.meta.url);
const pack = await loadPack((p) => Deno.readTextFile(new URL(p, packDir)));
await Deno.mkdir(out, { recursive: true });

const GAP = 8;
/** A builder: place elements, then put a port on a pin (straight out from it) and wire them. */
function builder(id, title) {
  let doc = newDoc(id);
  doc.title = title;
  const pin = (ref) => ({ kind: "pin", ref });
  const api = {
    get doc() { return doc; },
    put(type, at, params = null) { const r = addElement(doc, pack, type, at, 0, params); doc = r.doc; return r.id; },
    wire(from, to, via = []) { const r = addWire(doc, pack, from, to, via); doc = r.doc; return r.id; },
    /** A port straight out from a pin, `gap` grid steps away, wired to it. */
    port(ref, portId, dir, gap = GAP) {
      const p = endpoint(doc, pack, ref);
      const d = p.dir;
      const at = [p.at[0] + d[0] * gap, p.at[1] + d[1] * gap];
      doc.ports.push({ id: portId, dir, at });
      doc = addWire(doc, pack, { kind: "port", id: portId }, pin(ref)).doc;
      if (dir === "out") { /* wire direction does not matter to the net */ }
      return portId;
    },
  };
  return api;
}

const step = (label, duration, values) => ({ ...(label ? { label } : {}), duration, values });
const examples = [];
async function finish(b, name, scenario) {
  const doc = b.doc;
  const warnings = lint(doc, pack);
  if (warnings.length) console.log(`${doc.id}: lint: ${warnings.join("; ")}`);
  const inputs = doc.ports.filter((p) => p.dir === "in").map((p) => p.id);
  const sc = { schema: "scenario/0.2", id: `${doc.id}_run`, circuit: doc.id, inputs, steps: scenario };
  await Deno.writeTextFile(new URL(`${doc.id}.json`, out), serialize(doc, pack));
  await Deno.writeTextFile(new URL(`${doc.id}.scenario.json`, out), JSON.stringify(sc, null, 2) + "\n");
  examples.push({ id: doc.id, name, circuit: `${doc.id}.json`, scenario: `${doc.id}.scenario.json` });
}
/** Every input combination, first input varying slowest. */
const sweep = (names) => Array.from({ length: 2 ** names.length }, (_, k) => step(null, 1,
  Object.fromEntries(names.map((n, i) => [n, String((k >> (names.length - 1 - i)) & 1)]))));

// ---- XNOR equality check ----
{
  const b = builder("xnor_equality", "XNOR equality check");
  const g = b.put("xnor_gate", [0, 0]);
  b.port(`${g}.A`, "A", "in"); b.port(`${g}.B`, "B", "in"); b.port(`${g}.Y`, "Y", "out");
  await finish(b, "XNOR equality check", sweep(["A", "B"]));
}
// ---- Half adder ----
{
  const b = builder("half_adder", "Half adder");
  const h = b.put("half_adder", [0, 0]);
  b.port(`${h}.A`, "A", "in"); b.port(`${h}.B`, "B", "in"); b.port(`${h}.S`, "S", "out"); b.port(`${h}.Cout`, "Cout", "out");
  await finish(b, "Half adder", sweep(["A", "B"]));
}
// ---- 2:1 multiplexer ----
{
  const b = builder("mux_2to1", "2:1 multiplexer");
  const m = b.put("mux", [0, 0]);
  for (const p of ["I0", "I1"]) b.port(`${m}.${p}`, p, "in");
  b.port(`${m}.S0`, "S", "in", 6); b.port(`${m}.Y`, "Y", "out");
  await finish(b, "2:1 multiplexer", [
    step("select I0", 1, { I0: "0", I1: "1", S: "0" }), step(null, 1, { I0: "1" }),
    step("select I1", 1, { S: "1" }), step(null, 1, { I1: "0" }),
    step("select unknown", 1, { I0: "1", I1: "0", S: "X" }), step(null, 1, { I1: "1" }),
  ]);
}
// ---- 4:1 multiplexer with enable ----
{
  const b = builder("mux_4to1_enable", "4:1 multiplexer with enable");
  const m = b.put("mux", [0, 0], { n: 4, en: "on" });
  for (const p of ["I0", "I1", "I2", "I3"]) b.port(`${m}.${p}`, p, "in");
  b.port(`${m}.S0`, "S0", "in", 4); b.port(`${m}.S1`, "S1", "in", 4); b.port(`${m}.EN`, "EN", "in", 4); b.port(`${m}.Y`, "Y", "out");
  const data = { I0: "0", I1: "1", I2: "0", I3: "1" };
  await finish(b, "4:1 multiplexer with enable", [
    step("enabled, input 0", 1, { ...data, S0: "0", S1: "0", EN: "1" }),
    step("input 1", 1, { S0: "1" }), step("input 2", 1, { S0: "0", S1: "1" }), step("input 3", 1, { S0: "1" }),
    step("disabled: output 0", 1, { EN: "0" }),
  ]);
}
// ---- 2-to-4 decoder with enable ----
{
  const b = builder("decoder_2to4_enable", "2-to-4 decoder with enable");
  const d = b.put("decoder", [0, 0], { en: "on" });
  for (const p of ["A1", "A0", "EN"]) b.port(`${d}.${p}`, p, "in");
  for (const p of ["Y0", "Y1", "Y2", "Y3"]) b.port(`${d}.${p}`, p, "out");
  await finish(b, "2-to-4 decoder with enable", [
    step("enabled, address 0", 1, { A1: "0", A0: "0", EN: "1" }), step("address 1", 1, { A0: "1" }),
    step("address 2", 1, { A1: "1", A0: "0" }), step("address 3", 1, { A0: "1" }),
    step("disabled: all outputs 0", 1, { EN: "0" }),
  ]);
}
// ---- Tristate buffer ----
{
  const b = builder("tristate_buffer", "Tristate buffer");
  const t = b.put("tristate_buffer", [0, 0]);
  b.port(`${t}.A`, "A", "in"); b.port(`${t}.EN`, "EN", "in", 5); b.port(`${t}.Y`, "Y", "out");
  await finish(b, "Tristate buffer", [
    step("enabled, A = 0", 1, { A: "0", EN: "1" }), step(null, 1, { A: "1" }),
    step("disabled: output floats (Z)", 1, { EN: "0" }), step(null, 1, { A: "0" }),
  ]);
}
// ---- 2:1 multiplexer from tristate buffers ----
{
  const b = builder("mux_from_tristates", "2:1 multiplexer from tristate buffers");
  const t0 = b.put("tristate_buffer", [0, 8]), t1 = b.put("tristate_buffer", [0, -8]), inv = b.put("not_gate", [-14, 16]);
  b.port(`${t0}.A`, "I0", "in"); b.port(`${t1}.A`, "I1", "in");
  const pin = (ref) => ({ kind: "pin", ref }), port = (id) => ({ kind: "port", id });
  // S enables the second buffer directly and the first through an inverter: exactly one drives Y.
  b.doc.ports.push({ id: "S", dir: "in", at: [-24, 0] });
  const ws = b.wire(port("S"), pin(`${t1}.EN`), [[0, 0]]);
  b.wire({ kind: "wire", id: ws, at: [-22, 0] }, pin(`${inv}.A`), [[-22, 16]]);
  b.wire(pin(`${inv}.Y`), pin(`${t0}.EN`), [[0, 16]]);
  b.doc.ports.push({ id: "Y", dir: "out", at: [16, 0] });
  const wy = b.wire(pin(`${t0}.Y`), port("Y"), [[10, 8], [10, 0]]);
  b.wire(pin(`${t1}.Y`), { kind: "wire", id: wy, at: [10, 0] }, [[10, -8]]);
  await finish(b, "2:1 multiplexer from tristate buffers", [
    step("select I0", 1, { I0: "0", I1: "1", S: "0" }), step(null, 1, { I0: "1" }),
    step("select I1", 1, { S: "1" }), step(null, 1, { I1: "0" }),
  ]);
}
// ---- 1-bit equality comparator and magnitude comparator ----
{
  const b = builder("equality_comparator_1bit", "1-bit equality comparator");
  const c = b.put("equality_comparator", [0, 0], { bits: 1 });
  b.port(`${c}.A`, "A", "in"); b.port(`${c}.B`, "B", "in"); b.port(`${c}.EQ`, "EQ", "out");
  await finish(b, "1-bit equality comparator", sweep(["A", "B"]));
}
{
  const b = builder("magnitude_comparator_1bit", "1-bit magnitude comparator");
  const c = b.put("magnitude_comparator", [0, 0], { bits: 1 });
  b.port(`${c}.A`, "A", "in"); b.port(`${c}.B`, "B", "in");
  for (const p of ["GT", "EQ", "LT"]) b.port(`${c}.${p}`, p, "out");
  await finish(b, "1-bit magnitude comparator", sweep(["A", "B"]));
}
// ---- D latch (transparent while CLK is 1) ----
{
  const b = builder("d_latch_transparent", "D latch");
  const l = b.put("d_latch", [0, 0]);
  b.port(`${l}.D`, "D", "in"); b.port(`${l}.CLK`, "CLK", "in", 6); b.port(`${l}.Q`, "Q", "out"); b.port(`${l}.Qn`, "Qn", "out");
  await finish(b, "D latch", [
    step("closed, state unknown", 1, { D: "0", CLK: "0" }), step("open: follows D", 1, { CLK: "1" }), step(null, 1, { D: "1" }),
    step("closed: holds 1", 1, { CLK: "0" }), step("D changes, latch holds", 1, { D: "0" }),
    step("open again", 1, { CLK: "1" }),
  ]);
}
// ---- Existing circuits from the pinned model, with scenarios of their own ----
const shared = "../../shared/src/logic/model/examples/";
const extra = [
  ["nand_sr_latch", "SR latch from two NAND gates", [
    step("set (active low)", 1, { Sn: "0", Rn: "1" }), step("hold", 1, { Sn: "1" }),
    step("reset (active low)", 1, { Rn: "0" }), step("hold", 1, { Rn: "1" }),
  ], ["Sn", "Rn"]],
  ["d_flipflop", "D flip-flop (rising edge)", [
    step("D = 1, clock low", 1, { D: "1", CLK: "0" }), step("rising edge: Q takes 1", 1, { CLK: "1" }),
    step("D = 0, no edge: Q holds", 1, { D: "0" }), step("falling edge: Q holds", 1, { CLK: "0" }),
    step("rising edge: Q takes 0", 1, { CLK: "1" }),
  ], ["D", "CLK"]],
  ["full_adder_gates", "Full adder from gates", sweep(["A", "B", "Cin"]), ["A", "B", "Cin"]],
];
for (const [id, name, steps, inputs] of extra) {
  const sc = { schema: "scenario/0.2", id: `${id}_run`, circuit: JSON.parse(await Deno.readTextFile(new URL(`${shared}${id}.json`, out))).id, inputs, steps };
  await Deno.writeTextFile(new URL(`${id}.scenario.json`, out), JSON.stringify(sc, null, 2) + "\n");
  examples.push({ id, name, circuit: `${shared}${id}.json`, scenario: `${id}.scenario.json` });
}
await Deno.writeTextFile(new URL("index.json", out), JSON.stringify({ note: "Written by scripts/build-examples.js. Paths are relative to this file.", examples }, null, 2) + "\n");
console.log(`Wrote ${examples.length} examples to tools/simulator/examples/`);
