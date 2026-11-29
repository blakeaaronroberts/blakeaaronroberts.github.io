// The project download's LaTeX report: user text escaped, blank fields left out, IEEE captions, real truth tables.
import { fileSafe, reportTex, texEscape, truthTableTex } from "../src/report.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const r = String.raw;

Deno.test("user text is escaped for TeX", () => {
  const out = texEscape(r`50% of a_b & {c} $5 #1 ~ ^ \ `);
  assert(out === r`50\% of a\_b \& \{c\} \$5 \#1 \textasciitilde{} \textasciicircum{} \textbackslash{}`, out);
});

Deno.test("a report with blank author, course and description leaves them out; captions are IEEE style", () => {
  const tex = reportTex({ title: "full_adder", date: "2026-11-29", figures: [{ file: "figures/circuit.png", caption: "Circuit of full_adder." }], tables: [{ latex: "X", caption: "Truth table of full_adder." }] });
  assert(tex.includes(r`\title{full\_adder}`) && tex.includes(r`\author{}`) && tex.includes(r`\date{2026-11-29}`), "title, empty author, date");
  assert(tex.includes(r`\renewcommand{\figurename}{Fig.}`) && tex.includes(r`\renewcommand{\tablename}{TABLE}`) && tex.includes(r`\Roman{table}`), "IEEE labels");
  assert(tex.includes(r`\usepackage{stix2}`), "STIX Two");
  assert(tex.includes(r`\includegraphics`) && tex.includes("figures/circuit.png") && tex.includes(r`\caption{Circuit of full\_adder.}`), "figure");
  assert(tex.indexOf(r`\begin{table}`) < tex.indexOf(r`\begin{figure}`), "tables first");
  assert(tex.trim().endsWith(r`\end{document}`), "complete document");
});

Deno.test("author and course share the author block; a description is a paragraph", () => {
  const tex = reportTex({ title: "t", author: "A. Person", course: "ECE 271", description: "Line one.\n\nLine two." });
  assert(tex.includes(r`\author{A. Person \\ ECE 271}`), tex);
  assert(tex.includes("Line one.\n\nLine two."), "paragraphs kept");
});

Deno.test("a truth table is a booktabs tabular with names as maths and a rule between inputs and outputs", () => {
  const t = truthTableTex({ inputs: ["A", "B"], outputs: ["C_{out}"], rows: [["0", "0", "0"], ["1", "1", "x"]] });
  assert(t.startsWith(r`\begin{tabular}{cc|c}`) && t.includes(r`$A$ & $B$ & $C_{out}$ \\`) && t.includes(r`1 & 1 & X \\`) && t.includes(r`\bottomrule`), t);
});

Deno.test("file names from module names are safe", () => {
  assert(fileSafe("c_out") === "c_out" && fileSafe("a b/c") === "a_b_c" && fileSafe("") === "design");
});
