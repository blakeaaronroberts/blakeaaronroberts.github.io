// MDTEX2: one test per open finding of the converter review (numbers are the review's).
import { bibItems, inline, mdToLatex, parseFrontMatter, unicodeDecls } from "../src/markdown.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const hasNot = (s, part, m = "") => assert(!s.includes(part), `${m} did not expect ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const codes = (r) => r.warnings.map((w) => w.code);
const warned = (r, code) => assert(codes(r).includes(code), `expected warning ${code}, got ${JSON.stringify(codes(r))}`);
const doc = (md) => mdToLatex(md, { depth: 0 });

Deno.test("1: Pandoc citation forms become \\cite and are collected", () => {
  const c = (s) => { const ctx = { cites: new Set(), warnings: [] }; return [inline(s, ctx), [...ctx.cites]]; };
  eq(c("As @smith20 shows."), ["As \\cite{smith20} shows.", ["smith20"]]);
  eq(c("See @smith20."), ["See \\cite{smith20}.", ["smith20"]]);
  eq(c("@smith20 [p. 5] says"), ["\\cite[p. 5]{smith20} says", ["smith20"]]);
  eq(c("x [-@lee19]"), ["x \\cite{lee19}", ["lee19"]]);
  eq(c("x [@smith20, pp. 3-4]"), ["x \\cite[pp. 3-4]{smith20}", ["smith20"]]);
  eq(c("x [see @smith20, p. 5]"), ["x see \\cite[p. 5]{smith20}", ["smith20"]]);
  eq(c("x [see @smith20, p. 5; @lee19]"), ["x see \\cite[p. 5]{smith20}, \\cite{lee19}", ["smith20", "lee19"]]);
  eq(c("x [@a; @b]"), ["x \\cite{a,b}", ["a", "b"]]);
});
Deno.test("1: addresses, handles in code, escapes and measurements are not citations", () => {
  for (const s of ["mail me@site", "5 V @ 2 A", "`@key`", "\\@key"]) { const ctx = { cites: new Set(), warnings: [] }; hasNot(inline(s, ctx), "\\cite", s); eq(ctx.cites.size, 0, s); }
  hasNot(inline("[mail](mailto:me@site)"), "\\cite");
  hasNot(inline("[a [b] me@site, c]"), "\\cite");
  const r = doc("sampled @5V"); hasNot(r.tex, "\\cite"); warned(r, "cite-digit");
  eq(inline("[@fig:a; @smith, p. 2]"), "\\cite[p. 2]{smith}, Fig.~\\ref{fig:a}");
  const q = doc("see @fig-sys"); warned(q, "xref-unsupported"); hasNot(q.tex, "\\cite");
});

Deno.test("2: HTML comments are left out, with a warning and its line", () => {
  const r = doc("Text\n\n<!-- TODO: secret -->\nMore <!-- inline secret --> text\n\n<!--\nsecret\n\n# secret\n-->\n\nEnd <span>");
  hasNot(r.tex, "secret"); hasNot(r.tex, "--"); has(r.tex, "More "); has(r.tex, "End ");
  eq(r.warnings.filter((w) => w.code === "comment-removed").map((w) => w.line), [3, 4, 6]);
  eq(r.warnings.find((w) => w.code === "html-ignored").line, 12);
});
Deno.test("2: a comment over a line break keeps its paragraph whole", () => {
  has(doc("one <!-- a\nsecret\nb --> two\nthree").tex, "one\ntwo\nthree");
});
Deno.test("2: comments in code stay; an unclosed one stays and is reported", () => {
  const r = doc("```\n<!-- keep -->\n```\n\nand `<!-- x -->` here");
  has(r.tex, "<!-- keep -->"); has(r.tex, "\\texttt{\\textless{}!-- x --\\textgreater{}}"); eq(codes(r), []);
  const u = doc("a <!-- open\n\nb"); has(u.tex, "open"); has(u.tex, "b"); warned(u, "comment-unclosed");
});
Deno.test("2: comments in references and front matter text do not print", () => {
  const b = bibItems("- [a] One <!-- check -->\n<!--\n- [old] secret\n-->\n- [b] Two");
  eq(b.items.map((x) => x.key), ["a", "b"]); hasNot(b.tex, "check"); hasNot(b.tex, "secret");
  hasNot(inline("abstract <!-- secret --> text"), "secret");
});

