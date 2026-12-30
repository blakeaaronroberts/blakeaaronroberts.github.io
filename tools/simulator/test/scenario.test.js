// The scenario grid: edits, generated input patterns, and the simulation-scenario file.
import { LEVELS, addStep, fit, fromGrid, generate, inputsOf, newScenario, parse, removeStep, run, setCell, setDuration, setLabel, stringify, toGrid } from "../src/scenario.js";
import { assert, assertEquals, assertThrows, circuit, latchScenario } from "./fixtures.js";

Deno.test("a new scenario has every input at 0 and simulates", () => {
  const c = circuit("nand_sr_latch"), s = newScenario(c);
  assertEquals([s.inputs, s.steps.length, s.schema], [["Sn", "Rn"], 1, "scenario/0.2"]);
  assertEquals(run(c, s).ok, true);
});

Deno.test("the grid expands carried-forward values and writes them back compressed", () => {
  const s = latchScenario(), g = toGrid(s);
  assertEquals(g.rows.map((r) => r.cells), [{ Sn: "1", Rn: "1" }, { Sn: "1", Rn: "1" }, { Sn: "1", Rn: "0" }, { Sn: "1", Rn: "1" }]);
  assertEquals(fromGrid(g, s), s, "round trip returns the scenario unchanged");
});

Deno.test("setCell changes one cell; the other steps keep what they showed", () => {
  const s = setCell(latchScenario(), 1, "Sn", "0");
  assertEquals(toGrid(s).rows.map((r) => r.cells.Sn), ["1", "0", "1", "1"]);
  assertThrows(() => setCell(s, 1, "Sn", "2"), /level must be/);
  assertThrows(() => setCell(s, 9, "Sn", "0"), /not in the scenario/);
  assertThrows(() => setCell(s, 1, "nope", "0"), /not an input/);
  assertEquals(run(circuit("nand_sr_latch"), s).ok, true);
});

Deno.test("add, remove, duration and label edit steps; the first step always sets every input", () => {
  let s = addStep(latchScenario(), 0);
  assertEquals(s.steps.length, 5);
  assertEquals(s.steps[1].values, {}, "a new step holds every input");
  s = setDuration(setLabel(s, 1, "added"), 1, 3);
  assertEquals([s.steps[1].label, s.steps[1].duration], ["added", 3]);
  s = removeStep(s, 0);
  assertEquals(Object.keys(s.steps[0].values).sort(), ["Rn", "Sn"], "after removing step 0, the new first step sets all inputs");
  assertThrows(() => setDuration(s, 0, 0), /duration/);
  assertThrows(() => removeStep(newScenario(circuit("nand_sr_latch")), 0), /at least one step/);
  assertEquals(run(circuit("nand_sr_latch"), s).ok, true);
});

Deno.test("removing steps keeps a force inside the scenario", () => {
  let s = { ...latchScenario(), force: [{ net: "Q", level: "1", from: 2, to: 3 }] };
  s = removeStep(removeStep(s, 3), 2);
  assertEquals(s.force, undefined, "a force that starts after the last step is dropped");
  s = { ...latchScenario(), force: [{ net: "Q", level: "1", from: 1, to: 3 }] };
  assertEquals(removeStep(s, 3).force, [{ net: "Q", level: "1", from: 1, to: 2 }], "one that ends after it is cut short");
});

Deno.test("generators: clock, hold and count", () => {
  const c = circuit("d_flipflop");
  let s = addStep(addStep(addStep(addStep(addStep(newScenario(c))))));
  assertEquals(toGrid(generate(s, "clock", { input: "CLK", period: 2 })).rows.map((r) => r.cells.CLK).join(""), "010101");
  assertEquals(toGrid(generate(s, "clock", { input: "CLK", period: 4, high: 1 })).rows.map((r) => r.cells.CLK).join(""), "000100");
  assertEquals(toGrid(generate(s, "hold", { input: "D", level: "X" })).rows.map((r) => r.cells.D).join(""), "XXXXXX");
  const counted = toGrid(generate(s, "count", { inputs: ["D", "CLK"] })).rows;
  assertEquals(counted.map((r) => r.cells.D + r.cells.CLK), ["00", "01", "10", "11", "00", "01"]);
  assertThrows(() => generate(s, "clock", { input: "CLK", period: 1 }), /period/);
  assertThrows(() => generate(s, "clock", { input: "CLK", period: 2, high: 2 }), /high time/);
  assertThrows(() => generate(s, "saw", {}), /unknown generator/);
  assertEquals(run(c, generate(s, "clock", { input: "CLK" })).ok, true);
});

Deno.test("fit adds new inputs at 0 and drops ones the circuit no longer has", () => {
  const s = latchScenario(), c = { ...circuit("nand_sr_latch") };
  const more = { ...c, ports: [...c.ports, { id: "En", dir: "in", at: [0, 0] }] };
  const added = fit(more, s);
  assertEquals(added.inputs, ["Sn", "Rn", "En"]);
  assertEquals(toGrid(added).rows.every((r) => r.cells.En === "0"), true);
  const fewer = { ...c, ports: c.ports.filter((p) => p.id !== "Rn") };
  const dropped = fit(fewer, s);
  assertEquals([dropped.inputs, inputsOf(fewer)], [["Sn"], ["Sn"]]);
  assert(dropped.steps.every((st) => !("Rn" in st.values)));
});

Deno.test("parse and stringify read a scenario file; run reports the engine's reason instead of throwing", () => {
  const s = latchScenario();
  assertEquals(parse(stringify(s)), s);
  assertThrows(() => parse("{"), /not JSON/);
  assertThrows(() => parse('{"schema":"circuit/0.4"}'), /not a scenario/);
  assertThrows(() => parse('{"schema":"scenario/0.2","inputs":[],"steps":[]}'), /at least one step/);
  const bad = run(circuit("nand_sr_latch"), { ...s, inputs: ["Sn", "Rn", "Zz"] });
  assertEquals(bad.ok, false);
  assert(/Zz/.test(bad.error), bad.error);
  assertEquals(LEVELS, ["0", "1", "X", "Z"]);
});

Deno.test("a scenario edited through the grid gives the same trace as the same scenario written by hand", () => {
  const c = circuit("nand_sr_latch"), by = setCell(setCell(newScenario(c, { id: "hand" }), 0, "Sn", "1"), 0, "Rn", "1");
  const hand = { schema: "scenario/0.2", id: "hand", circuit: c.id, inputs: ["Sn", "Rn"], steps: [{ duration: 1, values: { Sn: "1", Rn: "1" } }] };
  assertEquals(run(c, by).trace, run(c, hand).trace);
});
