// HF4.2: the truth table's minterms, maxterms, canonical and minimal SOP and POS, and the exports that carry them. No DOM.
// The forms are made by ./forms.js (formsOf) and formatted by the analyzer's own LaTeX and Verilog writers; this file
// is the glue the truth table needs, kept in a shared module so the analyzer can use it too when the two tools meet.
//
// EXPORTS lists every export the truth table page has, in its order, then the new ones. `buildExport(id, state)` returns the
// files it makes ([{ file, text }]) or { error }. The page decides whether a file is copied or downloaded.

import { toFunctions, markdownTable, latexTable, csvTable } from "./table.js";
import { formsOf, relabelForms, shownName } from "./forms.js";
import { bestText, functionFile, latexEquations, verilogAssign } from "./export.js";
import { toLatex } from "./model/logic/index.mjs";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const cost = (x) => `${plural(x.terms, "term")}, ${plural(x.literals, "literal")}`;

/**
 * A constant output (every row 1, or every row 0) is written 1 or 0 in all four forms. formsOf already does that for the
 * smallest forms, but its canonical product of sums of 0 and canonical sum of products of 1 list every row (AA', A' + A), so
 * the canonical forms are replaced by the smallest ones here. The minterm and maxterm lists stay as row numbers. A table with
 * don't cares is not constant and is left as it is.
 */
export function constantForms(table, forms) {
  if (forms.error || !/^(0+|1+)$/.test(table)) return forms;
  return { ...forms, canonical: { sop: forms.minimal.sop[0], pos: forms.minimal.pos[0] } };
}

/**
 * A form's equation cut between its terms (SOP) or factors (POS), as TeX pieces: a page typesets each piece on its own, so a
 * long equation wraps onto more lines instead of widening the page. Joined with spaces, the pieces are the same equation.
 */
export function formPieces(form) {
  const e = form.expr;
  if (e?.t === "or") return e.args.map((a, i) => `${i ? "{}+ " : ""}${toLatex(a)}`);
  if (e?.t === "and" && e.args.some((a) => a.t === "or")) return e.args.map((a) => (a.t === "or" ? `\\left(${toLatex(a)}\\right)` : toLatex(a)));
  return [form.latex];
}

/** A minterm (`\\sum m`) or maxterm (`\\prod M`) list as TeX pieces of at most `size` row numbers; don't cares follow. */
export function listPieces(head, rows, dontCares = [], size = 8) {
  const cut = (open, list) => {
    const out = [];
    for (let i = 0; i < Math.max(list.length, 1); i += size) out.push(`${i ? "" : open}${list.slice(i, i + size).join(", ")}${i + size < list.length ? "," : ")"}`);
    return out;
  };
  return [...cut(`${head}(`, rows), ...(dontCares.length ? cut("{}+ d(", dontCares) : [])];
}

/** The forms of every output of a truth-table state: { outputs: [{ name, fn, forms }] } or { error }. */
export function formsForState(state, schema) {
  try {
    const fns = toFunctions(state, schema);
    const names = state.names;
    return { outputs: fns.map((fn) => {
      const name = shownName(names, fn.output ?? fn.id);
      return { name, fn, names, forms: { ...relabelForms(constantForms(fn.table, formsOf(fn, name)), names), tex: names?.[fn.output ?? fn.id]?.tex } };
    }) };
  } catch (e) { return { error: `Could not work out the forms: ${e.message}` }; }
}

/** One section per output: the minterm and maxterm lists, the canonical forms, every smallest form, and the cheapest. */
export function termsMarkdown(outputs) {
  const out = [];
  for (const { name, forms: f } of outputs) {
    out.push(`## ${name}`, "");
    if (f.error) { out.push(f.error, ""); continue; }
    out.push(`- Minterms: $${f.sigmaLatex}$`, `- Maxterms: $${f.piLatex}$`);
    out.push(`- Canonical SOP (${cost(f.canonical.sop)}): $${f.canonical.sop.latex}$`, `- Canonical POS (${cost(f.canonical.pos)}): $${f.canonical.pos.latex}$`);
    for (const x of f.minimal.sop) out.push(`- Minimal SOP (${cost(x)}): $${x.latex}$`);
    for (const x of f.minimal.pos) out.push(`- Minimal POS (${cost(x)}): $${x.latex}$`);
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

/** The analyzer's LaTeX equations: one aligned block per output, or (all) one block for every output. */
export const termsLatex = (outputs, { all = false } = {}) => latexEquations(outputs.map((o) => o.forms), { all });

/** `assign` lines from the cheapest minimal form of each output. */
export function termsVerilog(outputs) {
  return outputs.map(({ forms: f, fn, names }) => {
    if (f.error) return `// ${names?.[fn.output ?? fn.id]?.code ?? fn.output ?? fn.id}: ${f.error}`;
    const pos = f.best === "pos";
    return verilogAssign(f, (pos ? f.minimal.pos : f.minimal.sop)[0], fn, { names: Object.fromEntries([...fn.variables, fn.output ?? fn.id].map((v) => [v, names?.[v]?.code ?? v])) }, pos ? "pos" : "sop");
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
