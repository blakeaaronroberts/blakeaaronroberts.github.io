// L5.5: function files opened in the analyzer (from the truth table, the K-map tool, the solver, or the analyzer's own
// "Download function files") become one `output = expression` line each, and analyze to the same table.
// Run: quarto run tools/logic/analyze/test/run.js
import { analyzeText, linesOfFunctionFiles } from "../src/analyze.js";
import { functionFile } from "../../../shared/src/logic/export.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("the analyzer's own function files open again and give the same tables", () => {
  for (const text of ["S = A ^ B\nC = AB\n", "M = AB + AC + BC\n", "Y = (A + B)(A' + C)\n"]) {
    const r = analyzeText(text);
    const fns = r.groups.flatMap((g) => g.functions);
    const lines = linesOfFunctionFiles(fns.map((fn) => functionFile(fn)));
    assert(lines, `${text}: every file is a function file`);
    const again = analyzeText(lines.join("\n") + "\n");
    assertEquals(again.groups.flatMap((g) => g.functions.map((f) => [f.output ?? f.id, f.variables, f.table])), fns.map((f) => [f.output ?? f.id, f.variables, f.table]), text);
  }
});

Deno.test("a file holding an array of functions gives one line per function", () => {
  const r = analyzeText("S = A ^ B\nC = AB\n");
  const list = r.groups.flatMap((g) => g.functions).map((fn) => JSON.parse(functionFile(fn)));
  const lines = linesOfFunctionFiles([JSON.stringify(list)]);
  assertEquals(lines?.length, 2);
  assert(lines[0].startsWith("S = ") && lines[1].startsWith("C = "), lines.join(" | "));
});

Deno.test("anything that is not a function file gives null, so the caller treats the text as a circuit", () => {
  assertEquals(linesOfFunctionFiles(['{"schema":"circuit/0.2"}']), null);
  assertEquals(linesOfFunctionFiles(["not json"]), null);
  assertEquals(linesOfFunctionFiles([]), null);
  const fn = functionFile(analyzeText("Y = A\n").groups[0].functions[0]);
  assertEquals(linesOfFunctionFiles([fn, "{}"]), null, "one bad file refuses the set");
});
