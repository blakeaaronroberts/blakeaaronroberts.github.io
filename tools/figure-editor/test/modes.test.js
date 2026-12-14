// EMB1.6: no "has no ..." dead end shows where it cannot apply.
import { nextStep } from "../src/domains.js";
import { circuitFunctions, machineFunctions } from "../src/function.js";
import { drawPart, logicFigures } from "../src/figures.js";
import { parseCircuit } from "../../schematic-editor/src/index.js";
import { buildCircuit } from "../../shared/src/logic/build.js";
import { fromTable } from "../../shared/src/logic/model/logic/index.mjs";
import { assert, assertEquals, pack, typeset } from "../../schematic-editor/test/helpers.js";

const flipflop = Deno.readTextFileSync(new URL("../../shared/src/logic/model/examples/d_flipflop.json", import.meta.url));
const gates = JSON.stringify(buildCircuit([fromTable({ id: "F", output: "F", variables: ["A", "B"], table: "0001" })]));
const empty = JSON.stringify({ schema: "circuit/0.3", id: "e", elements: [], ports: [], wires: [], nets: {} });
const DEAD_END = /\bhas no\b|\bhave no\b|no truth table|no function|no flip-flop/i;
const MODES = ["combinational", "sequential"];

Deno.test("no next-step prompt says what is absent, in either mode", () => {
  for (const kind of ["no-function", "stores-state", "no-machine-functions", "no-truth-table", "hidden-part", "no-part:circuit", "no-part:truth", "no-part:kmap"])
    for (const mode of [...MODES, null]) { const t = nextStep(kind, mode); assert(t === null || !DEAD_END.test(t), `${kind} ${mode}: ${t}`); }
  assertEquals(nextStep("stores-state", "sequential") !== nextStep("stores-state", "combinational"), true, "mode-aware");
  assertEquals(nextStep("stores-state", null), null);
});

Deno.test("Function section: no dead-end sentence in a domain mode, for an empty, a stateful and a combinational circuit", () => {
  for (const mode of MODES) for (const text of [empty, flipflop, gates]) {
    for (const r of [circuitFunctions(text, mode), machineFunctions(text, mode)]) assert(!r.message || !DEAD_END.test(r.message), `${mode}: ${r.message}`);
  }
  assert(/Switch to Sequential/.test(circuitFunctions(flipflop, "combinational").message), "Combinational offers Sequential");
  assert(!/Switch to Sequential/.test(circuitFunctions(flipflop, "sequential").message ?? ""), "Sequential does not");
  assert(circuitFunctions(empty, "combinational").message.includes("Add an input"), "an empty circuit gets a start prompt");
  assert(machineFunctions(flipflop, "sequential").functions?.length > 0, "Sequential still gets its functions");
  assert(circuitFunctions(gates, "combinational").functions?.length > 0, "a combinational circuit is unchanged");
});

Deno.test("with no mode (the full Workbench) the messages are as before", () => {
  assert(/has no function/.test(circuitFunctions(empty).message));
  assert(/no truth table/.test(circuitFunctions(flipflop).message));
});

const golden = JSON.parse(await Deno.readTextFile(new URL("fixtures/figures-golden.json", import.meta.url)));
Deno.test("figures: a stateful circuit gets a prompt in Combinational and no truth-table part in Sequential", () => {
  const doc = parseCircuit(flipflop).doc, o = { doc, pack, roles: {}, typeset: new Map() };
  const comb = logicFigures({ ...o, mode: "combinational" });
  assert(comb.cannot.length === 2 && comb.cannot.every((c) => !DEAD_END.test(c.message) && /Switch to Sequential/.test(c.message)), JSON.stringify(comb.cannot));
  const seq = logicFigures({ ...o, mode: "sequential" });
  assertEquals(seq.cannot, []);
  assertEquals(seq.hidden, ["truth-table", "kmap"]);
  assert(/no truth table/.test(logicFigures(o).cannot[0].message), "no mode: as before");
});

Deno.test("figures: a part the design cannot draw gets a next step, not 'has no'", async () => {
  const o = { circuit: golden.circuit, wavedrom: null, pack, frame: -1, typeset: new Map([...typeset, ...Object.entries(golden.typesets)]), typesetAll: async () => {}, figureRoles: golden.figureRoles };
  const missing = await drawPart("kmap Z", { ...o, mode: "combinational" });
  assert(missing.cannot && !DEAD_END.test(missing.cannot.message) && /output/.test(missing.cannot.message), JSON.stringify(missing));
  assert(/has no kmap Z/.test((await drawPart("kmap Z", o)).cannot.message), "no mode: as before");
});
