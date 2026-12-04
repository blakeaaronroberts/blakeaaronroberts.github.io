// The simulator's examples (SIM1.3): each circuit in examples/ simulates its own scenario to the answers worked out by hand
// here (not read back from the engine), through the pinned model-v0.19.0. Also what the engine refuses and what it still does
// not model. The circuits are built by scripts/build-examples.js; the tests read the committed files.
import { describe, simulate } from "../../shared/src/sim/simulate.mjs";
import { NOT_YET, logLines } from "../src/log.js";
import { signalWords } from "../src/words.js";
import { run } from "../src/scenario.js";
import { assert, assertEquals, assertThrows } from "./fixtures.js";

const read = (rel) => JSON.parse(Deno.readTextFileSync(new URL(`../examples/${rel}`, import.meta.url)));
const index = read("index.json").examples;
const example = (id) => { const x = index.find((e) => e.id === id); assert(x, `no example ${id}`); return { circuit: read(x.circuit), scenario: read(x.scenario) }; };

/** Each signal's level at the start of every scenario step (zero delay: a step's changes all happen at its start). */
function table(trace, signals) {
  return trace.steps.map((s) => signals.map((name) => {
    let v = "X";
    for (const c of trace.changes) if (c.signal === name && c.t <= s.start) v = c.value;
    return v;
  }).join(""));
}
const check = (id, signals, expected) => {
  const { circuit, scenario } = example(id);
  const r = run(circuit, scenario);
  assert(r.ok, `${id}: ${r.error}`);
  assertEquals(table(r.trace, signals), expected, id);
  return r.trace;
};

Deno.test("every listed example has a circuit and a scenario that simulate, and none has an unsimulated element", () => {
  assert(index.length >= 17, `${index.length} examples`);
  for (const x of index) {
    const c = read(x.circuit), s = read(x.scenario);
    assertEquals(s.circuit, c.id, `${x.id}: scenario names its circuit`);
    assertEquals(describe(c).notSimulated, [], x.id);
    assert(run(c, s).ok, `${x.id} runs`);
    assert(x.name && !/figure|fig\.|example \d/i.test(x.name), `${x.id}: named by what it is`);
  }
});

Deno.test("XNOR equality check: Y is 1 exactly when A equals B", () => check("xnor_equality", ["Y"], ["1", "0", "0", "1"]));

Deno.test("half adder: S is A xor B and Cout is A and B", () => check("half_adder", ["S", "Cout"], ["00", "10", "10", "01"]));

Deno.test("2:1 multiplexer: S picks the input; an unknown S gives X unless both inputs agree", () =>
  check("mux_2to1", ["Y"], ["0", "1", "1", "0", "X", "1"]));

Deno.test("4:1 multiplexer with enable: S1 S0 pick I0..I3; a disabled multiplexer outputs 0", () =>
  check("mux_4to1_enable", ["Y"], ["0", "1", "0", "1", "0"]));

Deno.test("2-to-4 decoder with enable: one output high for the address; a disabled decoder outputs 0 (Blake's decision)", () =>
  check("decoder_2to4_enable", ["Y0", "Y1", "Y2", "Y3"], ["1000", "0100", "0010", "0001", "0000"]));

Deno.test("tristate buffer: Y follows A while EN is 1 and is Z when disabled (Blake's decision)", () =>
  check("tristate_buffer", ["Y"], ["0", "1", "Z", "Z"]));

Deno.test("2:1 multiplexer from tristate buffers: exactly one buffer drives Y, so Y never floats", () => {
  const trace = check("mux_from_tristates", ["Y"], ["0", "1", "1", "0"]);
  assert(!trace.changes.some((c) => c.signal === "Y" && c.value === "Z"), "Y never floats");
});

Deno.test("1-bit equality comparator: EQ is 1 when A equals B", () => check("equality_comparator_1bit", ["EQ"], ["1", "0", "0", "1"]));

Deno.test("1-bit magnitude comparator: GT, EQ, LT are one-hot for A against B", () =>
  check("magnitude_comparator_1bit", ["GT", "EQ", "LT"], ["010", "001", "100", "010"]));

Deno.test("full adder from gates: the sum net (n_g2) is the parity and the carry net (n_g5) the majority of A, B, Cin", () =>
  check("full_adder_gates", ["n_g2", "n_g5"], ["00", "10", "10", "01", "10", "01", "01", "11"]));

Deno.test("D latch: transparent while CLK is 1, holds while it is 0, unknown until first opened", () =>
  check("d_latch_transparent", ["Q", "Qn"], ["XX", "01", "10", "10", "10", "01"]));

Deno.test("SR latch from NAND gates: set, hold, reset, hold", () => check("nand_sr_latch", ["Q", "Qn"], ["10", "10", "01", "01"]));

Deno.test("D flip-flop: Q takes D only on a rising edge; unknown until the first one", () =>
  check("d_flipflop", ["Q", "Qn"], ["XX", "10", "10", "10", "01"]));

/** A word's level at the start of every scenario step, most significant bit first: `word(trace, "S", 4)` joins S_3 S_2 S_1 S_0. */
const word = (trace, name, width) => table(trace, Array.from({ length: width }, (_, i) => `${name}_${width - 1 - i}`));

