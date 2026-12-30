// MDTEX2: the page's preamble has what the converter now emits, and computed dates become today's.
import { CLASSES, toDocument } from "../src/convert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const read = (f) => Deno.readTextFileSync(new URL(`../src/${f}`, import.meta.url));

Deno.test("every class loads amssymb; IEEEtran gets the \\subparagraph it lacks", () => {
  for (const cls of CLASSES) {
    const pre = toDocument("###### Deep", { cls }).tex.split("\\begin{document}")[0];
    assert(pre.includes("\\usepackage{amssymb}"), cls);
    assert(pre.includes("\\providecommand{\\subparagraph}") === (cls === "IEEEtran"), cls);
  }
});
Deno.test("Quarto's computed dates become \\today; a comment or entity in the front matter is not printed", () => {
  for (const d of ["now", "today", "last-modified"]) assert(toDocument(`---\ntitle: T\ndate: ${d}\n---\nx`).tex.includes("\\date{\\today}"), d);
  assert(!toDocument("---\ntitle: T <!-- hidden -->\n---\nx").tex.includes("hidden"));
});
Deno.test("Copy and Download check the text first (the browser test, check 37, drives them)", () => {
  assert(read("page.js").split("if (!ready()) return;").length === 3);
});
