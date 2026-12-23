// The corporate (Word-style) class. Pure.
import { CLASSES, toDocument } from "../src/convert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const has = (s, part) => assert(s.includes(part), `expected to find ${JSON.stringify(part)}`);
const codes = (r) => r.warnings.map((w) => w.code);
const md = "# A\n\nTable: Specs {#tbl:s}\n\n| Name | Value |\n|:--|--:|\n| a | 1 |\n";

Deno.test("corporate is a listed class with a Word-style preamble and booktabs tables", () => {
  assert(CLASSES.includes("corporate"));
  const r = toDocument(md, { cls: "corporate" });
  has(r.tex, "\\documentclass[11pt]{article}");
  has(r.tex, "\\usepackage[letterpaper,margin=1in]{geometry}");
  has(r.tex, "\\usepackage[scaled=.95]{helvet}");
  has(r.tex, "\\renewcommand{\\familydefault}{\\sfdefault}");
  has(r.tex, "\\usepackage{booktabs}");
  has(r.tex, "\\usepackage[table]{xcolor}");
  has(r.tex, "\\fancyfoot[R]{\\small\\thepage}");
  has(r.tex, "\\toprule");
  has(r.tex, "\\rowcolor{corphead}");
  has(r.tex, "\\bottomrule");
  assert(!r.tex.includes("\\hline"), "no hline");
});

Deno.test("IEEEtran and article output carry none of the corporate styling", () => {
  for (const cls of [undefined, "article"]) {
    const o = toDocument(md, cls ? { cls } : {});
    has(o.tex, "\\hline");
    for (const w of ["booktabs", "geometry", "toprule", "helvet", "corp"]) assert(!o.tex.includes(w), `${cls} has ${w}`);
  }
});

Deno.test("footnotes in text and in a table still work in corporate", () => {
  const r = toDocument("# A\n\nText[^1].\n\n| H |\n|--|\n| c[^2] |\n\n[^1]: Note.\n\n[^2]: Cell note.\n", { cls: "corporate" });
  has(r.tex, "Note.}");
  has(r.tex, "\\footnotetext");
});

Deno.test("lamp_review sample: same warnings as article", async () => {
  let src;
  try { src = await Deno.readTextFile("C:/Users/blake/blakeaaronroberts.github.io/docs/images/lamp_review.md"); } catch { return; }
  const c = toDocument(src, { cls: "corporate" });
  const a = toDocument(src, { cls: "article" });
  assert(JSON.stringify(codes(c)) === JSON.stringify(codes(a)), "warnings differ");
});
