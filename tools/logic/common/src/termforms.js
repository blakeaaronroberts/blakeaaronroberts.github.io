// HF4.2: the truth table's minterms, maxterms, canonical and minimal SOP and POS, and the exports that carry them. No DOM.
// The forms are made by analyze/src/forms.js (formsOf) and formatted by the analyser's own LaTeX and Verilog writers; this file
// is the glue the truth table needs, kept in a shared module so the analyser can use it too when the two tools meet.
//
// EXPORTS lists every export the truth table page has, in its order, then the new ones. `buildExport(id, state)` returns the
// files it makes ([{ file, text }]) or { error }. The page decides whether a file is copied or downloaded.

import { toFunctions, markdownTable, latexTable, csvTable } from "../../truth-table/src/table.js";
import { formsOf } from "../../analyze/src/forms.js";
import { bestText, functionFile, latexEquations, verilogAssign } from "../../analyze/src/export.js";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const cost = (x) => `${plural(x.terms, "term")}, ${plural(x.literals, "literal")}`;

/** The forms of every output of a truth-table state: { outputs: [{ name, fn, forms }] } or { error }. */
export function formsForState(state, schema) {
  try {
    const fns = toFunctions(state, schema);
    return { outputs: fns.map((fn) => { const name = fn.output ?? fn.id; return { name, fn, forms: formsOf(fn, name) }; }) };
  } catch (e) { return { error: `Could not work out the forms: ${e.message}` }; }
}

/** One section per output: the minterm and maxterm lists, the canonical forms, every smallest form, and the cheapest. */
export function termsMarkdown(outputs) {
  const out = [];
  for (const { name, forms: f } of outputs) {
    out.push(`## ${name}`, "");
    if (f.error) { out.push(f.error, ""); continue; }
    out.push(`- Minterms: ${f.sigma}`, `- Maxterms: ${f.pi}`);
    out.push(`- Canonical SOP (${cost(f.canonical.sop)}): \`${f.canonical.sop.text}\``, `- Canonical POS (${cost(f.canonical.pos)}): \`${f.canonical.pos.text}\``);
    for (const x of f.minimal.sop) out.push(`- Minimal SOP (${cost(x)}): \`${x.text}\``);
    for (const x of f.minimal.pos) out.push(`- Minimal POS (${cost(x)}): \`${x.text}\``);
    if (f.minimal.sop.length > 1 || f.minimal.pos.length > 1) out.push("- More than one form is equally small; all are listed.");
    out.push(`- Cheapest: ${bestText(f)}`, "");
  }
  return out.join("\n");
}

const q = (s) => (/[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));

/** One row per list or form: output, kind, form, terms, literals. A row for the don't cares appears only when there are some. */
export function termsCsv(outputs) {
  const rows = [["output", "kind", "form", "terms", "literals"]];
  for (const { name, forms: f } of outputs) {
    if (f.error) { rows.push([name, "error", f.error, "", ""]); continue; }
    rows.push([name, "minterms", f.ones.join(" "), f.ones.length, ""], [name, "maxterms", f.zeros.join(" "), f.zeros.length, ""]);
    if (f.dontCares.length) rows.push([name, "don't cares", f.dontCares.join(" "), f.dontCares.length, ""]);
    rows.push([name, "canonical SOP", f.canonical.sop.text, f.canonical.sop.terms, f.canonical.sop.literals], [name, "canonical POS", f.canonical.pos.text, f.canonical.pos.terms, f.canonical.pos.literals]);
    for (const x of f.minimal.sop) rows.push([name, "minimal SOP", x.text, x.terms, x.literals]);
    for (const x of f.minimal.pos) rows.push([name, "minimal POS", x.text, x.terms, x.literals]);
  }
  return rows.map((r) => r.map(q).join(",")).join("\n") + "\n";
}

/** The analyser's LaTeX equations: one aligned block per output, or (all) one block for every output. */
export const termsLatex = (outputs, { all = false } = {}) => latexEquations(outputs.map((o) => o.forms), { all });

/** `assign` lines from the cheapest minimal form of each output. */
export function termsVerilog(outputs) {
  return outputs.map(({ forms: f, fn }) => {
    if (f.error) return `// ${f.name}: ${f.error}`;
    const pos = f.best === "pos";
    return verilogAssign(f, (pos ? f.minimal.pos : f.minimal.sop)[0], fn, {}, pos ? "pos" : "sop");
  }).join("\n") + "\n";
}

const viaForms = (render) => (state, { schema } = {}) => {
  const r = formsForState(state, schema);
  return r.error ? r : render(r.outputs);
};

/** Every export, in page order. `kind` says whether the truth table page already had it. */
export const EXPORTS = [
  { id: "table-markdown", kind: "existing", label: "Markdown table", file: "truth-table.md", build: (s) => [{ file: "truth-table.md", text: markdownTable(s) }] },
  { id: "table-latex", kind: "existing", label: "LaTeX table", file: "truth-table.tex", build: (s) => [{ file: "truth-table.tex", text: latexTable(s) }] },
  { id: "table-csv", kind: "existing", label: "CSV table", file: "truth-table.csv", build: (s) => [{ file: "truth-table.csv", text: csvTable(s) }] },
  { id: "function-files", kind: "existing", label: "Function files (one per output)", file: "<output>.function.json", build: (s, { schema } = {}) => toFunctions(s, schema).map((fn) => ({ file: `${fn.output ?? fn.id}.function.json`, text: functionFile(fn) })) },
  { id: "forms-markdown", kind: "new", label: "Minterms, maxterms and forms (Markdown)", file: "forms.md", build: viaForms((o) => [{ file: "forms.md", text: termsMarkdown(o) }]) },
  { id: "forms-latex", kind: "new", label: "Equations (LaTeX, one block per output)", file: "forms.tex", build: viaForms((o) => [{ file: "forms.tex", text: termsLatex(o) + "\n" }]) },
  { id: "forms-latex-all", kind: "new", label: "Equations (LaTeX, one block for all outputs)", file: "forms-all.tex", build: viaForms((o) => [{ file: "forms-all.tex", text: termsLatex(o, { all: true }) + "\n" }]) },
  { id: "forms-csv", kind: "new", label: "Minterms, maxterms and forms (CSV)", file: "forms.csv", build: viaForms((o) => [{ file: "forms.csv", text: termsCsv(o) }]) },
  { id: "forms-verilog", kind: "new", label: "Verilog assign (cheapest form)", file: "forms.v", build: viaForms((o) => [{ file: "forms.v", text: termsVerilog(o) }]) },
];

/** Exports someone might expect that no tool in the suite has. A page can show these as unavailable. */
export const MISSING_EXPORTS = [
  { label: "SVG or PDF of the table", reason: "No exporter for a table exists in the suite yet; the tables leave as Markdown, LaTeX or CSV." },
];

/** The files for one export id, or { error }. */
export function buildExport(id, state, { schema } = {}) {
  const e = EXPORTS.find((x) => x.id === id);
  if (!e) return { error: `There is no export called ${id}.` };
  try { return e.build(state, { schema }); } catch (err) { return { error: `Could not make ${e.label}: ${err.message}` }; }
}
