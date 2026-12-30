// Markdown to LaTeX: headings, lists, tables, figures, citations, escapes. Pure.
import { bibItems, inline, mdToLatex, parseFrontMatter, texEscape } from "../src/markdown.js";
const codes = (r) => r.warnings.map((w) => w.code);
const warned = (r, code, m = "") => assert(codes(r).includes(code), `${m} expected warning ${code}, got ${JSON.stringify(codes(r))}`);

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${JSON.stringify(s)}`);

Deno.test("special characters are escaped", () => {
  eq(texEscape("50% of R&D_1 #2 {x} ~^"), "50\\% of R\\&D\\_1 \\#2 \\{x\\} \\textasciitilde{}\\textasciicircum{}");
  eq(inline("a < b | c"), "a \\textless{} b \\textbar{} c");
});

Deno.test("inline: emphasis, code, links, maths, line break, escapes", () => {
  eq(inline("**bold** and *it* and _it2_"), "\\textbf{bold} and \\emph{it} and \\emph{it2}");
  eq(inline("snake_case_name stays"), "snake\\_case\\_name stays");
  eq(inline("use `a_b` here"), "use \\texttt{a\\_b} here");
  eq(inline("see [site](https://x.org/a_b?q=1%20)"), "see \\href{https://x.org/a_b?q=1\\%20}{site}");
  eq(inline("V = $I R_1$ volts"), "V = $I R_1$ volts");
  eq(inline("a<br>b"), "a\\newline{}b");
  eq(inline("\\* not a star \\_ x"), "* not a star \\_ x");
  eq(inline("**a *b* c**"), "\\textbf{a \\emph{b} c}");
});

Deno.test("inline: citations and cross references", () => {
  const ctx = { cites: new Set(), warnings: [] };
  eq(inline("as in [@smith20; @lee-19] and [@x]", ctx), "as in \\cite{smith20,lee-19} and \\cite{x}");
  eq([...ctx.cites], ["smith20", "lee-19", "x"]);
  eq(inline("see @fig:sys and @tbl:ifs. Also @eq:ohm, @sec:intro."), "see Fig.~\\ref{fig:sys} and Table~\\ref{tbl:ifs}. Also (\\ref{eq:ohm}), Section~\\ref{sec:intro}.");
  eq(inline("mail me@site"), "mail me@site");
});

Deno.test("headings shift below the section depth", () => {
  eq(mdToLatex("# One\n\n## Two", { depth: 1 }).tex, "\\Needspace{17\\baselineskip}\n\\subsection{One}\n\n\\Needspace{7\\baselineskip}\n\\subsubsection{Two}");
  eq(mdToLatex("# One", { depth: 3 }).tex, "\\Needspace{7\\baselineskip}\n\\paragraph{One}");
  has(mdToLatex("# One {#intro}", { depth: 1 }).tex, "\\label{sec:intro}");
});

Deno.test("paragraphs and lists, nested", () => {
  eq(mdToLatex("one\ntwo\n\nthree").tex, "one\ntwo\n\nthree");
  const t = mdToLatex("- a\n- b\n  - b1\n  - b2\n- c\n\n1. x\n2. y").tex;
  eq(t, "\\begin{itemize}\n\\item a\n\\item b\n\\begin{itemize}\n\\item b1\n\\item b2\n\\end{itemize}\n\\item c\n\\end{itemize}\n\n\\begin{enumerate}\n\\item x\n\\item y\n\\end{enumerate}");
  has(mdToLatex("- long item\n  continues here\n- next").tex, "\\item long item continues here");
});

Deno.test("fenced code, quotes, hard breaks", () => {
  eq(mdToLatex("```\na_b {x}\n```").tex, "\\begin{verbatim}\na_b {x}\n\\end{verbatim}");
  eq(mdToLatex("> quoted\n> text").tex, "\\begin{quote}\nquoted\ntext\n\\end{quote}");
  eq(mdToLatex("line one  \nline two").tex, "line one\\\\\nline two");
});

Deno.test("tables: caption before or after, alignment, IEEE caption above", () => {
  const md = "Table: Interface values {#tbl:vals}\n\n| Name | Value |\n| :--- | ---: |\n| a_b | 5 \\| 6 |\n| c | |";
  const r = mdToLatex(md);
  has(r.tex, "\\begin{table}[H]\n\\caption{Interface values}\n\\label{tbl:vals}");
  has(r.tex, "\\begin{tabularx}{\\linewidth}{|>{\\raggedright\\arraybackslash}X|>{\\raggedleft\\arraybackslash}X|}");
  has(r.tex, "\\textbf{Name} & \\textbf{Value} \\\\");
  has(r.tex, "a\\_b & 5 \\textbar{} 6 \\\\");
  has(r.tex, "c &  \\\\");
  eq(r.tables, [{ label: "tbl:vals", caption: "Interface values" }]);
  eq(r.warnings, []);
  const after = mdToLatex("| A |\n| - |\n| 1 |\n\nTable: After {#tbl:late}");
  has(after.tex, "\\caption{After}"); has(after.tex, "\\label{tbl:late}");
  eq(mdToLatex("| A |\n| - |\n| 1 |").warnings[0].code, "table-no-caption");
  eq(mdToLatex("Table: lonely").warnings[0].code, "caption-orphan");
});

Deno.test("figures: IEEE caption below, svg name loses its extension, label default", () => {
  const r = mdToLatex("![System block diagram](system.svg){#fig:sys}\n\nA paragraph splits the figures.\n\n![Photo](p.png)", { prefix: "sec1" });
  has(r.tex, "\\includegraphics[width=\\linewidth]{system}\n\\caption{System block diagram}\n\\label{fig:sys}");
  has(r.tex, "{p.png}"); has(r.tex, "\\label{fig:sec1-2}");
  eq(r.figures.map((f) => [f.file, f.source, f.label]), [["system", "system.svg", "fig:sys"], ["p.png", "p.png", "fig:sec1-2"]]);
  eq(mdToLatex("![](a.png)").warnings[0].code, "figure-no-caption");
  eq(mdToLatex("see ![x](a.png) inline").warnings[0].code, "inline-image");
});

Deno.test("display maths, numbered with a label", () => {
  eq(mdToLatex("$$ V = IR $$").tex, "\\[\nV = IR\n\\]");
  eq(mdToLatex("$$\nV = IR\n$$ {#eq:ohm}").tex, "\\begin{equation}\\label{eq:ohm}\nV = IR\n\\end{equation}");
});

Deno.test("citations are collected from a body", () => {
  eq([...mdToLatex("A [@a]. B [@b; @a].").cites], ["a", "b"]);
});

Deno.test("references become bibitems with keys", () => {
  const r = bibItems("- [smith20] J. Smith, *Title*, 2020.\n- [lee19] K. Lee, \"X,\" 2019,\n  p. 4.\n- no key here");
  eq(r.items.map((x) => x.key), ["smith20", "lee19", "ref3"]);
  has(r.tex, "\\bibitem{smith20} J. Smith, \\emph{Title}, 2020.");
  has(r.tex, "p. 4.");
  eq(r.warnings.map((w) => w.code), ["ref-no-key"]);
  eq(bibItems("").tex, "");
  eq(bibItems("1. [a] x\n2. [a] y").warnings[0].code, "ref-duplicate");
});

Deno.test("headings: {#sec:id} labels, {.unnumbered} starred, other attributes reported", () => {
  const r = mdToLatex("# Intro {#sec:intro}\n\n# Notes {.unnumbered}\n\n# Odd {.foo}", { depth: 0 });
  has(r.tex, "\\section{Intro}\\label{sec:intro}");
  has(r.tex, "\\section*{Notes}");
  has(r.tex, "\\section{Odd}");
  warned(r, "heading-attr-ignored");
  eq(mdToLatex("## Plain", { depth: 0 }).tex, "\\Needspace{8\\baselineskip}\n\\subsection{Plain}");
});

Deno.test("Quarto callouts become a titled quote: attribute title, heading inside, or the type name", () => {
  eq(mdToLatex("::: {.callout-note}\nCheck the wiring.\n:::").tex, "\\begin{quote}\n\\textbf{Note}\\par\nCheck the wiring.\n\\end{quote}");
  eq(mdToLatex("::: {.callout-note}\nx\n:::").warnings, []);
  has(mdToLatex('::: {.callout-warning title="Heads up"}\nText.\n:::').tex, "\\textbf{Heads up}\\par\nText.");
  has(mdToLatex("::: {.callout-tip}\n## Tip title\nBody line.\n:::").tex, "\\textbf{Tip title}\\par\nBody line.");
  has(mdToLatex("::: {.callout-important}\n- one\n- two\n:::").tex, "\\begin{itemize}");
  warned(mdToLatex('::: {.callout-note collapse="true"}\nx\n:::'), "callout-option-ignored");
});

Deno.test("callouts share figure numbers with the text around them; other divs keep their text", () => {
  eq(mdToLatex("![A](a.png)\n\n::: {.callout-note}\n![B](b.png)\n:::\n\n![C](c.png)", { prefix: "s" }).figures.map((f) => f.label), ["fig:s-1", "fig:s-2", "fig:s-3"]);
  eq(mdToLatex("::: {.aside}\nkept\n:::").tex, "kept");
  warned(mdToLatex("::: {.aside}\nkept\n:::"), "div-class-ignored");
  warned(mdToLatex("::: {.callout-note}\nunclosed"), "div-unclosed");
});

Deno.test("unsupported syntax is reported, never dropped", () => {
  const h = mdToLatex("A <span>x</span> and line<br>break");
  has(h.tex, "\\textless{}span\\textgreater{}x");
  eq(codes(h).filter((c) => c === "html-ignored").length, 2);
  eq(codes(mdToLatex("<br> and `<div>` in code")), []);
  eq(codes(mdToLatex("<https://x.org/a>")), []);
  { const c = { cites: new Set(), warnings: [] }; inline("A claim.[^1]", c); warned(c, "footnote-unsupported"); }
  warned(mdToLatex("see @fig-sys"), "xref-unsupported");
  warned(mdToLatex("{{< video https://x >}}"), "shortcode-unsupported");
  const c = mdToLatex("```{python}\nprint(1)\n```");
  warned(c, "code-block-unsupported");
  has(c.tex, "\\begin{verbatim}\nprint(1)\n\\end{verbatim}");
});

Deno.test("front matter: title, author list, date, abstract; the body follows it", () => {
  const md = '---\ntitle: "A Study of Gates"\nauthor:\n  - Ada Lovelace\n  - name: Alan Turing\ndate: 2026-12-22\nabstract: |\n  First line.\n  Second line.\n---\n\n# Intro\n\nBody.';
  const r = parseFrontMatter(md);
  eq(r.meta, { title: "A Study of Gates", author: ["Ada Lovelace", "Alan Turing"], date: "2026-12-22", abstract: "First line.\nSecond line." });
  eq(r.body.trim(), "# Intro\n\nBody.");
  eq(r.warnings, []);
  eq(parseFrontMatter("---\nabstract: One line.\n---\nx").meta, { abstract: "One line." });
});

Deno.test("front matter: unknown keys are reported; no front matter, or an unclosed one, is body text", () => {
  const r = parseFrontMatter("---\ntitle: X\nkeywords: [a, b]\n---\nBody");
  eq(r.meta, { title: "X" });
  eq(codes(r), ["front-matter-ignored"]);
  eq(parseFrontMatter("# Hi").meta, {});
  eq(parseFrontMatter("# Hi").body, "# Hi");
  const u = parseFrontMatter("---\ntitle: X\n# Hi");
  eq(codes(u), ["front-matter-unclosed"]);
  eq(u.body, "---\ntitle: X\n# Hi");
});

// MDTEX review (a6984153): one regression test per reported bug.
Deno.test("regression: a fence info string with spaces opens a code block, and is reported", () => {
  const r = mdToLatex("```{r, echo=FALSE}\nx <- 1\n```\n\n# After", { depth: 0 });
  warned(r, "code-block-unsupported");
  has(r.tex, "\\begin{verbatim}\nx <- 1\n\\end{verbatim}");
  has(r.tex, "\\section{After}");
  const q = mdToLatex('```{.python filename="a.py"}\nprint(1)\n```\n\n# After', { depth: 0 });
  warned(q, "code-block-unsupported");
  has(q.tex, "\\section{After}");
});

Deno.test("regression: a div's nest scan skips code blocks, so ::: inside a fence does not close the div", () => {
  const r = mdToLatex("::: {.callout-note}\n```\n:::\n```\nstill inside\n:::\n\n# After", { depth: 0 });
  has(r.tex, "\\begin{verbatim}\n:::\n\\end{verbatim}");
  has(r.tex, "still inside\n\\end{quote}");
  has(r.tex, "\\section{After}");
  eq(codes(r).filter((c) => /^div/.test(c)), []);
});

Deno.test("regression: block scalars |- and >- keep their text; a wrapped plain scalar joins its lines", () => {
  eq(parseFrontMatter("---\nabstract: |-\n  Line one.\n  Line two.\n---\nx").meta, { abstract: "Line one.\nLine two." });
  eq(parseFrontMatter("---\ntitle: >-\n  Long\n  title\n---\nx").meta, { title: "Long title" });
  eq(parseFrontMatter("---\nabstract: First\n  second\n---\nx").meta, { abstract: "First second" });
});

Deno.test("regression: a flow list for author is split into names", () => {
  const r = parseFrontMatter('---\nauthor: [Ada Lovelace, "Alan Turing"]\n---\nx');
  eq(r.meta.author, ["Ada Lovelace", "Alan Turing"]);
  eq(r.warnings, []);
});

Deno.test("regression: [@fig:id] is a cross reference, not a citation; [@key] stays a citation", () => {
  eq(inline("See [@fig:arch]"), "See Fig.~\\ref{fig:arch}");
  eq(inline("[@fig:a; @smith]"), "\\cite{smith}, Fig.~\\ref{fig:a}");
  eq(inline("[@smith2020]"), "\\cite{smith2020}");
});

Deno.test("regression: a heading ending in # with no space before it keeps the #", () => {
  has(mdToLatex("## Why C#", { depth: 0 }).tex, "\\subsection{Why C\\#}");
  has(mdToLatex("## Title ##", { depth: 0 }).tex, "\\subsection{Title}");
});

Deno.test("regression: a heading used as a callout title reports its attributes", () => {
  const r = mdToLatex("::: {.callout-tip}\n## Tip {#sec:t}\nBody.\n:::", { depth: 0 });
  warned(r, "heading-attr-ignored");
  has(r.tex, "\\textbf{Tip}");
});

Deno.test("regression: an orphan Table: line is kept as text, and reported", () => {
  const r = mdToLatex("Table: Something important.\n\nA paragraph.", { depth: 0 });
  warned(r, "caption-orphan");
  eq(r.tex, "Table: Something important.\n\nA paragraph.");
});

// MDTEX security and parser review (a282b838): one regression test per reported item.
Deno.test("regression: maths that reads files or redefines commands is typeset as text", () => {
  const r = mdToLatex("Text $\\input{x}$ here", { depth: 0 });
  warned(r, "unsafe-math");
  assert(!r.tex.includes("\\input{x}"), "no \\input in output");
  const p = mdToLatex("$\\pdfobj stream file {C:/s.txt}\\pdfrefobj$", { depth: 0 });
  warned(p, "unsafe-math");
  assert(!p.tex.includes("\\pdfobj"), "no pdf primitive in output");
  const d = mdToLatex("$$\n\\input{x}\n$$", { depth: 0 });
  warned(d, "unsafe-math");
  assert(!d.tex.includes("\\input{x}"), "no \\input in display output");
  const n = mdToLatex("$\\newcommand{\\a}{b}$", { depth: 0 });
  warned(n, "unsafe-math");
});

Deno.test("regression: a code block cannot end its verbatim and resume LaTeX", () => {
  const r = mdToLatex("```\n\\end{verbatim}\n\\input{secret}\n\\begin{verbatim}\n```", { depth: 0 });
  warned(r, "unsafe-code");
  assert(!r.tex.includes("\\input{secret}"), "no \\input in output");
});

Deno.test("regression: figure paths are plain relative names, or the figure is replaced and reported", () => {
  const a = mdToLatex("![c](x}\\input{C:/s.txt}{x)", { depth: 0 });
  warned(a, "unsafe-figure");
  assert(!a.tex.includes("includegraphics"), "no includegraphics");
  const b = mdToLatex("![c](C:/Users/u/private.pdf)", { depth: 0 });
  warned(b, "unsafe-figure");
  assert(!b.tex.includes("includegraphics"), "no includegraphics for an absolute path");
  eq(mdToLatex("![c](plots/a.png)", { depth: 0 }).warnings, []);
});

Deno.test("regression: braces and carets in URLs are encoded, so they cannot end the \\href argument", () => {
  const out = inline("[t](https://a}{x}^^5cinput{C:/s.txt}{)");
  has(out, "\\href{https://a\\%7D");
  assert(!out.includes("input{"), "no input{ in output");
  const auto = inline("<https://a}^^5cinput{C:/s.txt}{>");
  assert(!auto.includes("input{"), "no input{ in autolink");
});

Deno.test("regression: long headings and long runs stay fast", () => {
  const t0 = performance.now();
  mdToLatex("# a" + " ".repeat(3000) + "x}", { depth: 0 });
  const r = mdToLatex("**a ".repeat(26000), { depth: 0 });
  assert(performance.now() - t0 < 1500, "under 1.5 s");
  warned(r, "inline-too-long");
});

Deno.test("regression: a flow list keeps commas inside quotes", () => {
  eq(parseFrontMatter('---\nauthor: [Ada Lovelace, "Turing, A."]\n---\nx').meta.author, ["Ada Lovelace", "Turing, A."]);
});

Deno.test("regression: setext headings become sections", () => {
  eq(mdToLatex("Intro\n=====\n\nBody.", { depth: 0 }).tex, "\\Needspace{9\\baselineskip}\n\\section{Intro}\n\nBody.");
  eq(mdToLatex("Intro\n-----\n\nBody.", { depth: 0 }).tex, "\\Needspace{8\\baselineskip}\n\\subsection{Intro}\n\nBody.");
});

Deno.test("regression: link URLs may contain one balanced pair of parentheses", () => {
  eq(inline("[x](https://en.wikipedia.org/wiki/Foo_(bar))"), "\\href{https://en.wikipedia.org/wiki/Foo_(bar)}{x}");
});

Deno.test("footnotes: reference, definition, inline, repeated", () => {
  const r = mdToLatex("A claim.[^1] More[^a].\n\n[^1]: Note one.\n[^a]: Second *note*.", { depth: 0 });
  has(r.tex, "A claim.\\footnote{\\label{fn:s-1}Note one.} More\\footnote{\\label{fn:s-a}Second \\emph{note}.}.");
  assert(!r.tex.includes("[^") && !r.tex.includes("Note one.\n"), "definition removed");
  eq(codes(r), []);
  const i = mdToLatex("Text^[inline note with $x^2$] end.");
  has(i.tex, "Text\\footnote{inline note with $x^2$} end.");
  const rep = mdToLatex("A[^1] and B[^1].\n\n[^1]: Once.");
  has(rep.tex, "\\footnote{\\label{fn:s-1}Once.} and B\\textsuperscript{\\ref{fn:s-1}}.");
});
Deno.test("footnotes: multi-paragraph and lazy continuation", () => {
  const r = mdToLatex("X[^n]\n\n[^n]: First para\ncontinued lazily.\n\n    Second para.\n\nAfter.");
  has(r.tex, "\\footnote{\\label{fn:s-n}First para continued lazily.\n\nSecond para.}");
  has(r.tex, "\n\nAfter.");
  eq(codes(r), []);
});
Deno.test("footnotes: undefined and unused stay visible with a warning", () => {
  const u = mdToLatex("Claim[^zz].");
  has(u.tex, "Claim[\\textasciicircum{}zz].");
  warned(u, "footnote-undefined");
  const n = mdToLatex("Hello.\n\n[^q]: Orphan note.\n\nBye.");
  has(n.tex, "[\\textasciicircum{}q]: Orphan note.");
  has(n.tex, "Hello.\n\n");
  warned(n, "footnote-unused");
});
Deno.test("footnotes: in heading, list, table and figure caption", () => {
  const h = mdToLatex("# Title[^1]\n\n- item[^1]\n\n[^1]: N.", { depth: 0 });
  has(h.tex, "\\section{Title\\protect\\footnote{\\label{fn:s-1}N.}}");
  has(h.tex, "\\item item\\textsuperscript{\\ref{fn:s-1}}");
  const t = mdToLatex("| a | b |\n|---|---|\n| x[^1] | y[^2] |\n\nTable: Cap {#tbl:t}\n\n[^1]: One.\n[^2]: Two.");
  has(t.tex, "x\\protect\\footnotemark{} & y\\protect\\footnotemark{}");
  has(t.tex, "\\end{table}\n\\addtocounter{footnote}{-2}\n\\stepcounter{footnote}\\footnotetext[\\value{footnote}]{\\label{fn:s-1}One.}\n\\stepcounter{footnote}\\footnotetext[\\value{footnote}]{\\label{fn:s-2}Two.}");
  const c = mdToLatex("| a |\n|---|\n| x |\n\nTable: Cap[^1] {#tbl:t}\n\n[^1]: N.");
  has(c.tex, "\\caption{Cap\\protect\\footnotemark{}}");
  has(c.tex, "\\footnotetext[");
});
Deno.test("footnotes: special characters and unsafe maths use body rules", () => {
  const r = mdToLatex("A[^1]\n\n[^1]: 50% of R&D_1 {x} and $\\input{f}$ and **bold**.");
  has(r.tex, "50\\% of R\\&D\\_1 \\{x\\} and ");
  has(r.tex, "\\textbf{bold}");
  assert(!r.tex.includes("$\\input"), "unsafe maths refused");
  warned(r, "unsafe-math");
  const nest = mdToLatex("A[^1]\n\n[^1]: Inner[^1] ^[x].");
  warned(nest, "footnote-nested");
  assert(!/footnote\{[^}]*\\footnote/.test(nest.tex), "no nested footnote");
});
Deno.test("footnotes: documents without footnotes are unchanged", () => {
  eq(mdToLatex("Plain ^ caret [link](https://x.org) text.\n\n# H", { depth: 0 }).tex, "Plain \\textasciicircum{} caret \\href{https://x.org}{link} text.\n\n\\Needspace{9\\baselineskip}\n\\section{H}");
  const c = mdToLatex("```\n[^1]: not a note\n```");
  has(c.tex, "[^1]: not a note");
  eq(codes(c), []);
});

const lineOf = (r, code) => r.warnings.find((w) => w.code === code)?.line;
Deno.test("warnings carry the 1-based source line", () => {
  eq(lineOf(mdToLatex("One.\n\nTwo <span>x</span>."), "html-ignored"), 3, "body");
  eq(lineOf(mdToLatex("- a\n- b <span>x</span>\n- c"), "html-ignored"), 2, "list");
  eq(lineOf(mdToLatex("Line one\nline two\nline three[^q] end"), "footnote-undefined"), 3, "multi-line paragraph");
  eq(lineOf(mdToLatex("::: {.callout-note}\nA\n\nB <i>x</i>\n:::"), "html-ignored"), 4, "inside a div");
  eq(lineOf(mdToLatex("A\n\n[^q]: Orphan.\n\nB"), "footnote-unused"), 3, "unused definition");
  eq(lineOf(mdToLatex("A\n\n$$\n\\input{f}\n$$"), "unsafe-math"), 3, "display block starts at its first line");
  eq(lineOf(mdToLatex("x", { lineOffset: 10 }), "none"), undefined);
  eq(lineOf(mdToLatex("<b>x</b>", { lineOffset: 10 }), "html-ignored"), 11, "offset");
});
Deno.test("warnings after front matter use original line numbers", () => {
  const fm = parseFrontMatter("---\ntitle: T\nkeywords: [a]\n---\n\nBody <u>x</u>");
  eq(fm.bodyStart, 4);
  eq(lineOf(fm, "front-matter-ignored"), 3, "front matter key");
  eq(lineOf(mdToLatex(fm.body, { lineOffset: fm.bodyStart }), "html-ignored"), 6, "body after front matter");
});
Deno.test("documents without problems have no warnings", () => {
  eq(mdToLatex("# H\n\nText\n\n- a\n- b").warnings, []);
});

Deno.test("common Unicode is mapped to LaTeX; unmapped characters stay with a warning and line", () => {
  eq(texEscape("50 Ω, 3 µF, 10 μs, 25°C, ±1 × 2"), "50 \\ensuremath{\\Omega}, 3 \\ensuremath{\\mu}F, 10 \\ensuremath{\\mu}s, 25\\ensuremath{^{\\circ}}C, \\ensuremath{\\pm}1 \\ensuremath{\\times} 2");
  eq(texEscape("a–b—c ≤ ≥ ≈ απ"), "a--b---c \\ensuremath{\\leq} \\ensuremath{\\geq} \\ensuremath{\\approx} \\ensuremath{\\alpha}\\ensuremath{\\pi}");
  const r = mdToLatex("ok Ω\n\nbad ☃ here\n");
  warned(r, "unicode-unmapped");
  eq(r.warnings.find((x) => x.code === "unicode-unmapped").line, 3);
  has(r.tex, "☃");
  assert(!codes(mdToLatex("ok Ω ° café")).includes("unicode-unmapped"));
});

Deno.test("image width becomes an includegraphics option; other attributes are ignored with a line", () => {
  let r = mdToLatex("![Cap](a.png){width=80%}\n");
  has(r.tex, "\\includegraphics[width=0.8\\linewidth]{a.png}");
  assert(!r.tex.includes("{width"), "no attribute text");
  eq(codes(r), []);
  r = mdToLatex('![Cap](a.png){#fig:x width="5cm"}\n');
  has(r.tex, "\\includegraphics[width=5cm]{a.png}");
  has(r.tex, "\\label{fig:x}");
  r = mdToLatex('text\n\n![Cap](a.png){width="33%" fig-pos="center"}\n');
  has(r.tex, "width=0.33\\linewidth");
  warned(r, "image-attr-ignored");
  eq(r.warnings[0].line, 3);
  assert(!r.tex.includes("fig-pos"));
  r = mdToLatex("![Cap](a.png){width=wide}\n");
  warned(r, "image-attr-ignored");
});

Deno.test("DOCFIG: figures are non-floating [H], in Markdown order, with caption and label", () => {
  const r = mdToLatex("Intro\n\n![A](a.png){#fig:a}\n\nMiddle @fig:a\n\n![B](b.png){#fig:b}\n\nEnd");
  has(r.tex, "\\begin{figure}[H]\n\\centering");
  assert(!r.tex.includes("[!t]\n\\centering") && !/\\begin\{figure\}\[(?!H\])/.test(r.tex), "no floating figure");
  const at = (s) => r.tex.indexOf(s);
  assert(at("Intro") < at("{a.png}") && at("{a.png}") < at("Middle") && at("Middle") < at("{b.png}") && at("{b.png}") < at("End"), "order");
  has(r.tex, "\\caption{A}\n\\label{fig:a}"); has(r.tex, "Fig.~\\ref{fig:a}");
});

Deno.test("DOCFIG: tables are non-floating [H], in Markdown order", () => {
  const r = mdToLatex("Before\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nTable: Cap {#tbl:t}\n\nAfter @tbl:t");
  has(r.tex, "\\begin{table}[H]"); assert(!r.tex.includes("[!t]"), "no floating");
  assert(r.tex.indexOf("Before") < r.tex.indexOf("{table}") && r.tex.indexOf("{table}") < r.tex.indexOf("After"), "order");
  has(r.tex, "\\caption{Cap}"); has(r.tex, "\\label{tbl:t}"); has(r.tex, "Table~\\ref{tbl:t}");
});


// REVFIX-E (review items 1 and 2): citation page options and maths primitives that read or expand.
Deno.test("regression: a citation option with braces or brackets is one braced argument", () => {
  const c = inline("See [@a}\\input{y}].");
  assert(!c.includes("\\cite[\\}"), "option must not start with a bare \\} inside [ ]: " + c);
  has(c, "\\cite[{", "option is braced");
  assert(c.endsWith("]{a}."), "key stays the last argument: " + c);
  const b = inline("x [@a, p. 5]");
  eq(b, "x \\cite[p. 5]{a}", "plain page option unchanged");
});

Deno.test("regression: expansion and read primitives are refused in maths", () => {
  for (const cmd of ["\\detokenize{x}", "\\unexpanded{y}", "\\meaning\\x", "\\fontname\\x", "\\romannumeral1"]) {
    const r = mdToLatex(`$${cmd}$`, { depth: 0 });
    warned(r, "unsafe-math", cmd);
    assert(!r.tex.includes(cmd), "no " + cmd + " in output");
  }
});
