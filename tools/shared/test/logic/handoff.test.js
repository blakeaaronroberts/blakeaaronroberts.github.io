// L1.4: hand-off between the logic tools and into the Figure Editor. Run: quarto run tools/shared/test/run.js
import { circuitFor, expressionOfFunction, solverHref } from "../../src/logic/handoff.js";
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

Deno.test("solver link: the expression is encoded and the goal is carried", () => {
  const href = solverHref("A'B + C", { goal: "pos" });
  const u = new URL(href, "https://x.test/tools/logic/truth-table/");
  assertEquals([u.pathname, u.searchParams.get("expr"), u.searchParams.get("goal")], ["/tools/logic/solver/", "A'B + C", "pos"]);
});


import { kmapHref } from "../../src/logic/handoff.js";
Deno.test("K-map link: carries the named expression and the kind; none for more than 4 inputs", () => {
  const u = new URL(kmapHref("A'B + C", { name: "Y", kind: "pos", variables: ["A", "B", "C"] }), "https://x.test/tools/logic/solver/");
  assertEquals([u.pathname, u.searchParams.get("expr"), u.searchParams.get("kind")], ["/tools/logic/kmap/", "Y = A'B + C", "pos"]);
  assertEquals(kmapHref("A + B + C + D + E", { variables: ["A", "B", "C", "D", "E"] }), null);
});
