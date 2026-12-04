// INT5: expressions typed in Algebra become function/0.1 objects (the change the Workbench writes to the one circuit). No DOM.
// Run: quarto run tools/logic/solver/test/run.js
import { functionsFromExpressions, fromFunctions } from "../../../shared/src/logic/table.js";
import { functionsOf, functionText } from "../../../shared/src/logic/functions.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const schema = JSON.parse(Deno.readTextFileSync(new URL("../../../shared/src/logic/model/schema/function.schema.json", import.meta.url)));

Deno.test("A&B | ~C is the table 10101011 (hand worked: C = 0 gives 1 on four rows, and 111)", () => {
  const r = functionsFromExpressions("A&B | ~C", schema);
  assertEquals(r.functions.map((f) => [f.output, f.variables, f.table]), [["F", ["A", "B", "C"], "10101011"]]);
  // through function/0.1 text and back to a table
  const back = fromFunctions(functionsOf(functionText(r.functions)), schema);
  assertEquals(back.state.outputs.map((o) => o.table), ["10101011"]);
});

Deno.test("several outputs, separated by ; or lines, share their inputs", () => {
  for (const text of ["F = A^B; G = A&B", "F = A^B\nG = A&B"]) {
    const r = functionsFromExpressions(text, schema);
    assertEquals(r.functions.map((f) => [f.output, f.variables.join(""), f.table]), [["F", "AB", "0110"], ["G", "AB", "0001"]]);
  }
});

Deno.test("an expression has no don't cares: every row is 0 or 1", () => {
  assert(!functionsFromExpressions("A + B'C", schema).functions[0].table.includes("-"));
});

Deno.test("invalid input gives an error and no functions; no text gives empty", () => {
  for (const text of ["A & ", "F = (A + B", "F = A; F = B", "1x = A"]) {
    const r = functionsFromExpressions(text, schema);
    assert(r.error && !r.functions, `${text}: ${JSON.stringify(r)}`);
  }
  assert(functionsFromExpressions("  \n ", schema).empty);
});
