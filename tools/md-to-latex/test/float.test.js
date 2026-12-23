// The float package must load in every class's preamble: the converter emits figure environments as \begin{figure}[H].
import { CLASSES, toDocument } from "../src/convert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

const md = "---\ntitle: Floats\n---\n\n![Plot](plot.png){#fig:p}\n\nSee @fig:p.\n";

for (const cls of CLASSES) {
  Deno.test(`${cls}: float is loaded before \\begin{document} when the body uses [H]`, () => {
    const r = toDocument(md, { cls });
    const head = r.tex.slice(0, r.tex.indexOf("\\begin{document}"));
    assert(r.tex.includes("\\begin{figure}[H]"), `${cls}: body has no [H] figure`);
    assert(head.includes("\\usepackage{float}"), `${cls}: \\usepackage{float} missing from preamble`);
  });
}

Deno.test("float is loaded for a document with no figures too (one shared preamble)", () => {
  for (const cls of CLASSES) {
    const tex = toDocument("# Plain\n\nText only.\n", { cls }).tex;
    assert(tex.slice(0, tex.indexOf("\\begin{document}")).includes("\\usepackage{float}"), `${cls}: float missing`);
  }
});
