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
// ---- Word-level examples (SIM1.5, model-v0.17.0 and v0.18.0) ----
// The scenario drives one-bit ports `X_0` (least significant) ... `X_3`; a bus_concat gathers them into a 4-bit word net, the
// word block works on it, and a bus_slice per bit takes the result back to one-bit ports `Y_0` ... The pane shows each run
// of bits as one word. A bus_concat's A0 is its most significant part, so the port for bit i goes to pin A(n-1-i).
const at = (b, ref) => endpoint(b.doc, pack, ref).at;
/** Ports for pins listed top to bottom, 4 grid steps apart and centred on the pins, joined by a jog at one x so no two wires cross. */
function fanIn(b, el, pins, ids, gap = 14) {
  const ys = pins.map((p) => at(b, `${el}.${p}`)[1]), x = at(b, `${el}.${pins[0]}`)[0];
  const mid = ys.reduce((a, y) => a + y, 0) / ys.length;
  pins.forEach((p, i) => {
    const y = mid + (i - (pins.length - 1) / 2) * 4;
    b.doc.ports.push({ id: ids[i], dir: "in", at: [x - gap, y] });
    b.wire({ kind: "port", id: ids[i] }, { kind: "pin", ref: `${el}.${p}` }, [[x - 3, y], [x - 3, ys[i]]]);
  });
}
/** A bus_concat of `prefix_0` ... `prefix_(n-1)` ports, its output wired to `pin`: the jog is at `jogX`, the concat's output y is `y`. */
function wordIn(b, prefix, n, pin, y, jogX) {
  const c = b.put("bus_concat", [jogX - 12, y - 3], { n });
  fanIn(b, c, Array.from({ length: n }, (_, i) => `A${n - 1 - i}`), Array.from({ length: n }, (_, i) => `${prefix}_${i}`), 14);   // pins run A(n-1) at the top to A0 at the bottom
  const [, py] = at(b, pin), [cx, cy] = at(b, `${c}.Y`);
  b.wire({ kind: "pin", ref: `${c}.Y` }, { kind: "pin", ref: pin }, [[jogX, cy], [jogX, py]]);
  return c;
}
/** One bus_slice per bit of the word on `src`, each to an output port `prefix_i`; the first is straight out, the others branch from a jog. */
function wordOut(b, src, n, prefix) {
  const [px, py] = at(b, src);
  const slices = Array.from({ length: n }, (_, j) => b.put("bus_slice", [px + 20, py - 1 + 8 * j], { hi: j, lo: j, in_bits: n }));
  const main = b.wire({ kind: "pin", ref: src }, { kind: "pin", ref: `${slices[0]}.A` });
  for (let j = 1; j < n; j++) b.wire({ kind: "wire", id: main, at: [px + 3, py] }, { kind: "pin", ref: `${slices[j]}.A` }, [[px + 3, py + 8 * j]]);
  slices.forEach((s, j) => b.port(`${s}.Y`, `${prefix}_${j}`, "out", 5));
}
/** The bits of a word as scenario values: `name_0` is the least significant. */
const bitsOf = (name, value, width = 4) => Object.fromEntries(Array.from({ length: width }, (_, i) => [`${name}_${i}`, String((value >> i) & 1)]));

