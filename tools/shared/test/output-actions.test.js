// Copy and Export formats, file names and the remembered copy format (src/output-actions.js).
import { COPY_FORMAT_KEY, exportEntries, OUTPUT_FORMATS, copyFormat, outputFileName, resolveOutputFormat, setCopyFormat } from "../src/output-actions.js";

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

const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
const memory = (start) => { const m = new Map(start); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

Deno.test("the copy format is one remembered setting, TeX until chosen, and safe when storage fails", () => {
  assert(copyFormat(memory()) === "latex", "default");
  assert(copyFormat(memory([[COPY_FORMAT_KEY, "markdown"]])) === "markdown", "remembered");
  assert(copyFormat(memory([[COPY_FORMAT_KEY, "svg"]])) === "latex", "a bad stored value is ignored");
  assert(copyFormat(broken) === "latex", "storage that throws");
  const kept = memory();
  setCopyFormat("markdown", kept);
  assert(kept.m.get(COPY_FORMAT_KEY) === "markdown");
  setCopyFormat("latex", broken);
  assert(copyFormat(broken) === "latex" && copyFormat(kept) === "latex", "the choice holds on this page though it could not be stored");
  let threw = false;
  try { setCopyFormat("png", kept); } catch { threw = true; }
  assert(threw, "only the two copy formats");
});

Deno.test("export entries default to SVG and PNG; an empty list leaves out the menu", () => {
  assert(exportEntries().map(([k]) => k).join() === "svg,png");
  assert(exportEntries([]).length === 0);
  assert(exportEntries(["svg", "zip"]).map(([k]) => k).join() === "svg");
});