Deno.test("4-bit ripple adder: S and Cout are A + B + Cin, worked by hand (3+4, 9+6, 9+7, 15+15+1, 5+10+1)", () => {
  const trace = check("ripple_adder_4bit", ["Cout"], ["0", "0", "1", "1", "1"]);
  assertEquals(word(trace, "S", 4), ["0111", "1111", "0000", "1111", "0000"]);   // 7, 15, 16 mod 16, 31 mod 16, 16 mod 16
  assertEquals(word(trace, "A", 4), ["0011", "1001", "1001", "1111", "0101"]);
  const labels = signalWords(trace.signals).map((w) => w.label);
  for (const l of ["A[3:0]", "B[3:0]", "S[3:0]"]) assert(labels.includes(l), `${l} is a word in the trace: ${labels}`);
});

Deno.test("4-bit register with enable and reset: reset to 0 on an edge, load D when enabled, hold when not, reset beats enable", () => {
  const trace = check("register_4bit_enable_reset", ["CLK"], ["0", "1", "0", "1", "0", "1", "0", "1", "0", "1"]);
  // before the first edge the register is unknown; edge 1 resets; edge 2 loads 1010; edge 3 has EN low so holds; edge 4 loads 0101;
  // RST rising with no edge changes nothing; edge 5 has RST and EN both high and resets.
  assertEquals(word(trace, "Q", 4), ["XXXX", "0000", "0000", "1010", "1010", "1010", "1010", "0101", "0101", "0000"]);
});

Deno.test("4-bit counter: starts at 15 from the start state, wraps to 0, counts, holds when disabled, reset beats enable", () => {
  const { circuit, scenario } = example("counter_4bit");
  assertEquals(scenario.initial, { [circuit.elements.find((e) => e.type === "counter").id]: "1" });
  const trace = check("counter_4bit", ["CLK"], ["0", "1", "0", "1", "0", "1", "0", "1", "0", "1", "0", "1", "0", "1"]);
  assertEquals(word(trace, "Q", 4), ["1111", "0000", "0000", "0001", "0001", "0010", "0010", "0011", "0011", "0011", "0011", "0100", "0100", "0000"]);
});

Deno.test("ROM lookup: the word at the address is its square (0, 1, 4, 9); an unknown address bit gives X only where 4 and 9 differ; disabled floats", () => {
  const trace = check("rom_squares_lookup", ["EN"], ["1", "1", "1", "1", "1", "0"]);
  // address 1X is 2 or 3: 0100 and 1001 agree only in bit 1 (0).
  assertEquals(word(trace, "DATA", 4), ["0000", "0001", "0100", "1001", "XX0X", "ZZZZ"]);
});

Deno.test("model-v0.18.0 refuses what it cannot size: a word pin on a one-bit net, a wide decoder", () => {
  const scenario = { schema: "scenario/0.2", id: "s", circuit: "w", inputs: ["P"], steps: [{ duration: 1, values: { P: "0" } }] };
  const on = (type, params, net) => ({ schema: "circuit/0.3", id: "w", elements: [{ id: "u", type, params }], ports: [{ id: "P", dir: "in" }], nets: { n: net } });
  assertThrows(() => simulate(on("adder", { bits: 4 }, ["u.A", "P"]), scenario), /every pin on a net must be the same width/, "4-bit adder on a port");
  assertThrows(() => simulate(on("equality_comparator", null, ["u.A", "P"]), scenario), /every pin on a net must be the same width/, "comparator without bits is 4 bits wide");
  assert(simulate(on("equality_comparator", { bits: 1 }, ["u.A", "P"]), scenario), "bits 1 simulates");
  assertThrows(() => simulate(on("decoder", { bits: 2 }, ["u.A", "P"]), scenario), /no word model/, "decoder wider than 1 bit");
});

Deno.test("what still does not simulate is listed by type, and the pane's standing list matches describe()", () => {
  const c = { schema: "circuit/0.3", id: "x", elements: [...NOT_YET, "adder", "register", "counter", "rom", "xnor_gate"].map((type, i) => ({ id: `e${i}`, type })), ports: [], nets: {} };
  assertEquals(describe(c).notSimulated.map((e) => e.type), NOT_YET);
  const { circuit, scenario } = example("xnor_equality");
  const notes = logLines(run(circuit, scenario).trace, { notSimulated: describe(c).notSimulated }).filter((l) => l.kind === "note");
  assertEquals(notes.length, NOT_YET.length);
});

Deno.test("buffer (model-v0.19.0): passes 0, 1 and X, turns Z into X, and the simulator pane runs it with nothing unmodelled", () => {
  const circuit = { schema: "circuit/0.2", id: "buf", elements: [{ id: "buf1", type: "buffer", params: {} }],
    ports: [{ id: "A", dir: "in" }, { id: "Y", dir: "out" }],
    nets: { A: ["A", "buf1.A"], Y: ["buf1.Y", "Y"] } };
  const scenario = { schema: "scenario/0.2", id: "buf_tb", circuit: "buf", inputs: ["A"],
    steps: ["0", "1", "X", "Z"].map((v) => ({ duration: 10, values: { A: v } })) };
  assertEquals(describe(circuit).notSimulated, []);
  const r = run(circuit, scenario);
  assert(r.ok, r.error);
  assertEquals(table(r.trace, ["Y"]), ["0", "1", "X", "X"]);
});
