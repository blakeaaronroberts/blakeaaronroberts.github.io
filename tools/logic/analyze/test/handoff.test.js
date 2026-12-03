// L1.4: the circuit the logic tools hand on, analyzed again (moved here from the shared hand-off tests in W2, because it runs the analyzer).
// Run: quarto run tools/logic/analyze/test/run.js
import { circuitFor } from "../../../shared/src/logic/handoff.js";
import { analyzeText } from "../src/analyze.js";
import { parse, truthTable, variablesOf } from "../../../shared/src/logic/model/logic/index.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("the circuit sent to the Figure Editor, analyzed again, has the table of the function it came from", () => {
  for (const text of ["AB + A'C + BC", "A ^ B", "(A + B)(A' + C)", "A'"]) {
    const vars = variablesOf(parse(text));
    const c = circuitFor(text, { output: "Y", variables: vars });
    assert(c.text, c.error);
    const r = analyzeText(c.text);
    assert(r.verdict.combinational, `${text} is combinational`);
    assertEquals(r.groups[0].functions[0].table, truthTable(parse(text), vars), text);
  }
});