// ---- 4-bit ripple adder (the wide adder block) ----
{
  const b = builder("ripple_adder_4bit", "4-bit ripple adder");
  const a = b.put("adder", [0, 0], { bits: 4 });
  wordIn(b, "A", 4, `${a}.A`, 19, -8);
  wordIn(b, "B", 4, `${a}.B`, 5, -9);
  b.port(`${a}.Cin`, "Cin", "in", 8); b.port(`${a}.Cout`, "Cout", "out", 6);
  wordOut(b, `${a}.S`, 4, "S");
  const add = (label, x, y, cin) => step(label, 1, { ...bitsOf("A", x), ...bitsOf("B", y), Cin: String(cin) });
  await finish(b, "4-bit ripple adder", [
    add("3 + 4", 3, 4, 0), add("9 + 6", 9, 6, 0), add("9 + 7: carry out", 9, 7, 0), add("15 + 15 + 1", 15, 15, 1), add("5 + 10 + 1: carry out", 5, 10, 1),
  ]);
}
// ---- 4-bit register with enable and synchronous reset ----
{
  const b = builder("register_4bit_enable_reset", "4-bit register with enable and reset");
  const r = b.put("register", [0, 0], { bits: 4, reset: "sync", ce: "on" });
  wordIn(b, "D", 4, `${r}.D`, 8, -8);
  b.port(`${r}.EN`, "EN", "in", 8); b.port(`${r}.RST`, "RST", "in", 8); b.port(`${r}.CLK`, "CLK", "in", 5);
  wordOut(b, `${r}.Q`, 4, "Q");
  const s = (label, v) => step(label, 1, v);
  await finish(b, "4-bit register with enable and reset", [
    s("reset asserted, clock low", { ...bitsOf("D", 10), EN: "1", RST: "1", CLK: "0" }), s("rising edge: reset to 0", { CLK: "1" }),
    s("reset released", { CLK: "0", RST: "0" }), s("rising edge: loads 1010", { CLK: "1" }),
    s("D changes to 0101", { CLK: "0", ...bitsOf("D", 5) }), s("enable low, rising edge: holds", { EN: "0", CLK: "1" }),
    s("enable high", { CLK: "0", EN: "1" }), s("rising edge: loads 0101", { CLK: "1" }),
    s("reset asserted, no edge: holds", { CLK: "0", RST: "1" }), s("rising edge: reset beats enable", { CLK: "1" }),
  ]);
}
// ---- 4-bit counter ----
{
  const b = builder("counter_4bit", "4-bit counter");
  const c = b.put("counter", [0, 0], { bits: 4, reset: "sync" });
  b.port(`${c}.RST`, "RST", "in", 8); b.port(`${c}.EN`, "EN", "in", 8); b.port(`${c}.CLK`, "CLK", "in", 5);
  wordOut(b, `${c}.Q`, 4, "Q");
  await finish(b, "4-bit counter", [
    step("count starts at 15 (set in the start state)", 1, { RST: "0", EN: "1", CLK: "0" }), step("rising edge: wraps to 0", 1, { CLK: "1" }),
    step(null, 1, { CLK: "0" }), step("rising edge: 1", 1, { CLK: "1" }), step(null, 1, { CLK: "0" }), step("rising edge: 2", 1, { CLK: "1" }),
    step(null, 1, { CLK: "0" }), step("rising edge: 3", 1, { CLK: "1" }),
    step("enable low", 1, { CLK: "0", EN: "0" }), step("rising edge: holds 3", 1, { CLK: "1" }),
    step("enable high", 1, { CLK: "0", EN: "1" }), step("rising edge: 4", 1, { CLK: "1" }),
    step("reset asserted", 1, { CLK: "0", RST: "1" }), step("rising edge: reset beats enable", 1, { CLK: "1" }),
  ]);
  const last = examples.at(-1);
  const file = new URL(last.scenario, out);
  const sc = JSON.parse(await Deno.readTextFile(file));
  sc.initial = { [c]: "1" };   // every bit 1: the first enabled edge wraps 15 to 0
  await Deno.writeTextFile(file, JSON.stringify(sc, null, 2) + "\n");
}
// ---- ROM lookup: the square of a 2-bit address ----
{
  const b = builder("rom_squares_lookup", "ROM lookup table: squares");
  const r = b.put("rom", [0, 0], { bits: 4, addr_bits: 2, contents: [0, 1, 4, 9] });
  wordIn(b, "ADDR", 2, `${r}.ADDR`, 6, -8);
  b.port(`${r}.EN`, "EN", "in", 8);
  wordOut(b, `${r}.DATA`, 4, "DATA");
  await finish(b, "ROM lookup table: squares", [
    step("address 0", 1, { ADDR_0: "0", ADDR_1: "0", EN: "1" }), step("address 1", 1, { ADDR_0: "1" }),
    step("address 2", 1, { ADDR_0: "0", ADDR_1: "1" }), step("address 3", 1, { ADDR_0: "1" }),
    step("address bit 0 unknown", 1, { ADDR_0: "X", ADDR_1: "1" }), step("disabled: output floats", 1, { ADDR_0: "0", EN: "0" }),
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
