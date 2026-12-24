// A figure's caption follows its fig-align: left = \raggedright, right = \raggedleft, centre (default, unknown) = \centering as before.
import { mdToLatex } from "../src/markdown.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const lacks = (s, part, m = "") => assert(!s.includes(part), `${m} did not expect ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const count = (s, part) => s.split(part).length - 1;
const figs = (tex) => tex.match(/\\begin\{figure\}\[H\][\s\S]*?\\end\{figure\}/g) ?? [];
const subs = (tex) => tex.match(/\\begin\{subfigure\}[\s\S]*?\\end\{subfigure\}/g) ?? [];

Deno.test("fig-align=left: figure and caption left-aligned", () => {
  const f = figs(mdToLatex('![A](a.png){fig-align="left"}').tex);
  eq(f.length, 1, "one figure");
  has(f[0], "\\raggedright", "figure raggedright");
  lacks(f[0], "\\centering", "no centering");
  has(f[0], "\\captionsetup{justification=raggedright,singlelinecheck=false}", "caption raggedright");
});

Deno.test("fig-align=right: figure and caption right-aligned", () => {
  const f = figs(mdToLatex('![A](a.png){fig-align="right"}').tex);
  has(f[0], "\\raggedleft", "figure raggedleft");
  lacks(f[0], "\\centering", "no centering");
  has(f[0], "\\captionsetup{justification=raggedleft,singlelinecheck=false}", "caption raggedleft");
});

Deno.test("fig-align=center: centred as before, no caption override", () => {
  const f = figs(mdToLatex('![A](a.png){fig-align="center"}').tex);
  has(f[0], "\\centering", "centred");
  lacks(f[0], "\\captionsetup", "no caption override");
  lacks(f[0], "\\raggedright", "not left");
});

Deno.test("default (no fig-align) is centred", () => {
  const f = figs(mdToLatex("![A](a.png)").tex);
  has(f[0], "\\centering", "centred");
  lacks(f[0], "\\captionsetup", "no caption override");
});

Deno.test("unknown fig-align value is centred", () => {
  const f = figs(mdToLatex('![A](a.png){fig-align="justify"}').tex);
  has(f[0], "\\centering", "centred");
  lacks(f[0], "\\captionsetup", "no caption override");
  lacks(f[0], "\\raggedright", "not left");
  lacks(f[0], "\\raggedleft", "not right");
});

Deno.test("subfigure group: each subcaption follows its own image; shared caption follows the first", () => {
  const r = mdToLatex('![A](a.png){fig-align="left"}\n![B](b.png){fig-align="right"}\nFigure: Shared.').tex;
  eq(count(r, "\\begin{figure}[H]"), 1, "one figure");
  const s = subs(r);
  eq(s.length, 2, "two subfigures");
  has(s[0], "\\raggedright", "sub A left");
  has(s[0], "justification=raggedright", "sub A caption left");
  has(s[1], "\\raggedleft", "sub B right");
  has(s[1], "justification=raggedleft", "sub B caption right");
  const outer = figs(r)[0].replace(/\\begin\{subfigure\}[\s\S]*?\\end\{subfigure\}/g, "");
  has(outer, "\\raggedright", "shared caption follows first image (left)");
  has(outer, "\\caption{Shared.}", "shared caption text");
  lacks(outer, "raggedleft", "shared caption not right");
});

Deno.test("subfigure group with default images stays centred", () => {
  const r = mdToLatex("![A](a.png)\n![B](b.png)\nFigure: Shared.").tex;
  const s = subs(r);
  eq(s.length, 2, "two subfigures");
  for (const x of s) { has(x, "\\centering", "sub centred"); lacks(x, "\\captionsetup", "no override"); }
  lacks(figs(r)[0], "\\captionsetup", "outer no override");
});
