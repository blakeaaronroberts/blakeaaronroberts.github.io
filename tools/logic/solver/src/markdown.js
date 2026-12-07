// The solver's working as Markdown: a numbered list, each expression and law written as $...$ TeX maths. No DOM.
// Inputs: the solver's lines ({ latex, rule, law }). Output: text.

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

/** One working, one list item per line. */
export const stepsMarkdown = (lines) => lines.map((l, i) => `${i + 1}. $${l.latex}$ (${l.rule}${l.law ? `: ${lawTex(l.law)}` : ""})`).join("\n") + "\n";

/** The two separate reductions shown when no single chain joins the expressions. */
export const reductionsMarkdown = (reductions) => reductions.map((lines, i) => `### ${i ? "Second" : "First"} expression\n\n${stepsMarkdown(lines)}`).join("\n");