Deno.test("5: blocks inside a list item stay in it, so numbering goes on", () => {
  const r = doc("1. first\n\n   more text\n2. second");
  eq(r.tex, "\\begin{enumerate}\n\\item first\n\nmore text\n\\item second\n\\end{enumerate}");
  const f = doc("- item\n\n  ```\n  code\n    in\n  ```\n- next");
  eq(f.tex, "\\begin{itemize}\n\\item item\n\n\\begin{verbatim}\ncode\n  in\n\\end{verbatim}\n\\item next\n\\end{itemize}");
  const g = doc("1. a\n   ```\n   - x\n   ```\n2. b"); eq(g.tex.split("\\begin{enumerate}").length, 2); has(g.tex, "\\begin{verbatim}\n- x\n\\end{verbatim}");
  const m = doc("1. a\n\n   $$\n   x\n   - y\n   $$\n\n2. b"); eq(m.tex.split("\\begin{enumerate}").length, 2); has(m.tex, "\\[\nx\n- y\n\\]");
});
Deno.test("5: nested lists and paragraphs keep their order; a flush paragraph ends the list", () => {
  const r = doc("1. a\n\n   para\n\n   - k1\n   - k2\n\n   tail\n\n2. b\n\nout");
  eq(r.tex, "\\begin{enumerate}\n\\item a\n\npara\n\\begin{itemize}\n\\item k1\n\\item k2\n\\end{itemize}\n\ntail\n\\item b\n\\end{enumerate}\n\nout");
  eq(doc("- a\n\n\n- b").tex, "\\begin{itemize}\n\\item a\n\\item b\n\\end{itemize}");
});
Deno.test("5: warnings inside an item carry the source line", () => {
  const r = doc("1. a\n\n   text\n\n   b <u>x</u>\n2. c <i>y</i>");
  eq(r.warnings.map((w) => w.line), [5, 5, 6, 6]);
});
Deno.test("5: a list, code and paragraphs inside a quote", () => {
  eq(doc("> - a\n> - b").tex, "\\begin{quote}\n\\begin{itemize}\n\\item a\n\\item b\n\\end{itemize}\n\\end{quote}");
  eq(doc("> a\n>\n> b").tex, "\\begin{quote}\na\n\nb\n\\end{quote}");
});
Deno.test("a [ after \\item or \\\\ is text, not an option", () => {
  has(doc("- [ ] task\n- [x] done").tex, "\\item {}[ ] task\n\\item {}[x] done");
  has(doc("one  \n[two]").tex, "\\\\\n{}[two]");
  has(doc("| a |\n|---|\n| [x] |\n\nTable: C").tex, "\n{}[x] \\\\");
});

Deno.test("6: a setext heading may have several lines and an attribute", () => {
  has(doc("Long\ntitle\n=====\n\nBody").tex, "\\section{Long title}\n\nBody");
  has(doc("Sub {#sec:s}\n---\n").tex, "\\subsection{Sub}\\label{sec:s}");
  has(doc("para\n\n---\n\nx").tex, "\\rule");
});

Deno.test("8: only a bare fence closes a code block; an unclosed one is reported", () => {
  eq(doc("```\nsee:\n```js\nnot code\n```\n\nAfter").tex, "\\begin{verbatim}\nsee:\n```js\nnot code\n\\end{verbatim}\n\nAfter");
  eq(doc("```\na\n`````\n\nb").tex, "\\begin{verbatim}\na\n\\end{verbatim}\n\nb");
  const u = doc("x\n\n```\na\n\nb"); warned(u, "fence-unclosed"); eq(u.warnings[0].line, 3);
  warned(doc("$$\na\n\nb"), "math-unclosed");
  has(doc("::: {.x}\n```\n```js\n:::\n```\n:::\n\nq[^1]\n\n[^1]: n").tex, "\\footnote{");
});

