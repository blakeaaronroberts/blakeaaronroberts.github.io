// A Quarto fenced div that holds only images is one multi-figure: the div id is the label, each image's alt text its subcaption.
import { mdToLatex } from "../src/markdown.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const count = (s, part) => s.split(part).length - 1;
const codes = (r) => r.warnings.map((w) => w.code);
const div = (id, body, extra = "") => `::: {#${id}}\n${body}\n${extra}:::`;
const imgs = (n) => Array.from({ length: n }, (_, k) => `![${String.fromCharCode(65 + k)}](${String.fromCharCode(97 + k)}.png)`).join("\n");

Deno.test("div with 2 images: one figure, two subfigures, alt text as subcaptions", () => {
  const r = mdToLatex(div("fig:x", imgs(2)));
  eq(count(r.tex, "\\begin{figure}"), 1, "one figure env");
  eq(count(r.tex, "\\begin{subfigure}"), 2, "two subfigures");
  has(r.tex, "\\caption{A}"); has(r.tex, "\\caption{B}");
  eq(count(r.tex, "\\includegraphics"), 2, "two includegraphics");
});

Deno.test("div with 3 images: one row of thirds", () => {
  const r = mdToLatex(div("fig:x", imgs(3)));
  eq(count(r.tex, "\\begin{figure}"), 1, "one figure env");
  eq(count(r.tex, "\\begin{subfigure}[b]{0.32\\linewidth}"), 3, "three thirds");
});

Deno.test("div with 4 images: max 3 per row, so 2+2", () => {
  const r = mdToLatex(div("fig:x", imgs(4)));
  eq(count(r.tex, "\\begin{subfigure}"), 4, "four subfigures");
  eq(count(r.tex, "\\par\\smallskip"), 1, "two rows");
  eq(count(r.tex, "{0.48\\linewidth}"), 4, "halves");
});

Deno.test("div id becomes the figure label; @fig ref resolves to it", () => {
  const r = mdToLatex(`${div("fig:x", imgs(2))}\n\nSee @fig:x.`);
  eq(count(r.tex, "\\label{fig:x}"), 1, "one label, the div id");
  has(r.tex, "Fig.~\\ref{fig:x}");
  eq(r.figures.map((f) => f.label), ["fig:x", "fig:x"], "files report the div label");
});

Deno.test("div id without fig: prefix is still labelled fig:", () => {
  const r = mdToLatex(div("pair", imgs(2)));
  has(r.tex, "\\label{fig:pair}");
});

Deno.test("shared caption line inside the div after the images", () => {
  let r = mdToLatex(div("fig:x", imgs(2), "Figure: Both views.\n"));
  has(r.tex, "\\caption{Both views.}");
  assert(!r.tex.includes("Figure: Both"), "line not kept as paragraph");
  r = mdToLatex(div("fig:x", imgs(2), "Caption: Two plots.\n"));
  has(r.tex, "\\caption{Two plots.}");
});

Deno.test("blank lines between images in the div do not split the figure", () => {
  const r = mdToLatex(div("fig:x", "![A](a.png)\n\n![B](b.png)\n\n![C](c.png)"));
  eq(count(r.tex, "\\begin{figure}"), 1, "one figure env");
  eq(count(r.tex, "\\begin{subfigure}"), 3, "three subfigures");
});

Deno.test("missing alt text in the div: subfigure without caption, warned", () => {
  const r = mdToLatex(div("fig:x", "![](a.png)\n![B](b.png)"));
  eq(count(r.tex, "\\begin{subfigure}"), 2);
  eq(count(r.tex, "\\caption{B}"), 1, "only the given subcaption");
  assert(codes(r).includes("figure-no-caption"), "warned");
});

Deno.test("div with other content keeps the old behaviour: no div label, no div multi-figure", () => {
  const r = mdToLatex(div("fig:x", `Some text.\n\n${imgs(2)}`));
  assert(!r.tex.includes("\\label{fig:x}"), "div id not used as label");
  has(r.tex, "Some text.");
  assert(!r.figures.some((f) => f.label === "fig:x"), "no figure labelled by the div");
});

Deno.test("div with images and a non-image line after them is not a multi-figure", () => {
  const r = mdToLatex(div("fig:x", `${imgs(2)}\nFree text here.`));
  assert(!r.tex.includes("\\label{fig:x}"), "div id not used as label");
  has(r.tex, "Free text here.");
});

Deno.test("one-image div is a normal figure labelled by the div id", () => {
  const r = mdToLatex(div("fig:solo", "![Cap](a.png){width=\"5cm\"}"));
  assert(!r.tex.includes("subfigure"), "no subfigure");
  has(r.tex, "\\includegraphics[width=5cm]{a.png}\n\\caption{Cap}\n\\label{fig:solo}");
});

Deno.test("a div of images without an id labels auto; a callout div is unchanged", () => {
  const r = mdToLatex(`::: {.note}\n${imgs(2)}\n:::`);
  eq(count(r.tex, "\\begin{subfigure}"), 2, "still multi-figure");
  has(r.tex, "\\label{fig:s-1}");
  const c = mdToLatex(`::: {.callout-note}\n${imgs(2)}\n:::`);
  has(c.tex, "\\begin{quote}", "callout still a quote");
  eq(count(c.tex, "\\begin{figure}"), 1, "callout's adjacent images are one figure, as before");
});
