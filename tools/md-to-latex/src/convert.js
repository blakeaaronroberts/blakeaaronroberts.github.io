// Markdown to a complete LaTeX document. Pure, no DOM. The converter itself is the Documentation Generator's (mdToLatex, through its
// src/index.js); this module adds the document around it: the class, the preamble from the YAML front matter, the cover (title) page,
// the abstract and, when citations are used, the bibliography lines. Every problem is a warning; nothing is dropped.
//
//   toDocument(md, { cls })  -> { tex, meta, cites, figures, warnings }
//     cls      "IEEEtran" (default), "article" or "corporate" (Word-style business report; pdflatex, standard fonts)
//     figures  the file names the text uses; the files must be supplied with the LaTeX
//     cites    the citation keys; they need an entry in references.bib
import { inline, mdToLatex, parseFrontMatter, unicodeDecls } from "../../doc-generator/src/index.js";
import { S, fill } from "./strings.js";

/** The document classes offered; the first is the default. */
export const CLASSES = ["IEEEtran", "article", "corporate"];
/** The largest file the page opens. */
export const MAX_BYTES = 1_000_000;

const PREAMBLE = {
  IEEEtran: "\\documentclass{IEEEtran}",
  article: "\\documentclass[11pt]{article}",
  corporate: "\\documentclass[11pt]{article}",
};

// Corporate: 1 inch margins, Helvetica-style sans (helvet ships with every TeX install; pdflatex, no XeLaTeX), booktabs tables with a
// header fill and banded rows, numbered sans headings, a business-report title block and the page number in the footer.
const CORPORATE = [
  "\\usepackage[letterpaper,margin=1in]{geometry}",
  "\\usepackage[T1]{fontenc}", "\\usepackage[scaled=.95]{helvet}", "\\renewcommand{\\familydefault}{\\sfdefault}",
  "\\usepackage{booktabs}", "\\usepackage[table]{xcolor}", "\\usepackage{array}", "\\usepackage{caption}", "\\usepackage{titlesec}", "\\usepackage{fancyhdr}",
  "\\definecolor{corpblue}{HTML}{1F3864}", "\\definecolor{corphead}{HTML}{D9E2F3}", "\\definecolor{corprow}{HTML}{F2F5FA}",
  "\\setlength{\\parindent}{0pt}", "\\setlength{\\parskip}{6pt}",
  "\\captionsetup{font=small,labelfont={bf,color=corpblue},labelsep=period,justification=raggedright,singlelinecheck=false,skip=6pt}",
  "\\titleformat{\\section}{\\Large\\bfseries\\color{corpblue}}{\\thesection}{0.8em}{}",
  "\\titleformat{\\subsection}{\\large\\bfseries\\color{corpblue}}{\\thesubsection}{0.8em}{}",
  "\\titleformat{\\subsubsection}{\\normalsize\\bfseries\\color{corpblue}}{\\thesubsubsection}{0.8em}{}",
  "\\titlespacing*{\\section}{0pt}{16pt}{8pt}", "\\titlespacing*{\\subsection}{0pt}{12pt}{4pt}", "\\titlespacing*{\\subsubsection}{0pt}{10pt}{3pt}",
  "\\pagestyle{fancy}", "\\fancyhf{}", "\\renewcommand{\\headrulewidth}{0pt}", "\\fancyfoot[R]{\\small\\thepage}",
];

// The cover page: its own page, built only from the front matter. Blank fields are left out, never filled in. It reuses the
// classes' own fonts and colours (corpblue and gray for corporate; the standard sizes elsewhere).
function coverPage(cls, { title, authors, date }) {
  if (cls === "corporate") return [
    "\\raggedright", "{\\color{corpblue}\\rule{\\linewidth}{2pt}}\\par\\vspace{10pt}",
    title ? `{\\Huge\\bfseries\\color{corpblue}${title}\\par}\\vspace{8pt}` : "",
    ...authors.map((a) => `{\\large ${a}\\par}`),
    date ? `\\vspace{2pt}{\\normalsize\\color{gray}${date}\\par}` : "",
    "\\vspace{6pt}{\\color{corpblue}\\rule{\\linewidth}{0.6pt}}\\par",
  ].filter(Boolean);
  return [
    "\\centering",
    title ? `{\\LARGE\\bfseries ${title}\\par}\\vspace{1.5em}` : "",
    ...authors.map((a) => `{\\large ${a}\\par}`),
    date ? `\\vspace{1em}{\\normalsize ${date}\\par}` : "",
  ].filter(Boolean);
}

