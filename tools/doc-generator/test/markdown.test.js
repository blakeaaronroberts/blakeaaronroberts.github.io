// Markdown to LaTeX: headings, lists, tables, figures, citations, escapes. Pure.
import { bibItems, inline, mdToLatex, texEscape } from "../src/markdown.js";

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
  eq(inline("mail me@site.org"), "mail me@site.org");
});

Deno.test("headings shift below the section depth", () => {
  eq(mdToLatex("# One\n\n## Two", { depth: 1 }).tex, "\\subsection{One}\n\n\\subsubsection{Two}");
  eq(mdToLatex("# One", { depth: 3 }).tex, "\\paragraph{One}");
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
  eq(mdToLatex("> quoted\n> text").tex, "\\begin{quote}\nquoted text\n\\end{quote}");
  eq(mdToLatex("line one  \nline two").tex, "line one\\\\\nline two");
});

Deno.test("tables: caption before or after, alignment, IEEE caption above", () => {
  const md = "Table: Interface values {#tbl:vals}\n\n| Name | Value |\n| :--- | ---: |\n| a_b | 5 \\| 6 |\n| c | |";
  const r = mdToLatex(md);
  has(r.tex, "\\begin{table}[!t]\n\\caption{Interface values}\n\\label{tbl:vals}");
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
  const r = mdToLatex("![System block diagram](system.svg){#fig:sys}\n\n![Photo](p.png)", { prefix: "sec1" });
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
