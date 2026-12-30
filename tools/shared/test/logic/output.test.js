// The logic tools' LaTeX and Markdown text forms (src/logic/output.js).
import { textFormats, tableFormats } from "../../src/logic/output.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("plain output gets a valid LaTeX text form and Markdown math form", () => {
  const f = textFormats("A_B & C");
  assert(f.latex.includes("\\text{A\\_B \\& C}"), f.latex);
  assert(f.markdown.includes("\\(\\text{"), f.markdown);
});

Deno.test("equation output preserves the supplied semantic LaTeX and Markdown", () => {
  const f = textFormats("F = A + B", { latex: "F = A + B", markdown: "$F = A + B$" });
  assert(f.latex === "\\[F = A + B\\]\n", f.latex);
  assert(f.markdown === "$F = A + B$", f.markdown);
});

Deno.test("table output produces Markdown and LaTeX with every row and escaped separators", () => {
  const f = tableFormats([["Input", "Output"], ["A|B", "1"]]);
  assert(f.markdown.includes("A\\|B"), f.markdown);
  assert(f.markdown.includes("| 1 |"), f.markdown);
  assert(f.latex.includes("\\begin{tabular}{ll}"), f.latex);
  assert(f.latex.includes("Input & Output"), f.latex);
  assert(f.latex.includes("A|B & 1"), f.latex);
});
