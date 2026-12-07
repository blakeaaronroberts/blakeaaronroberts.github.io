// EX1: what a logic output exports. A tiny stand-in DOM, so these run without a browser.
import { blocksOf, blocksLatex, blocksMarkdown, blocksSvg, texOfText } from "../../src/logic/blocks.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const has = (s, part) => assert(s.includes(part), `missing ${JSON.stringify(part)} in:\n${s}`);

const text = (s) => ({ nodeType: 3, textContent: s });
const h = (tag, attrs = {}, ...kids) => ({
  nodeType: 1, tagName: tag.toUpperCase(), childNodes: kids.map((k) => (typeof k === "string" ? text(k) : k)),
  getAttribute: (k) => attrs[k] ?? null, hasAttribute: (k) => k in attrs,
});

const twoRow = h("table", {},
  h("thead", {},
    h("tr", {}, h("th", { rowspan: "2" }, "#"), h("th", { colspan: "2" }, "Inputs"), h("th", {}, "Outputs")),
    h("tr", {}, h("th", {}, "A"), h("th", {}, "B"), h("th", {}, "F"))),
  h("tbody", {}, h("tr", {}, h("td", {}, "0"), h("td", {}, "0"), h("td", {}, "1"), h("td", {}, "1"))));

Deno.test("a two-row header keeps every column in place", () => {
  const b = blocksOf(twoRow);
  has(blocksMarkdown(b), "| # | Inputs: A | Inputs: B | Outputs: F |\n| --- | --- | --- | --- |\n| 0 | 0 | 1 | 1 |");
  const tex = blocksLatex(b);
  has(tex, "\\begin{tabular}{llll}");
  has(tex, "\\# & \\multicolumn{2}{c}{Inputs} & Outputs \\\\\n & A & B & F \\\\");
  const svg = blocksSvg(b);
  const x = (label) => Number(new RegExp(`<text x="([\\d.]+)"[^>]*>${label}</text>`).exec(svg)?.[1]);
  assert(x("A") > x("#") && x("F") === x("Outputs"), svg);
});

Deno.test("exponents and base subscripts become TeX maths", () => {
  assert(texOfText("2D₁₆ = 101101₂") === "$\\mathrm{2D}_{16} = 101101_{2}$", texOfText("2D₁₆ = 101101₂"));
  assert(texOfText("field 0 stands for 2^-126, and") === "field 0 stands for $2^{-126}$, and", texOfText("field 0 stands for 2^-126, and"));
  assert(texOfText("45 ÷ 2") === "$45 \\div 2$", texOfText("45 ÷ 2"));
  assert(texOfText("0.0̅1̅") === "$0.\\overline{01}$", texOfText("0.0̅1̅"));
  assert(texOfText("A value is a word") === "A value is a word", texOfText("A value is a word"));
});

Deno.test("typeset maths is exported from its TeX source, untypeset maths from its delimiters", () => {
  const typeset = h("mjx-container", {}, "161");
  const node = h("p", {}, h("span", {}, typeset), " + ", h("span", {}, "\\(1\\cdot 16^{0}\\)"));
  const b = blocksOf(node, new Map([[typeset, { tex: "2\\cdot 16^{1}", display: false }]]));
  for (const out of [blocksLatex(b), blocksMarkdown(b)]) has(out, "$2\\cdot 16^{1} + 1\\cdot 16^{0}$");
  const svg = blocksSvg(b);
  has(svg, 'baseline-shift="super"');
  assert(!svg.includes(">161<"), svg);
});

Deno.test("every part of an output is exported, controls and closed folds are not", () => {
  const node = h("section", {},
    h("h3", {}, "Steps"), twoRow, h("p", {}, "\\(F = A\\)"), twoRow, h("p", {}, "\\(G = B\\)"),
    h("div", { class: "an-bar" }, h("button", {}, "Copy LaTeX")),
    h("details", {}, h("summary", {}, "Folded"), h("p", {}, "secret")));
  const b = blocksOf(node);
  const md = blocksMarkdown(b), tex = blocksLatex(b);
  assert(tex.split("\\begin{tabular}").length === 3, tex);
  assert(md.split("| --- |").length >= 3, md);
  for (const out of [md, tex]) { has(out, "F = A"); has(out, "G = B"); assert(!/Copy|secret|Folded/.test(out), out); }
  has(md, "### Steps");
});
