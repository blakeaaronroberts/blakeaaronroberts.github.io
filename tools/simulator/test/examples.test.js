// The simulator's examples (SIM1.3): each circuit in examples/ simulates its own scenario to the answers worked out by hand
// here (not read back from the engine), through the pinned model-v0.16.0. Also what the engine refuses and what it still does
// not model. The circuits are built by scripts/build-examples.js; the tests read the committed files.
import { describe, simulate } from "../../shared/src/sim/simulate.mjs";
import { logLines } from "../src/log.js";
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
  assert(index.length >= 12, `${index.length} examples`);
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

Deno.test("model-v0.16.0 refuses a word-wide (bits above 1) element instead of guessing", () => {
  for (const [type, params] of [["xnor_gate", null], ["mux", { bits: 4 }], ["decoder", { bits: 2 }], ["tristate_buffer", { bits: 8 }], ["equality_comparator", { bits: 4 }], ["magnitude_comparator", { bits: 2 }]]) {
    if (!params) continue;
    const pins = { mux: ["I0", "I1", "S0", "Y"], decoder: ["A1", "A0", "Y0", "Y1", "Y2", "Y3"], tristate_buffer: ["A", "EN", "Y"], equality_comparator: ["A", "B", "EQ"], magnitude_comparator: ["A", "B", "GT", "EQ", "LT"] }[type];
    const c = { schema: "circuit/0.3", id: "w", elements: [{ id: "u", type, params }], ports: [], nets: Object.fromEntries(pins.map((p) => [p, [`u.${p}`]])) };
    assertThrows(() => simulate(c, { schema: "scenario/0.2", id: "s", circuit: "w", inputs: [], steps: [{ duration: 1, values: {} }] }), /not simulated yet/, type);
  }
});

Deno.test("what still does not simulate is listed by type: blocks and arithmetic words (describe, then the log's note)", () => {
  const c = { schema: "circuit/0.3", id: "x", elements: [{ id: "a1", type: "adder" }, { id: "r1", type: "register" }, { id: "g1", type: "xnor_gate" }], ports: [], nets: {} };
  assertEquals(describe(c).notSimulated, [{ id: "a1", type: "adder" }, { id: "r1", type: "register" }]);
  const { circuit, scenario } = example("xnor_equality");
  const notes = logLines(run(circuit, scenario).trace, { notSimulated: describe(c).notSimulated }).filter((l) => l.kind === "note");
  assertEquals(notes.length, 2);
});
