// "The label should always supercede the node name" (Blake, 2026-11-29): the Function section and its exports. The
// earlier tests (names.test.js) covered the canvas, timing and slide names; nothing checked what the Function section was
// given, which was the analyzer's port ids and stand-in variables, nor a label that sits on a port's net.

import { exportFiles, matchOf, namesFor, writtenFits } from "../src/function.js";
import { analyzeText } from "../../logic/analyze/src/analyze.js";
import { verilogAssign } from "../../shared/src/logic/export.js";
import { latexTable } from "../src/latex-table.js";
import { parse, serialize } from "../../schematic-editor/src/doc.js";
import { displayNames, headingOf, shownTex, signalNames } from "../../schematic-editor/src/names.js";
import { labelSvPorts } from "../../shared/src/svlabels.js";
import { buildCircuit } from "../../shared/src/logic/build.js";
import { assert, assertEquals, pack } from "../../schematic-editor/test/helpers.js";

/** An AND gate and an XOR gate: ports `ids` (a, b, sum, carry), with what each test puts on them. */
function adder(ids, { ports = {}, wireLabels = null } = {}) {
  const [a, b, s, c] = ids;
  const port = (id, dir, at) => ({ id, dir, at, ...ports[id] });
  const raw = {
    schema: "circuit/0.2", id: "ha", grid_cm: 0.25, nets: {},
    elements: [{ id: "x1", type: "xor_gate", at: [0, 8] }, { id: "g1", type: "and_gate", at: [0, -8] }],
    ports: [port(a, "in", [-12, 9]), port(b, "in", [-12, 7]), port(s, "out", [12, 8]), port(c, "out", [12, -8])],
    wires: [{ id: "w1", from: a, to: "x1.A" }, { id: "w2", from: b, to: "x1.B" }, { id: "w3", from: a, to: "g1.A" },
      { id: "w4", from: b, to: "g1.B" }, { id: "w5", from: "x1.Y", to: s }, { id: "w6", from: "g1.Y", to: c }],
    ...(wireLabels ? { groups: { wire_labels: wireLabels } } : {}),
  };
  return parse(JSON.stringify(raw)).doc;
}

/** What the section shows and copies for a design. */
function views(doc) {
  const text = serialize(doc, pack), names = displayNames(doc, pack);
  const file = (id) => { const r = exportFiles(id, text, null, names); assert(!r.error, `${id}: ${r.error}`); return r.files[0].text; };
  return { text, names, file, shown: namesFor(text, names) };
}
const firstLine = (s) => s.split("\n")[0];

Deno.test("a label on a port is what the table, the equations and every export use", () => {
  const v = views(adder(["in1", "in2", "n_s", "n_c"], { ports: { in1: { label: "$x$" }, in2: { label: "$y$" }, n_s: { label: "$s$" }, n_c: { label: "$c_{out}$" } } }));
  assertEquals(["A", "B", "n_s", "n_c"].map((id) => v.shown[id]?.text), ["x", "y", "s", "c_out"]);
  assertEquals(firstLine(v.file("table-csv")), "x,y,s,c_out");
  assertEquals(firstLine(v.file("table-markdown")), "| x | y | s | c_out |");
  assert(v.file("table-latex").includes("$x$ & $y$ & $s$ & $c_{out}$"), v.file("table-latex"));
  const eq = v.file("forms-latex");
  assert(eq.includes("c_{out}") && !/n_c|n\\_c/.test(eq), eq);
  const verilog = v.file("forms-verilog");
  assert(/assign n_c = \(?in1 & in2\)?;/.test(verilog) && !/c_out|\bx\b|\bA\b/.test(verilog), `Verilog is code, with the module's port names: ${verilog}`);
});

