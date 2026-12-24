// The separate cover (title) page for every class. Pure.
import { CLASSES, toDocument } from "../src/convert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const has = (s, part) => assert(s.includes(part), `expected to find ${JSON.stringify(part)}`);
const codes = (r) => r.warnings.map((w) => w.code);
const page = (tex) => tex.slice(tex.indexOf("\\begin{titlepage}"), tex.indexOf("\\end{titlepage}"));
const full = "---\ntitle: Gates & Wires\nauthor:\n  - Ada Lovelace\n  - Alan Turing\ndate: 2026-12-22\n---\n\nBodytext here.\n";

Deno.test("every class gets a title page before the body, then \\clearpage", () => {
  for (const cls of CLASSES) {
    const r = toDocument(full, { cls });
    has(r.tex, "\\begin{titlepage}");
    has(r.tex, "\\end{titlepage}\n\\clearpage\n");
    assert(r.tex.indexOf("\\clearpage") < r.tex.indexOf("Bodytext here."), `${cls}: body before \\clearpage`);
    assert(r.tex.indexOf("\\end{titlepage}") < r.tex.indexOf("Bodytext here."), `${cls}: body inside title page`);
  }
});

Deno.test("title page carries title, authors and date from the front matter", () => {
  for (const cls of CLASSES) {
    const p = page(toDocument(full, { cls }).tex);
    has(p, "Gates \\& Wires");
    has(p, "Ada Lovelace");
    has(p, "Alan Turing");
    has(p, "2026-12-22");
  }
});

Deno.test("\\maketitle is never emitted, so the title is not printed twice", () => {
  for (const cls of CLASSES) {
    const r = toDocument(full, { cls });
    assert(!r.tex.includes("\\maketitle"), `${cls} still emits \\maketitle`);
  }
});

Deno.test("absent fields are not invented: no Untitled, no date, no author prose", () => {
  for (const cls of CLASSES) {
    const r = toDocument("---\ntitle: Only Title\n---\n\nBody\n", { cls });
    const p = page(r.tex);
    has(p, "Only Title");
    assert(!r.tex.includes("Untitled"), `${cls} invents a title`);
    assert(!p.includes("\\today"), `${cls} invents a date`);
    assert(r.tex.includes("\\date{}"), `${cls} leaves date open`);
    assert(!/\\author\{[^}]+\}/.test(r.tex.replace(/\\author\{\}/, "")), `${cls} invents an author`);
  }
});

Deno.test("no title: no-title warning still fires and the title page shows no title", () => {
  for (const cls of CLASSES) {
    const r = toDocument("---\nauthor: Ada\n---\n\nBody\n", { cls });
    assert(codes(r).includes("no-title"), `${cls} lost the no-title warning`);
    assert(!r.tex.includes("Untitled"), `${cls} shows Untitled`);
    has(page(r.tex), "Ada");
  }
});

Deno.test("title page fields are escaped", () => {
  for (const cls of CLASSES) {
    const r = toDocument("---\ntitle: 10% & More\nauthor: A_B\ndate: 2026-01-02\n---\n\nx\n", { cls });
    const p = page(r.tex);
    has(p, "10\\% \\& More");
    has(p, "A\\_B");
  }
});

Deno.test("abstract moves to the body page, after the title page", () => {
  const r = toDocument("---\ntitle: T\nabstract: Short text.\n---\n\nBody\n", { cls: "IEEEtran" });
  has(r.tex, "\\end{titlepage}\n\\clearpage\n\\begin{abstract}\nShort text.\n\\end{abstract}");
  assert(!page(r.tex).includes("Short text."), "abstract on title page");
});

Deno.test("corporate title page reuses the corporate blue and Helvetica tokens", () => {
  const p = page(toDocument(full, { cls: "corporate" }).tex);
  has(p, "\\color{corpblue}");
  assert(!/\\definecolor|\\usepackage/.test(p), "corporate title page adds a definition");
});