Deno.test("9: ids and attributes that are not kept are reported", () => {
  const m = (r) => r.warnings.map((w) => w.message).join("|");
  has(m(doc("::: {#nte-x .callout-note}\nb\n:::")), "#nte-x");
  has(m(doc("::: {.callout-note .wide}\nb\n:::")), "wide");
  has(m(doc("::: {layout-ncol=2}\nb\n:::")), "layout-ncol");
  const r = doc("# Intro {#sec:i .unnumbered}\n\nx"); warned(r, "heading-unnumbered-label");
});

Deno.test("10: a div may name its class as a bare word", () => {
  const r = doc("::: callout-note\nBody\n:::"); eq(r.tex, "\\begin{quote}\n\\textbf{Note}\\par\nBody\n\\end{quote}"); eq(codes(r), []);
  eq(doc("::: {.callout-tip} :::\nB\n::::").tex, "\\begin{quote}\n\\textbf{Tip}\\par\nB\n\\end{quote}");
});

Deno.test("11: maths and code spans give no HTML, reference or shortcode warnings", () => {
  eq(codes(doc("$a<b>c$ and ``<div>`` and ``a ` <i>``")), []);
  eq(codes(doc("`@fig-x` and `{{< x >}}` and `[^1]`")), []);
});

Deno.test("12: front matter after blank lines, comments in values, a byte order mark", () => {
  const r = parseFrontMatter("\n\n---\ntitle: X # note\nauthor: \"A # B\" # c\n---\nBody");
  eq(r.meta, { title: "X", author: ["A # B"] }); eq(r.body, "Body"); eq(r.bodyStart, 6);
  eq(parseFrontMatter("\n---\nfoo: 1\n---\nx").warnings[0].line, 3);
  eq(parseFrontMatter("\uFEFF---\ntitle: X\n---\nB").meta, { title: "X" });
  eq(parseFrontMatter("---\ntitle: C# basics\n---\nB").meta, { title: "C# basics" });
  eq(parseFrontMatter("\n---\nJust a rule.\n---\nB").meta, {}); has(parseFrontMatter("\n---\nJust a rule.\n---\nB").body, "Just a rule.");
});

Deno.test("13: very deep nesting converts, with a warning, and fast", () => {
  const t0 = performance.now();
  for (const s of ["::: {.x}\n".repeat(3000) + "core", ">".repeat(5000) + " core", Array.from({ length: 800 }, (_, k) => " ".repeat(k * 2) + "- core").join("\n")]) { const r = doc(s); has(r.tex, "core"); warned(r, "too-deep"); }
  assert(performance.now() - t0 < 3000, "under 3 s");
});

Deno.test("14: an empty callout title falls back to the type name", () => {
  has(doc('::: {.callout-note title=""}\nx\n:::').tex, "\\textbf{Note}");
});

const math = (s) => { const r = doc(s); eq(codes(r), [], s); return r.tex; };
Deno.test("16: everyday maths is kept", () => {
  has(math("$$\n\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}\n$$ {#eq:a}"), "\\begin{equation}\\label{eq:a}\n\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}\n\\end{equation}");
  has(math("$A = \\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$"), "$A = \\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$");
  has(math("$50\\%$"), "$50\\%$");
  has(math("$$\nf = \\begin{cases} 1 & x \\\\[2pt] 0 & y \\end{cases}\n$$"), "\\\\[2pt]");
  has(math("$$\\begin{align*}\na &= b\n\\end{align*}$$"), "\\begin{aligned}\na &= b\n\\end{aligned}");
  has(math("$$\na\n\n= b\n$$"), "\\[\na\n= b\n\\]");
});
Deno.test("16: commands that read files or redefine LaTeX are still refused", () => {
  for (const s of ["\\input{x}", "\\@@input x", "\\makeatletter x", "\\UseName{input}{x}", "\\ExplSyntaxOn x", "\\begin{filecontents}x\\end{filecontents}", "\\begin{pmatrix}1", "\\end{pmatrix}\\begin{pmatrix}", "\\begin {document}", "\\begin{pmatrix}\\end{cases}",
    "\\write18{x}", "^^5cinput{x}", "a % b", "\\\\\\input{x}", "\\)\\input", "\\def\\a{b}", "\\csname input\\endcsname", "\\addtocontents{toc}{x}", "\\a}{", "x\\"]) {
    const r = doc(`$$\n${s}\n$$`); warned(r, "unsafe-math"); has(r.tex, "\\text{", s);
  }
  hasNot(doc("$$\n\\input{a}\n\nb\n$$").tex.replace(/^\\\[\n|\n\\\]$/g, ""), "\n\n");
});

