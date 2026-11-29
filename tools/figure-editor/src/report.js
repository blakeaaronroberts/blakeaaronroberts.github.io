// The project download (Blake, 2026-11-29): a LaTeX report holding every figure and table of the design, and the
// file list of the project ZIP. No DOM. No authored prose: the report holds the user's title, author, course, date and
// description (each left out when blank), and factual captions only.
//
//   reportTex({ title, author, course, date, description, figures: [{ file, caption }], tables: [{ latex, caption }] })
//   truthTableTex({ inputs: [tex], outputs: [tex], rows: [[value]] })
//
// The document compiles with pdflatex (Overleaf or TeX Live): article, STIX Two (VISION section 7), IEEE captions
// ("Fig. 1." below a figure, "TABLE I" above a table), booktabs tables, PNG figures from figures/.

const TEX_ESCAPE = { "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", $: "\\$", "&": "\\&", "#": "\\#", "^": "\\textasciicircum{}", _: "\\_", "%": "\\%", "~": "\\textasciitilde{}" };

/** User text set as LaTeX text: every special character escaped, line breaks kept as paragraph breaks. */
export function texEscape(text) {
  return String(text ?? "").replace(/\r\n?/g, "\n").replace(/[\\{}$&#^_%~]/g, (c) => TEX_ESCAPE[c]).replace(/\n{2,}/g, "\n\n").trim();
}

const valueOf = (v) => (v === "-" || v === "x" ? "X" : v === "z" ? "Z" : String(v));

/** A truth table as a booktabs tabular: names as maths, a rule between inputs and outputs. */
export function truthTableTex({ inputs, outputs, rows }) {
  const head = [...inputs, ...outputs].map((t) => `$${t}$`).join(" & ");
  const body = rows.map((r) => r.map(valueOf).join(" & ") + " \\\\").join("\n");
  return `\\begin{tabular}{${"c".repeat(inputs.length)}|${"c".repeat(outputs.length)}}\n\\toprule\n${head} \\\\\n\\midrule\n${body}\n\\bottomrule\n\\end{tabular}`;
}

/** The report. `figures` are PNG paths inside the ZIP; `tables` are tabulars. Blank fields are left out. */
export function reportTex({ title = "", author = "", course = "", date = "", description = "", figures = [], tables = [] }) {
  const lines = [
    "\\documentclass[11pt]{article}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage{stix2}",
    "\\usepackage{graphicx}",
    "\\usepackage{booktabs}",
    "\\usepackage[margin=1in]{geometry}",
    "\\usepackage[labelsep=period,font=small]{caption}",
    "\\renewcommand{\\figurename}{Fig.}",
    "\\renewcommand{\\tablename}{TABLE}",
    "\\renewcommand{\\thetable}{\\Roman{table}}",
    "\\captionsetup[table]{labelsep=newline,justification=centering}",
    "",
    `\\title{${texEscape(title)}}`,
    `\\author{${[author, course].map(texEscape).filter(Boolean).join(" \\\\ ")}}`,
    `\\date{${texEscape(date)}}`,
    "",
    "\\begin{document}",
    "\\maketitle",
  ];
  if (texEscape(description)) lines.push("", texEscape(description));
  for (const t of tables) lines.push("", "\\begin{table}[htbp]", "\\centering", `\\caption{${texEscape(t.caption)}}`, t.latex, "\\end{table}");
  for (const f of figures) lines.push("", "\\begin{figure}[htbp]", "\\centering", `\\includegraphics[width=${f.width ?? "\\linewidth"},height=0.4\\textheight,keepaspectratio]{${f.file}}`, `\\caption{${f.captionTex ?? texEscape(f.caption)}}`, "\\end{figure}");   // captionTex: already TeX (a signal's label in maths)
  lines.push("", "\\end{document}", "");
  return lines.join("\n");
}

/** A file name made from a module or output name: letters, digits, _ and - only. */
export const fileSafe = (name) => String(name ?? "").replace(/[^A-Za-z0-9_-]/g, "_") || "design";
