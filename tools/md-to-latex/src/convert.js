// Markdown to a complete LaTeX document. Pure, no DOM. The converter itself is the Documentation Generator's (mdToLatex, through its
// src/index.js); this module adds the document around it: the class, the preamble from the YAML front matter, the abstract and,
// when citations are used, the bibliography lines. Every problem is a warning; nothing is dropped.
//
//   toDocument(md, { cls })  -> { tex, meta, cites, figures, warnings }
//     cls      "IEEEtran" (default) or "article"
//     figures  the file names the text uses; the files must be supplied with the LaTeX
//     cites    the citation keys; they need an entry in references.bib
import { inline, mdToLatex, parseFrontMatter } from "../../doc-generator/src/index.js";
import { S, fill } from "./strings.js";

export const CLASSES = ["IEEEtran", "article"];
export const MAX_BYTES = 1_000_000;

const PREAMBLE = {
  IEEEtran: "\\documentclass{IEEEtran}",
  article: "\\documentclass[11pt]{article}",
};

/** A whole Markdown document as a complete .tex file. */
export function toDocument(md, { cls = "IEEEtran" } = {}) {
  const fm = parseFrontMatter(md);
  const body = mdToLatex(fm.body, { depth: 0, prefix: "s", lineOffset: fm.bodyStart });
  const warnings = [...fm.warnings, ...body.warnings];
  const ctx = { cites: new Set(), warnings };
  const m = fm.meta;
  if (!m.title) warnings.push({ code: "no-title", message: S.warn.noTitle });
  const title = m.title ? inline(m.title, ctx) : S.untitled;
  const authors = (m.author ?? []).map((a) => inline(a, ctx));

  const pre = [
    PREAMBLE[CLASSES.includes(cls) ? cls : "IEEEtran"],
    "\\usepackage{graphicx}", "\\usepackage{tabularx}", "\\usepackage{amsmath}", "\\usepackage{hyperref}",
    `\\title{${title}}`,
    `\\author{${authors.join(" \\and ")}}`,
  ];
  if (m.date) pre.push(`\\date{${m.date === "today" ? "\\today" : inline(m.date, ctx)}}`);

  const doc = ["\\begin{document}", "\\maketitle"];
  if (m.abstract) doc.push("\\begin{abstract}", inline(m.abstract, ctx), "\\end{abstract}");
  doc.push(body.tex);

  const cites = [...new Set([...body.cites, ...ctx.cites])];
  if (cites.length) {
    doc.push("\\bibliographystyle{IEEEtran}", "\\bibliography{references}");
    for (const key of cites) warnings.push({ code: "cite-key", message: fill(S.warn.citeKey, { key }) });
  }
  for (const f of body.figures) warnings.push({ code: "figure-file", message: fill(S.warn.figureFile, { name: f.source }) });

  return {
    tex: [...pre, "", ...doc, "\\end{document}", ""].join("\n"),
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