Deno.test("a net label names a port that has none, and a port's own label wins over it", () => {
  const d = adder(["a", "b", "n3", "n4"], { ports: { n4: { label: "$k$" } }, wireLabels: { w5: "sum", w6: "other" } });
  const v = views(d);
  assertEquals([v.shown.n3.text, v.shown.n4.text], ["sum", "k"]);
  assertEquals(firstLine(v.file("table-csv")), "a,b,sum,k");
  assertEquals(shownTex(d, "n3", pack), "\\text{sum}");
  assertEquals(signalNames(d, pack), ["a", "b", "n3", "n4"], "a net label on a port's net is not a second signal");
  assertEquals(headingOf(d, pack, "n3"), "sum");
});

Deno.test("an imported module's ports show their labels, not A, B, C", () => {
  const doc = parse(JSON.stringify(labelSvPorts(JSON.parse(serialize(adder(["a_in", "b_in", "s", "c_out"]), pack))))).doc;
  const v = views(doc);
  assertEquals(firstLine(v.file("table-csv")), "A_in,B_in,S,C_out", "as the canvas draws an imported name");
});

Deno.test("the match line names outputs by label", () => {
  const d = adder(["a", "b", "n3", "n4"], { ports: { n3: { label: "$s$" } } });
  const m = matchOf(serialize(d, pack), [{ schema: "function/0.1", id: "n3x", output: "n3x", variables: ["A"], table: "01" }, { schema: "function/0.1", id: "q", output: "q", variables: ["A"], table: "01" }], displayNames(d, pack));
  assertEquals(m.state, "differs");
});

Deno.test("a circuit built from a function keeps the labels", () => {
  const first = adder(["in1", "in2", "n_s", "n_c"], { ports: { in1: { label: "$x$" }, n_c: { label: "$c_{out}$" } } });
  const text = serialize(first, pack), names = namesFor(text, displayNames(first, pack));
  const fns = [{ schema: "function/0.1", id: "n_c", output: "n_c", variables: ["A", "B"], table: "0001" }];
  const built = buildCircuit(fns);
  built.ports = built.ports.map((p) => (names[p.id]?.label ? { ...p, label: names[p.id].label } : p));
  const v = views(parse(JSON.stringify(built)).doc);
  assertEquals(firstLine(v.file("table-csv")), "x,B,c_out".replace("B", v.shown.B?.text ?? "B"));
});

Deno.test("the truth-table pane's LaTeX draws the headings it is given", () => {
  assert(latexTable("a,c_out\n0,1", ["a", "c_{out}"]).includes("$a$ & $c_{out}$"));
  assert(latexTable("a,c_out\n0,1").includes("\\textbf{c\\_out}"));
});

Deno.test("a written function stays with a circuit only when it is about it", () => {
  const d = adder(["a_in", "b_in", "s", "c_out"]), text = serialize(d, pack), names = displayNames(d, pack);
  const fn = (output, variables) => [{ schema: "function/0.1", id: output, output, variables, table: "0001" }];
  assert(writtenFits(text, fn("s", ["A", "B"]), names), "stand-in variables of this circuit");
  assert(!writtenFits(text, fn("n3", ["A", "B"]), names), "an output the circuit lacks");
  assert(!writtenFits(text, fn("s", ["A", "p"]), names), "an input the circuit lacks");
});

Deno.test("the Circuit Analyzer shows a circuit file's labels, and its Verilog keeps the file's names", () => {
  const d = adder(["in1", "in2", "n_s", "n_c"], { ports: { in1: { label: "$x$" }, n_c: { label: "$c_{out}$" } }, wireLabels: { w5: "total" } });
  const r = analyzeText(serialize(d, pack)), g = r.groups[0];
  assertEquals(g.outputs.map((o) => o.shown).sort(), ["c_out", "total"]);
  assertEquals(g.inputs.map((c) => c.shown), ["x", "in2"]);
  const i = g.outputs.findIndex((o) => o.shown === "c_out"), f = g.forms[i];
  assertEquals(f.tex, "c_{out}");
  assertEquals(verilogAssign(f, f.minimal.sop[0], g.functions[i], r), "assign n_c = (in1 & in2);");
});
