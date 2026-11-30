// L1.4: a function as an expression and as a circuit. Run: quarto run tools/shared/test/run.js
import { circuitFor, expressionOfFunction } from "../../src/logic/handoff.js";
import { fromExpression } from "../../src/logic/model/logic/index.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("a function file stands for its own expression, else its smallest sum of products, else its canonical SOP", () => {
  const fn = fromExpression("AB + A'C + BC", { id: "F" });
  assertEquals(expressionOfFunction(fn), "AB + A'C + BC");
  const { expression, ...noExpr } = fn;
  assertEquals(expressionOfFunction(noExpr), fn.minimal.sop[0]);
  const { minimal, ...onlySop } = noExpr;
  assertEquals(expressionOfFunction(onlySop), fn.sop);
  assertEquals(expressionOfFunction({ schema: "function/0.1" }), null);
});

Deno.test("an output named like an input is refused with a message, not a throw", () => {
  assert(circuitFor("AB", { output: "A", variables: ["A", "B"] }).error);
});
