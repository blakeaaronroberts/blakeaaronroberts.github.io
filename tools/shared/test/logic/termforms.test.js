// HF4.2: the truth table's minterms, maxterms, sum of products and product of sums, and every export that carries them.
// Run: quarto run tools/shared/test/run.js
// The forms themselves come from tools/shared/src/logic/forms.js (no second implementation); these tests check the wiring around it
// against forms worked out by hand from the full adder: Sum = A xor B xor C, Cout = AB + AC + BC.
import { fromExpressions, toFunctions, markdownTable, latexTable, csvTable } from "../../src/logic/table.js";
import { formsOf } from "../../src/logic/forms.js";
import { functionFile, latexEquations } from "../../src/logic/export.js";
import { formsForState, formPieces, listPieces, termsMarkdown, termsCsv, termsLatex, termsVerilog, EXPORTS, MISSING_EXPORTS, buildExport } from "../../src/logic/termforms.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const schema = JSON.parse(Deno.readTextFileSync(new URL("../../src/logic/model/schema/function.schema.json", import.meta.url)));

const adder = fromExpressions("S = A ^ B ^ C\nCout = AB + AC + BC").state;
const cout = { variables: adder.variables, outputs: [adder.outputs[1]] };
const dc = { variables: ["A", "B"], outputs: [{ name: "F", table: "01-1" }] };   // rows 00 01 10 11 -> 0 1 X 1

Deno.test("the forms are the analyzer's own, one set per output, in the table's order", () => {
  const r = formsForState(adder, schema);
  eq(r.outputs.map((o) => o.name), ["S", "Cout"]);
  const fns = toFunctions(adder, schema);
  r.outputs.forEach((o, i) => eq(JSON.stringify(o.forms), JSON.stringify(formsOf(fns[i], o.name)), `output ${o.name}`));
});

Deno.test("full adder, Cout: minterms 3 5 6 7, maxterms 0 1 2 4, minimal SOP AB + AC + BC, minimal POS (A + B)(A + C)(B + C)", () => {
  const f = formsForState(cout, schema).outputs[0].forms;
  eq([f.ones, f.zeros], [[3, 5, 6, 7], [0, 1, 2, 4]]);
  eq([f.sigma, f.pi], ["Σm(3, 5, 6, 7)", "ΠM(0, 1, 2, 4)"]);
  eq(f.canonical.sop.text, "A'BC + AB'C + ABC' + ABC");
  eq(f.canonical.pos.text, "(A + B + C)(A + B + C')(A + B' + C)(A' + B + C)");
  eq(f.minimal.sop.map((x) => [x.text, x.terms, x.literals]), [["AB + AC + BC", 3, 6]]);
  eq(f.minimal.pos.map((x) => [x.text, x.terms, x.literals]), [["(A + B)(A + C)(B + C)", 3, 6]]);
});

Deno.test("full adder, Sum: Σm(1, 2, 4, 7) and ΠM(0, 3, 5, 6); parity cannot be reduced, so minimal has four terms of three literals", () => {
  const f = formsForState(adder, schema).outputs[0].forms;
  eq([f.sigma, f.pi], ["Σm(1, 2, 4, 7)", "ΠM(0, 3, 5, 6)"]);
  eq(f.minimal.sop.map((x) => [x.terms, x.literals]), [[4, 12]]);
  eq(f.minimal.pos.map((x) => [x.terms, x.literals]), [[4, 12]]);
});

Deno.test("don't cares: F = Σm(1, 3) + d(2) has maxterm list ΠM(0) + d(2), and both minimal forms are the single literal B", () => {
  const f = formsForState(dc, schema).outputs[0].forms;
  eq([f.ones, f.zeros, f.dontCares], [[1, 3], [0], [2]]);
  eq([f.sigma, f.pi], ["Σm(1, 3) + d(2)", "ΠM(0) + d(2)"]);
  eq(f.minimal.sop.map((x) => x.text), ["B"]);
  eq(f.minimal.pos.map((x) => x.text), ["B"]);
});

