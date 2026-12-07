// EX1: the solver's Copy Markdown writes expressions and laws as $...$ TeX maths.
// Run: quarto run tools/logic/solver/test/run.js
import { stepsMarkdown, reductionsMarkdown, lawTex } from "../src/markdown.js";
import { solve } from "../src/solver.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b) => assert(a === b, `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("a law becomes TeX, keeping its brackets; a sentence stays a sentence", () => {
  assertEquals(lawTex("X + XY = X,  X(X + Y) = X"), "$X + XY = X$, $X(X + Y) = X$");
  assertEquals(lawTex("(XY)' = X' + Y',  X'' = X"), "$\\overline{XY} = \\overline{X} + \\overline{Y}$, $\\overline{\\overline{X}} = X$");
  assertEquals(lawTex("X·1 = X"), "$X\\cdot 1 = X$");
  assertEquals(lawTex("X ⊕ Y = XY' + X'Y"), "$X \\oplus Y = X\\overline{Y} + \\overline{X}Y$");
  assertEquals(lawTex("a term covered by the other terms is removed"), "a term covered by the other terms is removed");
});

Deno.test("a working is a numbered list of TeX lines, each with its law", () => {
  const { lines } = solve("(A + B)(A + C)", "sop");
  const md = stepsMarkdown(lines);
  assert(md.startsWith(`1. $${lines[0].latex}$ (given)\n2. $${lines[1].latex}$ (`), md);
  assert(md.includes("(absorption: $X + XY = X$, $X(X + Y) = X$)"), md);
  assert(!md.includes("'"), md);
  const two = reductionsMarkdown([lines, lines]);
  assert(two.includes("### First expression\n\n1. $") && two.includes("### Second expression\n\n1. $"), two);
});
