// K-map LaTeX export. No DOM. Standalone TikZ documents: blank map, filled map, map with the solver's groups circled, and the final answer.
// Input is the object returned by mapOf (kmap.js).

import { S } from "./strings.js";

export const LATEX_KINDS = [
  { id: "answer", label: S.kmap.answer },
  { id: "blank", label: S.kmap.blank },
  { id: "filled", label: S.kmap.filled },
  { id: "circled", label: S.kmap.circled },
];

// Okabe-Ito colours.
const COLOURS = [["0072B2", "kmBlue"], ["D55E00", "kmVermilion"], ["009E73", "kmGreen"], ["CC79A7", "kmPurple"], ["E69F00", "kmOrange"], ["56B4E9", "kmSky"]];
const f = (x) => String(Math.round(x * 1000) / 1000);
const SPECIAL = { "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
const tex = (s) => String(s).replace(/[\\{}$&#^_%~]/g, (c) => SPECIAL[c] ?? `\\${c}`);
const cellText = (v) => (v === "-" ? "X" : String(v));

function header(m) {
  const rv = m.shownVariables.row.map(tex).join(""), cv = m.shownVariables.col.map(tex).join("");
  const o = [];
  o.push(`  \\node[anchor=south east,inner sep=1pt] at (-0.5,0.5) {\\scriptsize $\\mathrm{${rv}}\\backslash\\mathrm{${cv}}$};`);
  m.colCodes.forEach((code, c) => o.push(`  \\node[font=\\small\\ttfamily] at (${c},0.75) {${code}};`));
  m.rowCodes.forEach((code, r) => o.push(`  \\node[font=\\small\\ttfamily,anchor=east] at (-0.6,${-r}) {${code}};`));
  o.push(`  \\draw (-0.5,${-(m.rows - 0.5)}) rectangle (${f(m.cols - 0.5)},0.5);`);
  for (let r = 1; r < m.rows; r++) o.push(`  \\draw (-0.5,${-r + 0.5}) -- (${f(m.cols - 0.5)},${-r + 0.5});`);
  for (let c = 1; c < m.cols; c++) o.push(`  \\draw (${c - 0.5},0.5) -- (${c - 0.5},${-(m.rows - 0.5)});`);
  return o;
}

// Each group is drawn piece by piece; a side that runs off the edge of the map is left open and reaches the border,
// so a wrapped group shows on both edges.
function loops(m) {
  const o = [], d = 0.08;
  m.groups.forEach((g, i) => {
    const name = COLOURS[i % COLOURS.length][1];
    o.push(`  % group ${g.number}: ${g.minterms.map((x) => `m${x}`).join(" ")}`);
    for (const r of g.rects) {
      const x0 = r.col - 0.5 + d, x1 = r.col + r.cols - 0.5 - d, y0 = -(r.row - 0.5) - d, y1 = -(r.row + r.rows - 0.5) + d;
      const op = r.open ?? {};
      if (!op.left && !op.right && !op.top && !op.bottom) { o.push(`  \\draw[${name},thick,rounded corners=4pt] (${f(x0)},${f(y0)}) rectangle (${f(x1)},${f(y1)});`); continue; }
      const bx0 = op.left ? -0.5 : x0, bx1 = op.right ? m.cols - 0.5 : x1, by0 = op.top ? 0.5 : y0, by1 = op.bottom ? -(m.rows - 0.5) : y1;
      const l = [];
      if (!op.top) l.push(`(${f(bx0)},${f(y0)}) -- (${f(bx1)},${f(y0)})`);
      if (!op.bottom) l.push(`(${f(bx0)},${f(y1)}) -- (${f(bx1)},${f(y1)})`);
      if (!op.left) l.push(`(${f(x0)},${f(by0)}) -- (${f(x0)},${f(by1)})`);
      if (!op.right) l.push(`(${f(x1)},${f(by0)}) -- (${f(x1)},${f(by1)})`);
      for (const seg of l) o.push(`  \\draw[${name},thick] ${seg};`);
    }
  });
  return o;
}

/** The LaTeX text for one export kind. `name` is the output's shown name; `nameTex` its LaTeX form. */
export function kmapLatex(m, kind, name, nameTex) {
  if (kind === "answer") return `${nameTex} = ${m.expressionLatex}\n`;
  const body = header(m);
  if (kind !== "blank") for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) body.push(`  \\node at (${c},${-r}) {${cellText(m.cells[r][c].value)}};`);
  if (kind === "circled") body.push(...loops(m));
  const set = m.kind === "sop" ? "1s" : "0s";
  const cap = { blank: `K-map of ${tex(name)}, blank`, filled: `K-map of ${tex(name)}`, circled: `K-map of ${tex(name)}, groups of ${set}` }[kind];
  const defs = COLOURS.map(([hex, n]) => `\\definecolor{${n}}{HTML}{${hex}}`).join("\n");
  return `% ${cap}\n\\documentclass[border=6pt]{standalone}\n\\usepackage{tikz}\n\\usepackage{xcolor}\n${defs}\n\\begin{document}\n\\begin{tikzpicture}[x=1cm,y=1cm]\n${body.join("\n")}\n\\end{tikzpicture}\n\\end{document}\n`;
}
