// L1.4: a function from the truth table, worked by the solver (moved here from the shared hand-off tests in W2, because it runs the solver).
// Run: quarto run tools/logic/solver/test/run.js
import { expressionOfFunction } from "../../../shared/src/logic/handoff.js";
import { fromExpression, parse, truthTable } from "../../../shared/src/logic/model/logic/index.mjs";
import { fromExpressions, toFunctions } from "../../../shared/src/logic/table.js";
import { solve } from "../src/solver.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const schema = JSON.parse(Deno.readTextFileSync(new URL("../../../shared/src/logic/model/schema/function.schema.json", import.meta.url)));

Deno.test("round trip across the tools: truth table -> function file -> solver result has the same table", () => {
  const { state } = fromExpressions("Y = (A + B)(A + C)");
  const fn = toFunctions(state, schema)[0];
  const r = solve(expressionOfFunction(fn), "sop");
  assertEquals(truthTable(parse(r.final), r.variables), fn.table);
  // ...and the solver's result written as a function file is valid and keeps the table.
  const back = fromExpression(r.final, { id: "Y", output: "Y", variables: r.variables });
  assertEquals(back.table, fn.table);
});