Deno.test("17: a code block that ends its verbatim keeps blank lines and indentation, and is valid LaTeX", () => {
  const t = doc("```\n\nline one\n\n\\end{verbatim}\n    in  dent\n[x]\n```").tex;
  eq(t, "\\begin{flushleft}\\ttfamily\\small\n\\mbox{}\\\\\n\\mbox{}line~one\\\\\n\\mbox{}\\\\\n\\mbox{}\\textbackslash{}end\\{verbatim\\}\\\\\n\\mbox{}~~~~in~~dent\\\\\n\\mbox{}[x]\n\\end{flushleft}");
});

Deno.test("18: a refused figure keeps its place, caption and label", () => {
  const r = doc("![Run one](https://x.org/a.png){#fig:r}\n\nSee @fig:r."); warned(r, "unsafe-figure");
  eq(r.tex, "\\begin{figure}[H]\n\\centering\n\\fbox{figure}\n\\caption{Run one}\n\\label{fig:r}\n\\end{figure}\n\nSee Fig.~\\ref{fig:r}."); eq(r.figures, []);
  has(doc("![A](a{b}.png)\n![B](b.png)").tex, "\\fbox{figure}\n\\caption{A}");
});

Deno.test("19: a long paragraph keeps its formatting, and hostile runs stay fast", () => {
  const r = doc("Plain words here. ".repeat(900) + "$x$ and **b** [@k]"); eq(codes(r), []);
  has(r.tex, "$x$ and \\textbf{b} \\cite{k}"); eq([...r.cites], ["k"]);
  // growth, not wall time: twice the text may take about twice as long (best of two, with slack for a busy machine)
  const time = (t) => Math.min(...[0, 1].map(() => { const t0 = performance.now(); doc(t); return performance.now() - t0; }));
  const align = "\\begin{align}\n";
  for (const s of ["_a ", "[", "**a ", "*a ", "__a ", "`a ``", "$a ", "{{<", "[^", "^[", "![", "[a](", "<a ", "[@a", "[@a, ", "@a [", "<!-", "<!--", "\\begin{", "$\\begin{", "@a",
    "- ```\n", "- ````\n1. ```\n", "- $$\n", "> a\nb\n", "- a\nb\n", align, "[@abc;", "&a", "https://a.b/@"]) {
    const n = Math.floor(30000 / s.length), one = time(s.repeat(n)), two = time(s.repeat(2 * n));
    assert(two < 3 * one + 400, `${JSON.stringify(s)}: ${one.toFixed(0)} ms, then ${two.toFixed(0)} ms for twice the text`);
  }
  assert(time("[" + "@abc;".repeat(30)) < 400, "a citation list with no end");
});