/** A whole Markdown document as a complete .tex file. */
export function toDocument(md, { cls = "IEEEtran" } = {}) {
  const fm = parseFrontMatter(md);
  // IEEEtran columns are short, so its headings reserve less room (see markdown.js needspaceFor)
  const ieee = !CLASSES.includes(cls) || cls === "IEEEtran";
  const space = ieee ? { section: 5, subsection: 4, deeper: 3 } : { section: 9, subsection: 8, deeper: 7 };
  const body = mdToLatex(fm.body, { depth: 0, prefix: "s", lineOffset: fm.bodyStart, tableStyle: cls === "corporate" ? "corporate" : "", space });
  const warnings = [...fm.warnings, ...body.warnings];
  const ctx = { cites: new Set(), warnings };
  const m = fm.meta;
  if (!m.title) warnings.push({ code: "no-title", message: S.warn.noTitle });
  const title = m.title ? inline(m.title, ctx) : "";
  const authors = (m.author ?? []).map((a) => inline(a, ctx));
  // Quarto's computed dates keep their intent as \today (the file's own modification date is not known here), and say so.
  const computed = /^\$?\s*(\\today|today|now|last-modified)\s*\$?$/.exec(m.date?.trim() ?? "")?.[1];
  if (computed === "now" || computed === "last-modified") warnings.push({ code: "computed-date", message: fill(S.warn.computedDate, { value: computed }) });
  const date = !m.date ? "" : computed ? "\\today" : inline(m.date, ctx);

  const pre = [
    PREAMBLE[CLASSES.includes(cls) ? cls : "IEEEtran"],
    "\\usepackage{graphicx}", "\\usepackage{float}", "\\usepackage{subcaption}", "\\usepackage{tabularx}", "\\usepackage{amsmath}", "\\usepackage{amssymb}", "\\usepackage{hyperref}",
    "\\usepackage{needspace}", "\\clubpenalty=10000", "\\widowpenalty=10000", "\\displaywidowpenalty=10000",
    ...(ieee ? ["\\providecommand{\\subparagraph}[1]{\\paragraph{#1}}"] : ["\\raggedbottom"]),   // IEEEtran has no \subparagraph
    `\\title{${title}}`,
    `\\author{${authors.join(" \\and ")}}`,
  ];
  if (cls === "corporate") pre.splice(1, 0, ...CORPORATE);
  pre.push(`\\date{${date}}`);

  const doc = ["\\begin{document}", "\\begin{titlepage}", ...coverPage(cls, { title, authors, date }), "\\end{titlepage}", "\\clearpage"];
  if (m.abstract) doc.push("\\begin{abstract}", inline(m.abstract, ctx), "\\end{abstract}");
  doc.push(body.tex);

  const cites = [...new Set([...body.cites, ...ctx.cites])];
  if (cites.length) {
    doc.push("\\bibliographystyle{IEEEtran}", "\\bibliography{references}");
    for (const key of cites) warnings.push({ code: "cite-key", message: fill(S.warn.citeKey, { key }) });
  }
  for (const f of body.figures) warnings.push({ code: "figure-file", message: fill(S.warn.figureFile, { name: f.source }) });

  return {
    tex: [...pre, ...unicodeDecls(doc.join("\n")), "", ...doc, "\\end{document}", ""].join("\n"),
    meta: m,
    cites,
    figures: body.figures.map((f) => f.source),
    warnings,
  };
}

/** A file the page takes: Markdown or Quarto. */
export const isSourceName = (name) => /\.(md|qmd)$/i.test(String(name ?? ""));

/** The download name of the .tex for a source file name: "My Notes.qmd" gives "My-Notes.tex". */
export function texName(name) {
  const stem = String(name ?? "").replace(/\.[^.]*$/, "").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "");
  return `${stem || "document"}.tex`;
}
