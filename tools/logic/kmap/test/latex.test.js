// The K-map's LaTeX: blank, circled and answer versions.
import { mapOf } from "../src/kmap.js";
import { kmapLatex } from "../src/latex.js";
import { fromExpressions } from "../../../shared/src/logic/table.js";

const m = mapOf(fromExpressions("F = A'B' + AB'", { variables: ["A", "B", "C"] }).state, 0, "sop", 0);
Deno.test("blank has no cell values, circled has loops, answer is the expression", () => {
  const b = kmapLatex(m, "blank", "F", "F"), c = kmapLatex(m, "circled", "F", "F");
  if (b.includes("\\node at")) throw new Error("blank has values");
  if (!c.includes("\draw[kmBlue") || !c.includes("\documentclass")) throw new Error("no loops");
  if (!kmapLatex(m, "answer", "F", "F").startsWith("F = ")) throw new Error("answer");
});
