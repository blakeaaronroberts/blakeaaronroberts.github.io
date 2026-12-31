// S2b: editing without typing syntax. Pure functions of src/author.js, plus the small changes around them.
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck, exportHtml } from "../src/deck.js";
import { applyEdit, captionOf, insertFigure } from "../src/insert.js";
import { changeStyle, blockInfo, styleOf, STYLES } from "../src/blocks.js";
import { setImageBox, imageBoxAt } from "../src/imagebox.js";
import * as A from "../src/author.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const same = (a, b) => assert(a === b, `${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const lecture = Deno.readTextFileSync(new URL("../src/lecture-theme.css", import.meta.url)), suite = Deno.readTextFileSync(new URL("../src/marp-theme.css", import.meta.url));

Deno.test("front matter is read and written: theme, paginate, footer, math", () => {
  let md = "# A\n";
  md = applyEdit(md, A.setFront(md, "paginate", "true"));
  same(md, "---\npaginate: true\n---\n\n# A\n");
  md = applyEdit(md, A.setFront(md, "footer", 'ECE "1": x'));
  same(A.frontValue(md, "footer"), 'ECE "1": x');
  md = applyEdit(md, A.setFront(md, "paginate", null));
  same(A.frontValue(md, "paginate"), "");
  md = applyEdit(md, A.setFront(md, "footer", ""));
  assert(!/footer/.test(md), md);
  same(A.frontValue("---\ntheme: lecture\nmath: mathjax\n---\n", "math"), "mathjax");
});

Deno.test("block styles include table title, figure caption and code title", () => {
  for (const s of ["h4", "h5", "h6"]) assert(STYLES.includes(s), s);
  const md = "Words\n", b = blockInfo(md, { start: 0, end: 1, kind: "paragraph" });
  const out = changeStyle(md, b, "h5");
  same(out, "##### Words\n");
  same(styleOf(out, blockInfo(out, { start: 0, end: 1, kind: "heading" })), "h5");
});

Deno.test("a class-layout deck captions a figure with the heading, others with a numbered paragraph", () => {
  const ref = { source: "full-adder", show: { view: "circuit" } };
  const plain = "# A\n", cls = "<!-- _class: split -->\n# A\n";
  assert(applyEdit(plain, insertFigure(plain, 2, ref, { caption: true })).includes("Fig. 1. Circuit, full-adder."), "plain");
  const out = applyEdit(cls, insertFigure(cls, cls.length - 1, ref, { caption: true }));
  assert(out.includes("\n##### Circuit, full-adder.") && !out.includes("Fig. 1"), out);
  assert(applyEdit("---\ntheme: lecture\n---\n\n# A\n", insertFigure("---\ntheme: lecture\n---\n\n# A\n", 25, ref, { caption: true })).includes("##### "), "theme");
  same(captionOf(ref, 1, true), "##### Circuit, full-adder.");
});

Deno.test("two columns, (a)/(b) pair, code, boxed answer", () => {
  assert(A.columns("L", "R") === "<div>\n\nL\n\n</div>\n<div>\n\nR\n\n</div>", "columns");
  const p = A.pair({ a: "a.svg", b: "b.png", caption: "Adder" });
  assert(p.includes("![w:510 a](a.svg)\n(a)") && p.includes("![w:510 b](b.png)\n(b)") && p.includes("##### Adder"), p);
  same(A.codeBlock({ lang: "c", title: "Add", code: "x = 1;\n" }), "###### Add\n\n```c\nx = 1;\n```");
  assert(A.codeBlock({ lang: "c", code: "```\nx" }).startsWith("````c\n"), "fence longer than content");
  same(A.boxed("$x = 1$"), "$$\n\\boxed{x = 1}\n$$");
});

Deno.test("tables are written and read back, pipes escaped", () => {
  const rows = [["A", "B|c"], ["0", "1"]], md = A.writeTable({ title: "T", rows });
  same(md, "#### T\n\n| A | B\\|c |\n| --- | --- |\n| 0 | 1 |");
  const deck = `# S\n\n${md}\n\ntext\n`, t = A.tableAt(deck, 0);
  same(JSON.stringify(t.rows), JSON.stringify(rows));
  same(t.title, "T");
  same(applyEdit(deck, { from: t.from, to: t.to, insert: A.writeTable({ title: t.title, rows: t.rows }) }), deck);
  same(A.tableAt("# S\n", 0), null);
});

Deno.test("bullets switch between all at once and one at a time on the caret's slide only", () => {
  const md = "- a\n  - b\n\n---\n\n- c\n";
  const on = applyEdit(md, A.toggleReveal(md, 0));
  same(on, "* a\n  * b\n\n---\n\n- c\n");
  same(applyEdit(on, A.toggleReveal(on, 0)), md);
});

Deno.test("an exported deck reveals one-at-a-time bullets", () => {
  const { html, css } = createDeck(Marp, suite, [lecture]).render("* a\n* b\n");
  assert(/data-marpit-fragment/.test(html), "fragments marked");
  const out = exportHtml({ html, css });
  assert(out.includes("(document, undefined, true)") && out.includes("data-fragment-hidden"), "export reveals");
});

Deno.test("picture width: reference-style images too", () => {
  const md = "![w:536 Full adder][fig-adder]\n";
  same(imageBoxAt(md, 0, md.length).w, 536);
  same(setImageBox(md, 0, md.length, { w: 300 }), "![w:300 Full adder][fig-adder]\n");
  same(setImageBox(md, 0, md.length, { w: null }), "![Full adder][fig-adder]\n");
});