Deno.test("Markdown for Cout, written out in full", () => {
  const want = [
    "## Cout", "",
    "- Minterms: $\\sum m(3, 5, 6, 7)$",
    "- Maxterms: $\\prod M(0, 1, 2, 4)$",
    ...[["Canonical SOP (4 terms, 12 literals)", "canonical", "sop"], ["Canonical POS (4 terms, 12 literals)", "canonical", "pos"], ["Minimal SOP (3 terms, 6 literals)", "minimal", "sop"], ["Minimal POS (3 terms, 6 literals)", "minimal", "pos"]]
      .map(([head, kind, form]) => `- ${head}: $${[formsForState(cout, schema).outputs[0].forms[kind][form]].flat()[0].latex}$`),
    "- Cheapest: minimal SOP and minimal POS cost the same, 9 gate inputs", "",
  ].join("\n");
  eq(termsMarkdown(formsForState(cout, schema).outputs), want);
});

Deno.test("Markdown with a don't care shows the d(...) list, and one output follows another", () => {
  const md = termsMarkdown(formsForState({ variables: ["A", "B"], outputs: [{ name: "F", table: "01-1" }, { name: "G", table: "0110" }] }, schema).outputs);
  assert(md.includes("- Minterms: $\\sum m(1, 3) + d(2)$"), "d list");
  assert(md.indexOf("## F") < md.indexOf("## G"), "order");
  assert(md.includes("- Minimal SOP (1 term, 1 literal): $B$"), "singular words: 1 term, 1 literal");
});

Deno.test("CSV for Cout: one row per list or form", () => {
  const want = [
    "output,kind,form,terms,literals",
    "Cout,minterms,3 5 6 7,4,",
    "Cout,maxterms,0 1 2 4,4,",
    "Cout,canonical SOP,A'BC + AB'C + ABC' + ABC,4,12",
    "Cout,canonical POS,(A + B + C)(A + B + C')(A + B' + C)(A' + B + C),4,12",
    "Cout,minimal SOP,AB + AC + BC,3,6",
    "Cout,minimal POS,(A + B)(A + C)(B + C),3,6",
  ].join("\n") + "\n";
  eq(termsCsv(formsForState(cout, schema).outputs), want);
});

Deno.test("CSV adds a don't-care row only when there are don't cares", () => {
  const csv = termsCsv(formsForState(dc, schema).outputs);
  assert(csv.includes("\nF,don't cares,2,1,\n"), `don't cares row in:\n${csv}`);
  assert(!termsCsv(formsForState(cout, schema).outputs).includes("don't cares"), "none for Cout");
});

Deno.test("LaTeX: the analyzer's own aligned block, and its first rows written out", () => {
  const o = formsForState(cout, schema).outputs;
  eq(termsLatex(o), latexEquations(o.map((x) => x.forms)));
  eq(termsLatex(o, { all: true }), latexEquations(o.map((x) => x.forms), { all: true }));
  const lines = termsLatex(o).split("\n");
  eq(lines[2], "\\mathrm{Cout} &= \\sum m(3, 5, 6, 7) & \\text{minterms} \\\\");
  eq(lines[3], "\\mathrm{Cout} &= \\prod M(0, 1, 2, 4) & \\text{maxterms} \\\\");
});

Deno.test("Verilog: the cheapest minimal form as an assign", () => {
  eq(termsVerilog(formsForState(cout, schema).outputs), "assign Cout = (A & B) | (A & C) | (B & C);\n");
  eq(termsVerilog(formsForState(dc, schema).outputs), "assign F = B;\n");
});

Deno.test("the list of exports keeps every export the truth table already had, in the same order, then adds the new ones", () => {
  eq(EXPORTS.map((e) => e.id), ["table-markdown", "table-latex", "table-csv", "function-files", "forms-markdown", "forms-latex", "forms-latex-all", "forms-csv", "forms-verilog"]);
  eq(EXPORTS.map((e) => e.kind), ["existing", "existing", "existing", "existing", "new", "new", "new", "new", "new"]);
  assert(EXPORTS.every((e) => e.label && e.file), "each has a label and a file name");
});

Deno.test("the existing exports give exactly what the truth table page gives today", () => {
  const out = (id) => buildExport(id, adder, { schema });
  eq(out("table-markdown"), [{ file: "truth-table.md", text: markdownTable(adder) }]);
  eq(out("table-latex"), [{ file: "truth-table.tex", text: latexTable(adder) }]);
  eq(out("table-csv"), [{ file: "truth-table.csv", text: csvTable(adder) }]);
  const fns = toFunctions(adder, schema);
  eq(out("function-files"), fns.map((fn) => ({ file: `${fn.output}.function.json`, text: functionFile(fn) })));
});

