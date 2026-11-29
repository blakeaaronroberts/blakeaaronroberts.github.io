// HF4.2: the truth table's minterms, maxterms, sum of products and product of sums, and every export that carries them.
// Run: quarto run tools/logic/common/test/run.js
// The forms themselves come from analyze/src/forms.js (no second implementation); these tests check the wiring around it
// against forms worked out by hand from the full adder: Sum = A xor B xor C, Cout = AB + AC + BC.
import { fromExpressions, toFunctions, markdownTable, latexTable, csvTable } from "../../truth-table/src/table.js";
import { formsOf } from "../../analyze/src/forms.js";
import { functionFile, latexEquations } from "../../analyze/src/export.js";
import { formsForState, termsMarkdown, termsCsv, termsLatex, termsVerilog, EXPORTS, MISSING_EXPORTS, buildExport } from "../src/termforms.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const schema = JSON.parse(Deno.readTextFileSync(new URL("../../analyze/model/schema/function.schema.json", import.meta.url)));

const adder = fromExpressions("S = A ^ B ^ C\nCout = AB + AC + BC").state;
const cout = { variables: adder.variables, outputs: [adder.outputs[1]] };
const dc = { variables: ["A", "B"], outputs: [{ name: "F", table: "01-1" }] };   // rows 00 01 10 11 -> 0 1 X 1

Deno.test("the forms are the analyser's own, one set per output, in the table's order", () => {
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
    "- Minterms: Σm(3, 5, 6, 7)",
    "- Maxterms: ΠM(0, 1, 2, 4)",
    "- Canonical SOP (4 terms, 12 literals): `A'BC + AB'C + ABC' + ABC`",
    "- Canonical POS (4 terms, 12 literals): `(A + B + C)(A + B + C')(A + B' + C)(A' + B + C)`",
    "- Minimal SOP (3 terms, 6 literals): `AB + AC + BC`",
    "- Minimal POS (3 terms, 6 literals): `(A + B)(A + C)(B + C)`",
    "- Cheapest: minimal SOP and minimal POS cost the same, 9 gate inputs", "",
  ].join("\n");
  eq(termsMarkdown(formsForState(cout, schema).outputs), want);
});

Deno.test("Markdown with a don't care shows the d(...) list, and one output follows another", () => {
  const md = termsMarkdown(formsForState({ variables: ["A", "B"], outputs: [{ name: "F", table: "01-1" }, { name: "G", table: "0110" }] }, schema).outputs);
  assert(md.includes("- Minterms: Σm(1, 3) + d(2)"), "d list");
  assert(md.indexOf("## F") < md.indexOf("## G"), "order");
  assert(md.includes("- Minimal SOP (1 term, 1 literal): `B`"), "singular words: 1 term, 1 literal");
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

Deno.test("LaTeX: the analyser's own aligned block, and its first rows written out", () => {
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
