// The solver's working as Markdown: a numbered list, each expression and law written as $...$ TeX maths. No DOM.
// Inputs: the solver's lines ({ latex, rule, law }). Output: text.

import { groupLines, lhsLine } from "./solver.js";

/** A law as written in the model ("(XY)' = X' + Y'") as TeX, keeping its brackets. A law written as a sentence is left alone. */
export function lawTex(law) {
  if (/[a-z]{2}/.test(law)) return law;
  const one = (text) => {
    const stack = [[]];   // the atoms of each open bracket, so a following ' can bar the last one
    for (const c of text) {
      const top = stack.at(-1);
      if (c === "(") stack.push([]);
      else if (c === ")") { const inner = stack.pop().join(""); stack.at(-1).push({ inner, toString: () => `(${inner})` }); }
      else if (c === "'") { const a = top.pop(); top.push(`\\overline{${a.inner ?? a}}`); }
      else top.push(c === "·" ? "\\cdot " : c === "⊕" ? "\\oplus" : c);
    }
    return `$${stack[0].join("")}$`;
  };
  return law.split(/,\s+/).map(one).join(", ");
}

/** The rows of a working to write out: [number, line]. With substeps, a repeated law lists each of its lines as 2.1, 2.2 ... */
const rows = (lines, substeps) => groupLines(lines).flatMap((g, i) => (substeps && g.subs.length ? g.subs.map((l, k) => [`${i + 1}.${k + 1}`, l]) : [[`${i + 1}`, g.line]]));
const named = (l, name) => (name ? lhsLine(l, name) : l);

/** The working as text. */
export const plainText = (lines, name, { substeps = false } = {}) => rows(lines, substeps).map(([n, x]) => { const l = named(x, name); return `${n.padStart(2)}. ${l.expression}    [${l.rule}${l.law ? `: ${l.law}` : ""}]`; }).join("\n") + "\n";

/** The working as an aligned LaTeX block. */
export const latexText = (lines, name, { substeps = false } = {}) => ["\\begin{aligned}", rows(lines, substeps).map(([, x]) => { const l = named(x, name); return `${l.latex} &\\quad \\text{${l.rule}}`.replace(/_/g, "\\_"); }).join(" \\\\\n"), "\\end{aligned}"].join("\n");

/** One working, one list item per line. */
export const stepsMarkdown = (lines, name, { substeps = false } = {}) => rows(lines, substeps).map(([n, x]) => { const l = named(x, name); return `${n.includes(".") ? `   ${n}` : `${n}.`} $${l.latex}$ (${l.rule}${l.law ? `: ${lawTex(l.law)}` : ""})`; }).join("\n") + "\n";

/** The two separate reductions shown when no single chain joins the expressions. */
export const reductionsMarkdown = (reductions, name, options) => reductions.map((lines, i) => `### ${i ? "Second" : "First"} expression\n\n${stepsMarkdown(lines, name, options)}`).join("\n");

/** A law as pieces to draw: TeX for a written law ("(XY)' = X' + Y'"), plain text for a sentence. */
export const lawDisplay = (law) => (/[a-z]{2}/.test(law) ? [{ text: law }] : lawTex(law).split(/(?<=\$),\s+/).map((x) => ({ tex: x.replace(/^\$|\$$/g, "") })));
