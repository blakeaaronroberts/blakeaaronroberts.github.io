// EMB1.7: in a domain Workbench (mode set) the analyzer's dead-end messages are next steps; no mode keeps today's text.
import { analyzeText, sequentialMessage, machineOnlyMessage } from "../src/analyze.js";
import { resultOf, formats } from "../src/index.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b) => assert(JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const example = (name) => Deno.readTextFileSync(new URL(`../../../shared/src/logic/model/examples/${name}.json`, import.meta.url));
const ff = () => analyzeText(example("d_flipflop"));

Deno.test("no mode: sequential and machine-only text unchanged", () => {
  eq(sequentialMessage(ff()), "This circuit stores state (ff is a D flip-flop), so it has no truth table.");
  eq(resultOf(ff()).message, "This circuit stores state (ff is a D flip-flop), so it has no truth table.");
});

Deno.test("combinational: stored state offers Sequential; sequential drops the clause", () => {
  eq(sequentialMessage(ff(), "combinational"), "This circuit stores state. Switch to Sequential to see its state and outputs.");
  eq(resultOf(ff(), { mode: "combinational" }).message, "This circuit stores state. Switch to Sequential to see its state and outputs.");
  eq(sequentialMessage(ff(), "sequential"), "This circuit stores state (ff is a D flip-flop).");
});

Deno.test("machine-only: no-state circuit in Sequential asks for a flip-flop; Combinational hides it (null)", () => {
  const comb = analyzeText(example("full_adder_gates"));
  eq(machineOnlyMessage(comb), "This circuit stores no state, so it is not a state machine. The Function tab shows its truth table.");
  eq(machineOnlyMessage(comb, "sequential"), "Add a flip-flop in the Schematic to start a state machine.");
  eq(machineOnlyMessage(comb, "combinational"), null);
});

Deno.test("not combinational: mode drops the dead-end label", () => {
  const latch = analyzeText(example("nand_sr_latch"));
  const plain = resultOf(latch);
  eq(plain.code, "not-combinational");   // the SR latch loops back on itself: it ran the not-combinational path
  assert(/^Not combinational: /.test(plain.message));
  const moded = resultOf(latch, { mode: "combinational" });
  eq(moded.code, "not-combinational");
  assert(moded.message.length > 0 && !/^Not combinational/.test(moded.message), moded.message);
});
