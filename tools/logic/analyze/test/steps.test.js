// B1: the Analyzer's steps are the same computation as its forms. Run: quarto run tools/logic/analyze/test/run.js
import { analyseText } from "../src/analyze.js";
import { stepsOf } from "../../../shared/src/logic/steps.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("for every output of a half adder and a full adder the steps end in the form the card lists, SOP and POS", () => {
  for (const text of ["S = A ^ B\nC = AB\n", "S = A ^ B ^ C\nCo = AB + AC + BC\n", "Y = AB + AB'\n"]) {
    for (const g of analyseText(text).groups) g.functions.forEach((fn, i) => {
      for (const kind of ["sop", "pos"]) {
        const s = stepsOf(fn.variables, fn.table, kind, 0), f = g.forms[i].minimal[kind][0];
        assertEquals([s.expression, s.terms, s.literals], [f.text, f.terms, f.literals], `${fn.output} ${kind}`);
        assertEquals(s.covers, g.forms[i].minimal[kind].length);
      }
    });
  }
});

Deno.test("the canonical line is the card's canonical form, and Y = AB + AB' reduces to A in one term", () => {
  const g = analyseText("Y = AB + AB'\n").groups[0], f = g.forms[0], s = stepsOf(g.functions[0].variables, g.functions[0].table, "sop");
  assertEquals(s.canonical.text, f.canonical.sop.text);
  assertEquals([s.rows, s.expression, s.primes.map((p) => [p.cube, p.status])], [[2, 3], "A", [["1-", "essential"]]]);
});
