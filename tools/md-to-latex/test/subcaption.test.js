// The subcaption package must load in every class's preamble: the converter emits image groups as subfigures.
import { CLASSES, toDocument } from "../src/convert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

const md = "---\ntitle: Groups\n---\n\n![Left](left.png)\n![Right](right.png)\nFigure: Both views.\n\nSee @fig:s-1.\n";

for (const cls of CLASSES) {
  Deno.test(`${cls}: subcaption is loaded before \\begin{document} when the body has subfigures`, () => {
    const r = toDocument(md, { cls });
    assert(r.tex.includes("\\begin{subfigure}"), `${cls}: body has no subfigure`);
    const head = r.tex.slice(0, r.tex.indexOf("\\begin{document}"));
    assert(head.includes("\\usepackage{subcaption}"), `${cls}: \\usepackage{subcaption} missing from preamble`);
  });
}
