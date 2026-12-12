// T2.3: per-step export plan, frame content and the refusal on untypeset labels.
import { stepExportPlan, stepCaption, withStepCaption, untypesetLabels } from "../src/stepexport.js";
import { pageShell } from "../src/shell.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("T2.3: one SVG and one PNG per step, numbered, in step order", () => {
  const plan = stepExportPlan({ stem: "fig", steps: 3 });
  assert(plan.length === 6, "two files per step");
  assert(plan.map((p) => p.name).join() === "fig-01.svg,fig-01.png,fig-02.svg,fig-02.png,fig-03.svg,fig-03.png", plan.map((p) => p.name).join());
  assert(plan.every((p, i) => p.step === Math.floor(i / 2) && p.frame === null), "step index, no frames");
  assert(stepExportPlan({ steps: 0 }).length === 0, "no steps, no files");
  assert(stepExportPlan({ stem: "f", steps: 100 })[0].name === "f-001.svg", "numbers widen past 99");
});

Deno.test("T2.3: with frames, each step carries its frame name; extra frames are ignored", () => {
  const plan = stepExportPlan({ stem: "f", steps: 2, frames: ["Reset", "Run", "Extra"] });
  assert(plan.length === 4 && plan[0].frame === "Reset" && plan[3].frame === "Run", "frame i is step i");
  const part = stepExportPlan({ stem: "f", steps: 3, frames: ["A"] });
  assert(part[2].frame === null && part[4].frame === null, "steps without a frame have none");
});

Deno.test("T2.3: IEEE caption and frame content in the SVG", () => {
  assert(stepCaption({ step: 2, steps: 8, frame: "Run" }) === "Fig. 3. Timing diagram, step 3 of 8 (Run).", "caption");
  assert(stepCaption({ step: 0, steps: 2 }) === "Fig. 1. Timing diagram, step 1 of 2.", "caption without a frame");
  const svg = withStepCaption('<svg width="1" height="1"><g/></svg>', "Fig. 1. A & B.", "R<1>");
  assert(svg.startsWith('<svg width="1" height="1"><title>Fig. 1. A &amp; B.</title><desc class="td-frame">R&lt;1&gt;</desc><g/>'), svg);
  assert(!withStepCaption('<svg><g/></svg>', "c").includes("<desc"), "no frame, no desc");
});

Deno.test("T2.3: untypeset TeX labels refuse the export", () => {
  const ok = new Map([["$V_{DD}$", { ok: true }], ["$bad$", { ok: false }]]);
  assert(untypesetLabels(["clk", "$V_{DD}$"], ok).length === 0, "typeset and plain labels pass");
  assert(untypesetLabels(["$bad$", "$new$", "$bad$", "q"], ok).join() === "$bad$,$new$", "failed and missing, once each");
  assert(untypesetLabels(["$x$"], null).length === 1, "no results at all");
});

Deno.test("T2.3: the page offers the per-step export", () => {
  assert(pageShell("b").includes('data-do="steps-export"'), "Export steps button");
});
