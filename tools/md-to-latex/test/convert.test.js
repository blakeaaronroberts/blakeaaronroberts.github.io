// Markdown to a complete LaTeX document, and the file names. Pure.
import { isSourceName, texName, toDocument } from "../src/convert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const codes = (r) => r.warnings.map((w) => w.code);

Deno.test("a Markdown file becomes a complete IEEEtran document", () => {
  const md = "---\ntitle: Gates & Wires\nauthor:\n  - Ada Lovelace\n  - Alan Turing\ndate: 2026-12-22\nabstract: Short text.\n---\n\n# Intro {#sec:intro}\n\nSee @sec:intro.\n\n![Plot](plot.png){#fig:p}\n";
  const r = toDocument(md);
  has(r.tex, "\\documentclass{IEEEtran}");
  has(r.tex, "\\title{Gates \\& Wires}");
  has(r.tex, "\\author{Ada Lovelace \\and Alan Turing}");
  has(r.tex, "\\date{2026-12-22}");
  has(r.tex, "\\end{titlepage}\n\\clearpage\n\\begin{abstract}\nShort text.\n\\end{abstract}");
  has(r.tex, "\\section{Intro}\\label{sec:intro}");
  has(r.tex, "Section~\\ref{sec:intro}");
  has(r.tex, "\\includegraphics[width=\\linewidth]{plot.png}");
  has(r.tex, "\\end{document}\n");
  eq(r.figures, ["plot.png"]);
  eq(codes(r), ["figure-file"]);
  has(r.warnings[0].message, "plot.png");
  assert(!r.tex.includes("bibliography"), "no citations, no bibliography");
});

Deno.test("article class; no front matter leaves the title blank and warns; citations listed", () => {
  const r = toDocument("# A\n\nAs shown [@smith20; @lee19].", { cls: "article" });
  has(r.tex, "\\documentclass[11pt]{article}");
  assert(!r.tex.includes("Untitled"), "no invented title");
  has(r.tex, "\\bibliographystyle{IEEEtran}\n\\bibliography{references}");
  eq(r.cites, ["smith20", "lee19"]);
  eq(codes(r), ["no-title", "cite-key", "cite-key"]);
  has(r.warnings[1].message, "smith20");
});

Deno.test("an unknown class falls back to IEEEtran; date today; front matter problems are kept as warnings", () => {
  const r = toDocument("---\ndate: today\nkeywords: [a]\ntitle: T\n---\nBody", { cls: "book" });
  has(r.tex, "\\documentclass{IEEEtran}");
  has(r.tex, "\\date{\\today}");
  eq(codes(r), ["front-matter-ignored"]);
});

Deno.test("Quarto callout and a stray closing line reach the output with their warnings", () => {
  const r = toDocument("# T {#sec:t}\n\n::: {.callout-caution}\nMind the gap.\n:::\n\n:::\n");
  has(r.tex, "\\begin{quote}\n\\textbf{Caution}\\par\nMind the gap.\n\\end{quote}");
  eq(codes(r), ["div-stray", "no-title"]);
});

Deno.test("file names: only .md and .qmd are taken; the .tex name is the stem, cleaned", () => {
  eq([isSourceName("a.md"), isSourceName("NOTES.QMD"), isSourceName("a.pdf"), isSourceName("a.txt")], [true, true, false, false]);
  eq(texName("My Notes.qmd"), "My-Notes.tex");
  eq(texName("design.md"), "design.tex");
  eq(texName(""), "document.tex");
});

Deno.test("toDocument warnings carry original line numbers", () => {
  const r = toDocument("---\ntitle: T\nkeywords: [a]\n---\n\nBody <u>x</u>");
  eq(r.warnings.find((w) => w.code === "front-matter-ignored").line, 3);
  eq(r.warnings.find((w) => w.code === "html-ignored").line, 6);
});

Deno.test("date today is plain \\today, in every form and class", () => {
  for (const d of ["today", "$\\today$", "\\today"]) for (const cls of ["IEEEtran", "article", "corporate"]) {
    const r = toDocument(`---\ntitle: T\ndate: ${d}\n---\n\nx\n`, { cls });
    has(r.tex, "\\date{\\today}");
    assert(!r.tex.includes("$\\today$"), "no math today");
  }
});

Deno.test("Unicode and image width reach the document in every class", () => {
  for (const cls of ["IEEEtran", "article", "corporate"]) {
    const r = toDocument("---\ntitle: R Ω\n---\n\n10 Ω and 5 µF\n\n![C](f.png){width=80%}\n", { cls });
    has(r.tex, "\\title{R \\ensuremath{\\Omega}}");
    has(r.tex, "5 \\ensuremath{\\mu}F");
    has(r.tex, "width=0.8\\linewidth");
  }
});