Deno.test("the new exports are named files with the text above", () => {
  const o = formsForState(adder, schema).outputs;
  const get = (id) => buildExport(id, adder, { schema });
  eq(get("forms-markdown"), [{ file: "forms.md", text: termsMarkdown(o) }]);
  eq(get("forms-latex"), [{ file: "forms.tex", text: termsLatex(o) + "\n" }]);
  eq(get("forms-latex-all"), [{ file: "forms-all.tex", text: termsLatex(o, { all: true }) + "\n" }]);
  eq(get("forms-csv"), [{ file: "forms.csv", text: termsCsv(o) }]);
  eq(get("forms-verilog"), [{ file: "forms.v", text: termsVerilog(o) }]);
});

Deno.test("an unknown export and a bad table are reported, not thrown", () => {
  assert(buildExport("nope", adder, { schema }).error, "unknown id");
  const bad = { variables: ["A"], outputs: [{ name: "F", table: "0" }] };   // 1 input needs 2 rows
  assert(formsForState(bad, schema).error, "a table of the wrong length");
});

Deno.test("SVG or PDF of the table is listed as not available, with the reason", () => {
  assert(MISSING_EXPORTS.length >= 1 && MISSING_EXPORTS.every((m) => m.label && m.reason), "listed with a reason");
  assert(MISSING_EXPORTS.some((m) => /SVG|PDF/.test(m.label)), "names SVG or PDF");
});

Deno.test("a constant output does not break the forms or the exports", () => {
  const k = { variables: ["A"], outputs: [{ name: "K", table: "11" }, { name: "Z", table: "00" }] };
  const o = formsForState(k, schema).outputs;
  assert(termsMarkdown(o).includes("## K") && termsMarkdown(o).includes("## Z"), "both sections");
  assert(termsCsv(o).includes("K,minimal SOP,1,") && termsCsv(o).includes("Z,minimal SOP,0,"), "constants as 1 and 0");
  eq(termsVerilog(o), "assign K = 1'b1;\nassign Z = 1'b0;\n");
});

Deno.test("a constant output is 0 or 1 in all four forms; its minterm and maxterm lists keep the row numbers", () => {
  const k = { variables: ["A", "B"], outputs: [{ name: "K", table: "1111" }, { name: "Z", table: "0000" }] };
  const o = formsForState(k, schema).outputs;
  const [one, zero] = o.map((x) => x.forms);
  const texts = (f) => [f.canonical.sop, f.canonical.pos, ...f.minimal.sop, ...f.minimal.pos].map((x) => [x.text, x.latex, x.literals]);
  eq(texts(one), Array(4).fill(["1", "1", 0]));
  eq(texts(zero), Array(4).fill(["0", "0", 0]));
  eq([one.sigma, one.pi, zero.sigma, zero.pi], ["Σm(0, 1, 2, 3)", "ΠM()", "Σm()", "ΠM(0, 1, 2, 3)"]);
  const latex = termsLatex(o);
  assert(latex.includes("K &= 1 & \\text{canonical SOP") && latex.includes("Z &= 0 & \\text{canonical POS"), latex);
});

Deno.test("a table with don't cares is not constant: its canonical forms still list their rows", () => {
  const f = formsForState({ variables: ["A", "B"], outputs: [{ name: "F", table: "11-1" }] }, schema).outputs[0].forms;
  eq(f.canonical.sop.text, "A'B' + A'B + AB");
});

Deno.test("an equation cut into pieces for the page: one per term or factor, nothing lost", () => {
  const f = formsForState(cout, schema).outputs[0].forms;
  eq(formPieces(f.minimal.sop[0]), ["A\\,B", "{}+ A\\,C", "{}+ B\\,C"]);
  eq(formPieces(f.minimal.pos[0]), ["\\left(A + B\\right)", "\\left(A + C\\right)", "\\left(B + C\\right)"]);
  eq(formPieces(formsForState(dc, schema).outputs[0].forms.minimal.sop[0]), ["B"]);
});

Deno.test("minterm lists cut into pieces of 8 rows; don't cares and empty lists are kept", () => {
  eq(listPieces("\\sum m", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), ["\\sum m(0, 1, 2, 3, 4, 5, 6, 7,", "8, 9)"]);
  eq(listPieces("\\sum m", [1, 3], [2]), ["\\sum m(1, 3)", "{}+ d(2)"]);
  eq(listPieces("\\prod M", []), ["\\prod M()"]);
});
