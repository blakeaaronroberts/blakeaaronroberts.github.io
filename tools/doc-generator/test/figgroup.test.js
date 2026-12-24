// Consecutive image lines form one figure with subfigures (subcaption). Images separated ONLY by blank lines join the same group;
// any other non-blank, non-image line (a paragraph, heading, list, code) breaks it.
import { mdToLatex } from "../src/markdown.js";
const codes = (r) => r.warnings.map((w) => w.code);
const warned = (r, code, m = "") => assert(codes(r).includes(code), `${m} expected warning ${code}, got ${JSON.stringify(codes(r))}`);
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const count = (s, part) => s.split(part).length - 1;
const imgs = (n, withCap = true) => Array.from({ length: n }, (_, k) => `![${withCap ? String.fromCharCode(65 + k) : ""}](${String.fromCharCode(97 + k)}.png)`).join("\n");

Deno.test("one figure env per run of images; blank lines alone do not split figures", () => {
  eq(count(mdToLatex(imgs(3)).tex, "\\begin{figure}"), 1, "3 adjacent = 1 figure");
  eq(count(mdToLatex(`${imgs(2)}\n\n${imgs(1)}`).tex, "\\begin{figure}"), 1, "2 adjacent + blank + 1 = 1 figure, 3 subfigures");
  eq(count(mdToLatex("![A](a.png)\n\n![B](b.png)").tex, "\\begin{figure}"), 1, "blank-separated = 1 figure");
});

Deno.test("3 images separated by blank lines = one 3-subfigure figure", () => {
  const r = mdToLatex("![A](a.png)\n\n![B](b.png)\n\n![C](c.png)");
  eq(count(r.tex, "\\begin{figure}"), 1, "one figure");
  eq(count(r.tex, "\\begin{subfigure}"), 3, "3 subfigures");
  has(r.tex, "\\caption{A}"); has(r.tex, "\\caption{B}"); has(r.tex, "\\caption{C}");
  eq(count(r.tex, "\\includegraphics"), 3, "3 includegraphics");
});

Deno.test("blank-separated images with a paragraph between = separate figures", () => {
  const r = mdToLatex("![A](a.png)\n\nSome text between.\n\n![B](b.png)");
  eq(count(r.tex, "\\begin{figure}"), 2, "2 figures");
  eq(count(r.tex, "\\begin{subfigure}"), 0, "no subfigures");
  has(r.tex, "Some text between.");
});

Deno.test("a caption line after the last image of a blank-separated group works", () => {
  const r = mdToLatex("![A](a.png)\n\n![B](b.png)\nFigure: Both, spaced.");
  eq(count(r.tex, "\\begin{figure}"), 1, "one figure");
  has(r.tex, "\\caption{Both, spaced.}");
  assert(!r.tex.includes("Figure: Both"), "caption line not kept as paragraph");
});

Deno.test("subfigures: one subfigure per image, captions (a) (b) (c) via subcaption", () => {
  const r = mdToLatex(imgs(3));
  eq(count(r.tex, "\\begin{subfigure}"), 3, "3 subfigures");
  has(r.tex, "\\caption{A}"); has(r.tex, "\\caption{B}"); has(r.tex, "\\caption{C}");
  eq(count(r.tex, "\\includegraphics"), 3, "3 includegraphics");
  has(r.tex, "\\begin{figure}[H]");
  assert(!/\\begin\{figure\}\[(?!H\])/.test(r.tex), "non-floating [H] only");
});