// ---- the live critique's findings (C and its number) ----
Deno.test("C1, C6: a line or row that starts with [ or *, and a lone <br>, are safe after a line break", () => {
  has(doc("| a |\n|---|\n| 1 |\n| * z |\n\nTable: C").tex, "1 \\\\\n{}* z \\\\");
  has(doc("a\\\n[d]").tex, "a\\\\\n{}[d]"); has(doc("<br>").tex, "\\leavevmode\\newline{}"); has(doc("\\\nx").tex, "\\leavevmode\\\\\nx");
});
Deno.test("C4: an unclosed $$ takes only its line; text after the closing $$ is kept", () => {
  const r = doc("$$\na+b\n\ntext\n\n# H"); has(r.tex, "\\section{H}"); hasNot(r.tex, "\\["); warned(r, "math-unclosed");
  eq(doc("$$a$$ trailing words").tex, "\\[\na\n\\]\n\ntrailing words");
});
Deno.test("C7: lists and quotes nest no deeper than LaTeX allows", () => {
  const r = doc([0, 1, 2, 3, 4, 5].map((k) => `${" ".repeat(k * 2)}- l${k}`).join("\n")); warned(r, "list-too-deep");
  eq(r.tex.split("\\begin{itemize}").length - 1, 4); eq(r.tex.split("\\end{itemize}").length - 1, 4); has(r.tex, "\\item l5");
  const q = doc(">>>>>>>> q"); eq(q.tex.split("\\begin{quote}").length - 1, 6); warned(q, "list-too-deep");
  eq(codes(doc("- a\n  1. b\n     - c\n       1. d")), []);
});
Deno.test("C8, C9: table cells keep a | in code and maths; extra cells are kept and reported on their row", () => {
  const r = doc("Table: C\n\n| a | b |\n|---|---|\n| $|x|$ | `p|q` |\n| 1 | 2 | 3 more |"); has(r.tex, "$|x|$ & \\texttt{p\\textbar{}q} \\\\"); has(r.tex, "1 & 2 3 more \\\\");
  eq(r.warnings.map((w) => [w.code, w.line]), [["table-extra-cells", 6]]);
  has(doc("Table: C\n\n| a | b |\n|---|---|\n| x\\|y | 2 |").tex, "x\\textbar{}y & 2");
});
Deno.test("C10, C15: marker and control characters in the input are harmless", () => {
  const r = doc("a \uE000FN0\uE001 b\n\nx\u000Cy\u0000z"); has(r.tex, "FN0"); assert(!/[\x00-\x08\x0B-\x1F]/.test(r.tex));
});
Deno.test("C11: an ordered list keeps its start number", () => {
  eq(doc("5. five\n6. six").tex, "\\begin{enumerate}\n\\setcounter{enumi}{4}\n\\item five\n\\item six\n\\end{enumerate}");
  has(doc("1. a\n   3. b").tex, "\\setcounter{enumii}{2}");
});
Deno.test("C12, C13: bold italic and HTML entities", () => {
  eq(inline("***both*** x"), "\\textbf{\\emph{both}} x"); eq(inline("**a** *b* **c *d***"), "\\textbf{a} \\emph{b} \\textbf{c \\emph{d}}");
  eq(inline("a&nbsp;&amp;&lt;&#37;&#x25; AT&T; &zzz; `&amp;`"), "a~\\&\\textless{}\\%\\% AT\\&T; \\&zzz; \\texttt{\\&amp;}");
});
Deno.test("C14: reference links", () => {
  const r = doc("See [the text][1], [Site][] and [site].\n\n[1]: https://a.b/x \"T\"\n[site]: <https://s.t>\n\nEnd");
  eq(r.tex, "See \\href{https://a.b/x}{the text}, \\href{https://s.t}{Site} and \\href{https://s.t}{site}.\n\nEnd");
  has(doc("[note]: something to say").tex, "[note]: something to say"); has(doc("```\n[1]: https://a.b\n```\n\n[x][1]").tex, "[x][1]");
});
Deno.test("C16: Unicode in maths becomes commands", () => {
  const t = math("$α ≤ β²$ and $x_α^°$"); assert(!/[^\x00-\x7F]/.test(t), t); has(t, "\\alpha"); has(t, "_{\\ensuremath{\\alpha}}");
});
Deno.test("C17, C18: $$ inside a line, and a bare & in a formula", () => {
  eq(math("Text $$a+b$$ text"), "Text $\\displaystyle a+b$ text"); has(math("- $$\n  a\n  $$"), "\\[\na\n\\]");
  has(math("$$a &= b \\\\ c &= d$$"), "\\begin{aligned}\na &= b \\\\ c &= d\n\\end{aligned}"); hasNot(math("$a \\& b$"), "aligned");
});
Deno.test("a mark that runs over a line end is converted; other lines keep their own warning lines", () => {
  eq(doc("a **bold\ntext** b\nand [link\ntext](https://a.b) and $x +\ny$ end").tex, "a \\textbf{bold\ntext} b\nand \\href{https://a.b}{link\ntext} and $x +\ny$ end");
  eq(doc("**a\nb**\n<u>").warnings.map((w) => w.line), [3]);
});
Deno.test("nested divs are capped by their real depth", () => {
  const n = (k) => "::: {.x}\n".repeat(k) + "core **b**\n" + ":::\n".repeat(k);
  assert(!codes(doc(n(15))).includes("too-deep")); has(doc(n(15)).tex, "\\textbf{b}"); warned(doc(n(30)), "too-deep");
});
Deno.test("maths LaTeX would stop on is refused: \\left without \\right, rules and tags out of place", () => {
  for (const bad of ["\\left(", "x\\right)", "\\left(\\begin{matrix}1\\right)\\end{matrix}", "\\middle|", "\\hline", "\\tag{1}", "\\text{a & b}", "{a & b}"]) warned(doc(`$${bad}$`), "unsafe-math");
  for (const ok of ["\\left( \\frac{a}{b} \\middle| c \\right]", "\\left[\\begin{matrix}1 & 2\\end{matrix}\\right]", "\\begin{array}{c}1\\\\\\hline 2\\end{array}"]) eq(codes(doc(`$${ok}$`)), [], ok);
  eq(codes(doc("$$x \\tag{1}$$")), []); has(math("$a\\\\[1]$"), "\\\\{}[1]"); has(math("$a\\\\[2pt] b$"), "\\\\[2pt]");
});
Deno.test("mapped characters in a code block are declared for pdflatex; tree lines have a plain form", () => {
  eq(unicodeDecls(doc("```\n├─ α\n```").tex), ["\\DeclareUnicodeCharacter{251C}{+}", "\\DeclareUnicodeCharacter{2500}{-}", "\\DeclareUnicodeCharacter{03B1}{\\ensuremath{\\alpha}}"]);
  eq(unicodeDecls("é µ – “x” a"), []); eq(codes(doc("├── x ✓")), []);
});
Deno.test("C20, C21: @name in a bare URL or in link text is not a citation", () => {
  for (const t of ["https://x.com/@user", "https://a.b/?u=@user x", "github.com/@user", "[@blake](https://github.com/blake)"]) { const r = doc(t); hasNot(r.tex, "\\cite", t); eq([...r.cites], [], t); }
  has(doc("[@blake](https://a.b)").tex, "{@blake}"); eq(codes(doc("https://x.com/@5user")), []); has(doc("(@smith)").tex, "\\cite{smith}");
});
Deno.test("C22: unclosed fences in list items keep their items", () => {
  eq((doc("- ```\n- ```\n- x").tex.match(/\\item/g) ?? []).length, 3); has(doc("- ```\n  a\n  ```\n- b").tex, "\\begin{verbatim}\na\n\\end{verbatim}\n\\item b");
});
Deno.test("C23, C24: file, loop, conditional and output primitives are refused; \\iff is not", () => {
  for (const w of ["filedump", "filesize", "mdfivesum", "loop", "repeat", "iftrue", "if", "fi", "else", "begingroup", "par", "shipout", "message", "show", "showthe", "the", "global", "newcount", "halign", "cr"]) warned(doc(`$a \\${w} b$`), "unsafe-math");
  eq(codes(doc("$a \\iff b \\infty \\pi \\partial \\neg$")), []);
});
Deno.test("C25: amsmath displays written as LaTeX pass; other raw LaTeX is reported", () => {
  const r = doc("Text\n\\begin{align}\na &= b \\label{eq:x} \\\\\n\nc &≤ d\n\\end{align}\nMore, see @eq:x"); eq(codes(r), []);
  has(r.tex, "Text\n\n\\begin{align}\na &= b \\label{eq:x} \\\\\nc &\\ensuremath{\\leq} d\n\\end{align}\n\nMore, see (\\ref{eq:x})");
  for (const e of ["equation", "equation*", "gather", "multline", "align*"]) eq(doc(`\\begin{${e}} x \\end{${e}}`).tex, `\\begin{${e}}\nx\n\\end{${e}}`);
  has(doc("\\begin{alignat}{2} a &= b \\end{alignat}").tex, "\\begin{alignat}\n{2} a &= b\n\\end{alignat}");
  for (const bad of ["\\begin{align} \\input{x} \\end{align}", "\\begin{gather} a & b \\end{gather}", "\\begin{align} { \\end{align}", "\\begin{align} a \\end{equation} \\end{align}", "\\begin{equation} a % \\end{equation}"]) { const q = doc(bad); warned(q, "unsafe-math"); hasNot(q.tex, "\\begin{align}", bad); }
  for (const raw of ["\\begin{align} a", "\\textbf{x}", "see \\ref{a}", "\\begin{tabular}{c}"]) { const q = doc(raw); warned(q, "raw-latex"); has(q.tex, "\\textbackslash{}"); }
  eq(codes(doc("C:\\Users\\me and `\\foo{x}` and $\\frac{1}{2}$ and \\{x\\}")), []);
});
Deno.test("C26: a line without its mark continues the item or quote before it", () => {
  eq(doc("- a\ncontinued\n- b").tex, "\\begin{itemize}\n\\item a continued\n\\item b\n\\end{itemize}");
  eq(doc("> a\nb\n\nc").tex, "\\begin{quote}\na\nb\n\\end{quote}\n\nc");
  has(doc("> ```\n> x\n> ```\nb").tex, "\\end{quote}\n\nb"); has(doc("> # H\nb").tex, "\\end{quote}\n\nb"); has(doc("- a\n\nb").tex, "\\end{itemize}\n\nb"); has(doc("- a\n# H").tex, "\\section{H}");
});
Deno.test("C27: a run over the length bound is reported", () => {
  const w = "word ".repeat(700).trim(); warned(doc(`**${w}**`), "mark-too-long"); warned(doc(`$${w}$`), "mark-too-long"); warned(doc(`**${w.replaceAll("word word", "word\nword")}**`), "mark-too-long");
  eq(codes(doc(`${w} **a** $x$ costs $5 ${w} or $6`)), []);
});
Deno.test("C28: key lists mixed with a prefix or locator", () => {
  eq(inline("[@a, @b; see @c]"), "\\cite{a,b}, see \\cite{c}"); eq(inline("[see @a, @b, p. 5]"), "see \\cite{a}, \\cite[p. 5]{b}"); eq(inline("[see @a, @b]"), "see \\cite{a}, \\cite{b}");
});
Deno.test("C29: entities inside maths are read before the alignment rule", () => {
  eq(math("$a&lt;b$"), "$a<b$"); warned(doc("$a &#37; b$"), "unsafe-math"); warned(doc("$&#92;input{x}$"), "unsafe-math"); has(math("$$a &amp;= b$$"), "aligned");
});
Deno.test("C30: zero-width characters go; more symbols are mapped", () => {
  eq(doc("a\u200Bb\u2060c\uFEFFd\u00ADe").tex, "abcde");
  const r = doc("f′ x″ • a‑b €5 ™ √ ∅ ⊂ ∪ ≡ x₂ 10⁻⁶ § ½"); eq(codes(r), []); assert(!/[^\x00-\x7F]/.test(r.tex), r.tex); assert(!/[^\x00-\x7F]/.test(math("$f′ + x₂ • √$")));
});
Deno.test("maths: # is a sign, \\label needs a display, \\\\ stays out of table cells", () => {
  eq(math("$a # b \\# c$"), "$a \\# b \\# c$"); warned(doc("$\\label{a}$"), "unsafe-math");
  eq(doc("$$x \\label{eq:e}$$").tex, "\\begin{equation}\\label{eq:e}\nx\n\\end{equation}"); warned(doc("$$x \\label{a}$$ {#eq:b}"), "unsafe-math");
  for (const bad of ["$x^$", "$5_$ x", "${a^}$", "$a^^b$"]) warned(doc(bad), "unsafe-math"); eq(codes(doc("$a\\_$ $\\text{a\\_}$ $x^{2}_1$")), []);
  warned(doc("| a |\n|---|\n| $a \\\\ b$ |\n\nTable: C"), "unsafe-math"); eq(codes(doc("| a |\n|---|\n| $\\begin{matrix}1\\\\2\\end{matrix}$ |\n\nTable: C")), []);
});
