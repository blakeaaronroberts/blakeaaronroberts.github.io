// Caption alignment in every document class: the body emits \raggedright / \raggedleft per fig-align, and subcaption
// (which loads caption) is in every preamble so \captionsetup works in IEEEtran, article and corporate.
import { CLASSES, toDocument } from "../src/convert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)}`);
const md = (body) => `---\ntitle: Align\n---\n\n${body}\n`;

for (const cls of CLASSES) {
  Deno.test(`${cls}: fig-align=left gives a left-aligned figure and caption`, () => {
    const r = toDocument(md('![A](a.png){fig-align="left"}'), { cls });
    has(r.tex, "\\raggedright", cls);
    has(r.tex, "\\captionsetup{justification=raggedright,singlelinecheck=false}", cls);
  });

  Deno.test(`${cls}: fig-align=right gives a right-aligned figure and caption`, () => {
    const r = toDocument(md('![A](a.png){fig-align="right"}'), { cls });
    has(r.tex, "\\raggedleft", cls);
    has(r.tex, "\\captionsetup{justification=raggedleft,singlelinecheck=false}", cls);
  });

  Deno.test(`${cls}: centre and default figures stay centred`, () => {
    const r = toDocument(md('![A](a.png){fig-align="center"}\n\n![B](b.png)'), { cls });
    has(r.tex, "\\centering", cls);
    assert(!r.tex.includes("justification=raggedleft"), `${cls} no right`);
  });

  Deno.test(`${cls}: subcaption (caption) is loaded before \\begin{document}`, () => {
    const r = toDocument(md('![A](a.png){fig-align="left"}\n![B](b.png){fig-align="right"}\nFigure: S.'), { cls });
    const head = r.tex.slice(0, r.tex.indexOf("\\begin{document}"));
    has(head, "\\usepackage{subcaption}", cls);
    has(r.tex, "\\begin{subfigure}", cls);
    has(r.tex, "justification=raggedright", cls);
    has(r.tex, "justification=raggedleft", cls);
  });
}