Deno.test("layout: 2 = halves, 3 = thirds, 4 = 2+2, 5 = 3+2, 6 = 3+3, 7 = 3+2+2", () => {
  const widths = (n) => [...mdToLatex(imgs(n)).tex.matchAll(/\\begin\{subfigure\}\[b\]\{([\d.]+)\\linewidth\}/g)].map((m) => m[1]);
  eq(widths(2), ["0.48", "0.48"], "2");
  eq(widths(3), ["0.32", "0.32", "0.32"], "3");
  eq(widths(4), ["0.48", "0.48", "0.48", "0.48"], "4");
  eq(widths(5), ["0.32", "0.32", "0.32", "0.48", "0.48"], "5 widths are per row");
  eq(widths(6), Array(6).fill("0.32"), "6");
  eq(widths(7).length, 7, "7");
  const rows = (n) => mdToLatex(imgs(n)).tex.split("\\par\\smallskip").length;
  eq(rows(5), 2, "5 wraps to 2 rows");
  eq(rows(7), 3, "7 wraps to 3 rows");
});

Deno.test("shared caption: the line right after the last image, Figure: or Caption:", () => {
  let r = mdToLatex(`${imgs(2)}\nFigure: Both views.`);
  has(r.tex, "\\caption{Both views.}"); assert(!r.tex.includes("Figure: Both"), "line not kept as paragraph");
  r = mdToLatex(`${imgs(2)}\nCaption: Two plots.`);
  has(r.tex, "\\caption{Two plots.}");
  r = mdToLatex(`${imgs(2)}\n\nFigure: not shared`);
  assert(!r.tex.includes("\\caption{not shared}"), "a blank line ends the group, the caption is not shared");
  has(r.tex, "Figure: not shared");
});

Deno.test("missing captions: no subcaption, warning per image; group caption empty is warned", () => {
  const r = mdToLatex("![](a.png)\n![B](b.png)");
  eq(count(r.tex, "\\begin{subfigure}"), 2);
  eq(count(r.tex, "\\caption{B}"), 1, "only the given subcaption");
  warned(r, "figure-no-caption");
  const g = mdToLatex("![A](a.png)\n![B](b.png)");
  assert(!codes(g).includes("figure-no-caption"), "no shared caption is valid");
  has(g.tex, "\\caption{}\n\\label{fig:s-1}");
});

Deno.test("one label per group: first image id names it; @fig refs to it work; per-image ids warned", () => {
  const r = mdToLatex("![A](a.png)\n![B](b.png){#fig:b}\n\nSee @fig:b.");
  has(r.tex, "\\label{fig:b}"); has(r.tex, "Fig.~\\ref{fig:b}");
  eq(count(r.tex, "\\label{fig:b}"), 1, "one label");
  const m = mdToLatex("![A](a.png){#fig:g}\n![B](b.png){#fig:h}\n\nSee @fig:g.");
  eq(count(m.tex, "\\label{"), 1, "only the group label");
  has(m.tex, "\\label{fig:g}");
  eq(m.figures.map((f) => f.label), ["fig:g", "fig:g"], "every file reports the group label");
  warned(m, "image-attr-ignored");
});

Deno.test("auto labels count groups, not images", () => {
  const r = mdToLatex(`${imgs(2)}\n\nText splits.\n\n![C](c.png)`, { prefix: "s" });
  has(r.tex, "\\label{fig:s-1}"); has(r.tex, "\\label{fig:s-2}");
});

Deno.test("a single image is unchanged: no subfigure, width as before", () => {
  const r = mdToLatex('![Cap](a.png){#fig:x width="5cm"}\n');
  assert(!r.tex.includes("subfigure"), "no subfigure");
  has(r.tex, "\\includegraphics[width=5cm]{a.png}\n\\caption{Cap}\n\\label{fig:x}");
});

Deno.test("unsafe path in a group is replaced by a box and reported, the rest stay", () => {
  const r = mdToLatex("![A](/etc/a.png)\n![B](b.png)");
  warned(r, "unsafe-figure");
  has(r.tex, "\\fbox{figure}"); has(r.tex, "{b.png}");
});

import * as M from "../src/model.js";
import { presetById } from "../src/outline.js";
Deno.test("subfigures: the Documentation Generator preamble loads subcaption", () => {
  const r = M.compile(M.newDoc(presetById("system-doc")), {});
  has(r.tex, "\\usepackage{subcaption}");
});
