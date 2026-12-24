// Figure defects found in the LAMP review (docs/inbox/lamp_review.md): parentheses and spaces in image paths, pandoc attributes
// leaking into text, caption= and alt= supplying captions, and width=33% sizing the subfigure of an adjacent group.
import { mdToLatex } from "../src/markdown.js";
const codes = (r) => r.warnings.map((w) => w.code);
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const lacks = (s, part, m = "") => assert(!s.includes(part), `${m} did not expect ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const count = (s, part) => s.split(part).length - 1;

Deno.test("image path with parentheses is one figure, attributes do not leak into text", () => {
  const r = mdToLatex("![Top view](iCloud%20Photos%20(1)/iCloud%20Photos/IMG_3556.JPEG){fig-align=\"center\" width=\"33%\"}");
  eq(count(r.tex, "\\begin{figure}"), 1, "one figure");
  has(r.tex, "\\includegraphics[width=0.33\\linewidth]{iCloud Photos (1)/iCloud Photos/IMG_3556.JPEG}");
  has(r.tex, "\\caption{Top view}");
  lacks(r.tex, "fig-align", "no attribute text");
  eq(codes(r).includes("inline-image"), false, "not dropped as inline");
});

Deno.test("image path with raw spaces and parentheses (no %20) is one figure", () => {
  const r = mdToLatex("![S1 continuity measurement](iCloud Photos (1)/iCloud Photos/IMG_3565.JPEG){alt=\"S1 continuity measurement\" fig-align=\"center\" width=\"33%\"}");
  eq(count(r.tex, "\\begin{figure}"), 1, "one figure");
  has(r.tex, "{iCloud Photos (1)/iCloud Photos/IMG_3565.JPEG}");
  has(r.tex, "\\caption{S1 continuity measurement}");
  lacks(r.tex, "alt=", "alt attribute not in text");
  lacks(r.tex, "{alt", "alt attribute not in text");
});

Deno.test("caption= attribute supplies the caption when the image text is empty; no figure-no-caption", () => {
  const r = mdToLatex("![](iCloud Photos (1)/iCloud Photos/IMG_3561.JPEG){caption=\"S1 Terminal Connections\" fig-align=\"center\" width=\"33%\"}");
  has(r.tex, "\\caption{S1 Terminal Connections}");
  lacks(r.tex, "caption=", "no attribute text");
  assert(!codes(r).includes("figure-no-caption"), "caption supplied");
});

Deno.test("alt= attribute supplies the caption when no caption is given", () => {
  const r = mdToLatex("![](a.png){alt=\"From alt\"}");
  has(r.tex, "\\caption{From alt}");
  assert(!codes(r).includes("figure-no-caption"), "alt supplied");
});

Deno.test("the image's own text wins over caption= and alt=", () => {
  const r = mdToLatex("![Own](a.png){caption=\"Other\" alt=\"Third\"}");
  has(r.tex, "\\caption{Own}"); lacks(r.tex, "Other");
});

Deno.test("size= is still reported as ignored, not leaked", () => {
  const r = mdToLatex("![A](a.png){size=\"33%\" width=\"33%\"}");
  assert(codes(r).includes("image-attr-ignored"), "size reported");
  lacks(r.tex, "size=");
});

Deno.test("adjacent group: width=33% sizes each subfigure, the image fills it", () => {
  const r = mdToLatex("![A](a.png){width=\"33%\"}\n![B](b.png){width=\"33%\"}\n![C](c.png){width=\"33%\"}");
  eq(count(r.tex, "\\begin{figure}"), 1, "one figure");
  eq([...r.tex.matchAll(/\\begin\{subfigure\}\[b\]\{([^}]*)\}/g)].map((m) => m[1]), ["0.33\\linewidth", "0.33\\linewidth", "0.33\\linewidth"], "subfigure widths");
  eq(count(r.tex, "\\includegraphics[width=\\linewidth]"), 3, "images fill subfigures");
});

Deno.test("adjacent group without width keeps the thirds layout", () => {
  const r = mdToLatex("![A](a.png)\n![B](b.png)\n![C](c.png)");
  eq([...r.tex.matchAll(/\\begin\{subfigure\}\[b\]\{([^}]*)\}/g)].map((m) => m[1]), ["0.32\\linewidth", "0.32\\linewidth", "0.32\\linewidth"]);
});

Deno.test("a div's id and attributes are reported, not silently dropped", () => {
  const r = mdToLatex("::: {#control align=\"center\"}\n| A |\n|---|\n| 1 |\n:::");
  assert(codes(r).includes("div-class-ignored"), "div attribute reported");
  has(r.tex, "\\begin{tabularx}");
});
