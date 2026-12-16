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

// SHELL1.11: the host's copies of module names stay in step with tabs.js: every tab has an icon, a panel in app.js and a view command.
import { SECTIONS, TAB_ICONS } from "../src/tabs.js";
Deno.test("tabs.js: every module has an icon, a section panel and a view command in the Schematic Editor's app.js", () => {
  const app = Deno.readTextFileSync(new URL("../../schematic-editor/src/app.js", import.meta.url));
  for (const [key] of SECTIONS) {
    assertEquals(typeof TAB_ICONS[key], "string", `icon for ${key}`);
    if (key === "figure") continue;
    assertEquals(new RegExp(`\\bview${key}: \\(\\) => setView\\("${key}"\\)`).test(app), true, `view${key} command`);
    if (key !== "slide") assertEquals(new RegExp(`^    ${key}: \``, "m").test(app), true, `${key} section panel`);   // BUG24b: Slide is a module tab (modules.js), its panel comes from parts.modules
  }
});
