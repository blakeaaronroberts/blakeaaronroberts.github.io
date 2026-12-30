// L5.5: function files opened in the analyzer (from the truth table, the K-map tool, the solver, or the analyzer's own
// "Download function files") become one `output = expression` line each, and analyze to the same table.
// Run: quarto run tools/logic/analyze/test/run.js
import { analyzeText, linesOfFunctionFiles } from "../src/analyze.js";
import { functionFile } from "../../../shared/src/logic/export.js";
import { checkAnswer } from "../src/check.js";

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

const fileOf = (fn) => JSON.stringify({ schema: "function/0.1", id: fn.output, ...fn });
const tablesOf = (r) => r.groups.flatMap((g) => g.functions.map((f) => [f.output, f.variables, f.table]));

Deno.test("a function file's don't cares stay don't cares", () => {
  const lines = linesOfFunctionFiles([fileOf({ output: "F", variables: ["A", "B", "C"], table: "1---0001", minimal: { sop: ["A' + BC"] } })]);
  assertEquals(lines, ["F(A, B, C) = 1XXX0001"]);
  const r = analyzeText(lines.join("\n"));
  assertEquals(r.error, undefined);
  assertEquals(tablesOf(r), [["F", ["A", "B", "C"], "1---0001"]]);
  assertEquals(r.groups[0].dontCares, 3);
});

Deno.test("a table line keeps its values when its inputs are in another order or another line adds one", () => {
  // F(B, A): row BA = 01 (A = 1, B = 0) is 1, row 10 (A = 0, B = 1) is X. Over A B C: AB = 01 gives X, AB = 10 gives 1.
  const r = analyzeText("F(B, A) = 01X0\nG = C\n");
  assertEquals(tablesOf(r), [["F", ["A", "B", "C"], "00--1100"], ["G", ["A", "B", "C"], "01010101"]]);
});

Deno.test("a table line with the wrong count or inputs gets a message, never a throw", () => {
  assert(analyzeText("F(A, B) = 01X").error.startsWith("Line 1:"));
  assert(analyzeText("F(A, A) = 01X0").error.startsWith("Line 1:"));
  assert(analyzeText("F(A, foo) = 01X0").error.startsWith("Line 1:"));
  assert(analyzeText("F() = 0").error.startsWith("Line 1:"));
});

Deno.test("output names with _ (the other logic tools write them) analyze and can be checked", () => {
  const lines = linesOfFunctionFiles([fileOf({ output: "Y_1", variables: ["A", "B"], table: "0001", expression: "AB" }), fileOf({ output: "Y_2", variables: ["A", "B"], table: "0-01" })]);
  const r = analyzeText(lines.join("\n"));
  assertEquals(r.error, undefined);
  assertEquals(tablesOf(r), [["Y_1", ["A", "B"], "0001"], ["Y_2", ["A", "B"], "0-01"]]);
  for (const text of ["Y_1 = AB", "Y_1(A, B) = 0001"]) {
    const c = checkAnswer(r, text);
    assert(!c.error && c.results[0].equal, `${text}: ${JSON.stringify(c)}`);
  }
});
