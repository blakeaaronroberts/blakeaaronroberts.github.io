// EMB1.8: analyze.js and sweep.js keep their own copies of the next-step sentences (no cross-tool import).
// This fails if a copy drifts from domains.js.
import { nextStep } from "../src/domains.js";
import { analyzeText, machineOnlyMessage, sequentialMessage } from "../../logic/analyze/src/analyze.js";
import { STATEFUL_NEXT_STEP } from "../../schematic-editor/src/sweep.js";
import { assertEquals } from "../../schematic-editor/test/helpers.js";

const example = (n) => Deno.readTextFileSync(new URL(`../../shared/src/logic/model/examples/${n}.json`, import.meta.url));

Deno.test("analyze.js: stores-state (Combinational) equals domains.js", () => {
  const r = analyzeText(example("d_flipflop"));
  assertEquals(r.verdict.sequential || r.verdict.reasons.some((x) => x.kind === "sequential"), true);   // it ran the sequential path
  assertEquals(sequentialMessage(r, "combinational"), nextStep("stores-state", "combinational"));
});

Deno.test("analyze.js: no-machine-functions (Sequential) equals domains.js", () => {
  const r = analyzeText(example("full_adder_gates"));
  assertEquals(machineOnlyMessage(r, "sequential"), nextStep("no-machine-functions", "sequential"));
});

Deno.test("sweep.js: no-truth-table (Combinational) equals domains.js", () => {
  assertEquals(STATEFUL_NEXT_STEP, nextStep("no-truth-table", "combinational"));
});
