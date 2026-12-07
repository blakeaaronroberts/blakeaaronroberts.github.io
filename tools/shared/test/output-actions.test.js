import { OUTPUT_FORMATS, outputFileName, resolveOutputFormat } from "../src/output-actions.js";

const assert = (condition, message) => { if (!condition) throw new Error(message ?? "assertion failed"); };

Deno.test("the four output formats have real copy or download types", () => {
  assert(Object.keys(OUTPUT_FORMATS).join() === "latex,markdown,svg,png");
  assert(OUTPUT_FORMATS.latex.action === "copy" && OUTPUT_FORMATS.markdown.action === "copy");
  assert(OUTPUT_FORMATS.svg.action === "export" && OUTPUT_FORMATS.png.action === "export");
  assert(OUTPUT_FORMATS.png.mime === "image/png");
});

Deno.test("output format suppliers resolve only when their action is requested", async () => {
  let reads = 0;
  const result = await resolveOutputFormat({ latex: () => { reads++; return "\\(a+b\\)"; } }, "latex");
  assert(reads === 1 && result.value === "\\(a+b\\)");
  let threw = false;
  try { await resolveOutputFormat({}, "svg"); } catch { threw = true; }
  assert(threw, "missing output should be explicit");
});

Deno.test("output filenames are safe and keep the requested extension", () => {
  assert(outputFileName("Adder / Sum", "svg") === "adder-sum.svg");
  assert(outputFileName("  ", "markdown") === "output.md");
  let threw = false;
  try { outputFileName("Adder", "csv"); } catch { threw = true; }
  assert(threw, "unsupported formats must be rejected");
});
