// S2c: citations without typing syntax. src/cite.js (IEEE, numbered in order of first use) and refs.bib in the deck ZIP.
import { applyEdit } from "../src/insert.js";
import { bibList, citeAt, updateReferences } from "../src/cite.js";
import { buildDeckZip, deckFiles, openDeckFiles, openDeckZip } from "../src/bundle.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const same = (a, b) => assert(a === b, `${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const BIB = `@book{alpha, author = {Ann Able}, title = {First Book}, publisher = {Pub}, year = 2001}
@article{beta, author = {Bob Baker}, title = {A Paper}, journal = {J. Tests}, year = 2002}`;

Deno.test("the .bib file lists its keys and titles", () => {
  const l = bibList(BIB);
  same(l.entries.map((e) => e.key).join(), "alpha,beta");
  same(l.entries[1].title, "A Paper");
  same(l.errors.length, 0);
  same(bibList("nothing here").entries.length, 0);
});

Deno.test("a citation goes at the caret, else at the end of the slide in view, never in front matter or a fence", () => {
  const md = "---\nmarp: true\n---\n\n# One\n\nWords here\n\n---\n\n# Two\n\n```sv\nx\n```\n";
  const at = md.indexOf(" here");
  same(applyEdit(md, citeAt(md, at, 0, "alpha")), md.replace("Words here", "Words [@alpha] here"));
  same(applyEdit(md, citeAt(md, 2, 0, "alpha")), md.replace("Words here", "Words here [@alpha]"));
  const two = applyEdit(md, citeAt(md, md.indexOf("x\n"), 1, "beta"));
  assert(two.endsWith("```\n\n[@beta]\n"), two);
  same(applyEdit("# H\n", citeAt("# H\n", 4, 0, "alpha")), "# H\n\n[@alpha]\n");
});

Deno.test("references are numbered in order of first use and built as a references slide", () => {
  const r = updateReferences("# One\n\nB [@beta] then A [@alpha] and B [@beta].\n", BIB);
  assert(r.ok, JSON.stringify(r));
  assert(r.deck.includes("B [[1]][beta] then A [[2]][alpha] and B [[1]][beta]."), r.deck);
  assert(/<!-- _class: references -->\n\n# REFERENCES\n\n1\. B\. Baker, “A Paper,” \*J\. Tests\*, 2002\.\n2\. A\. Able, \*First Book\*\. Pub, 2001\./.test(r.deck), r.deck);
  assert(r.deck.includes("[beta]: #2"), r.deck);
  // Again, and with a later citation put first: one references slide, renumbered.
  const next = updateReferences(r.deck.replace("B [[1]]", "[@alpha] B [[1]]"), BIB);
  assert(next.deck.includes("[[1]][alpha] B [[2]][beta]"), next.deck);
  same(next.deck.match(/_class: references/g).length, 1);
  same(citeAt(next.deck, 0, 1, "alpha"), null);
  const end = applyEdit(r.deck, citeAt(r.deck, r.deck.length, 0, "alpha"));
  assert(end.indexOf("[@alpha]") < end.indexOf("_class: references"), end);
});

Deno.test("no .bib file, no citations or an unknown key leave the deck as it is or say so", () => {
  const md = "A [[1]][alpha]\n";
  same(updateReferences(md, "").deck, md);
  assert(!updateReferences(md, "").ok);
  assert(!updateReferences("# none\n", BIB).ok);
  same(updateReferences("x [@zz] [@alpha]\n", BIB).missing.join(), "zz");
});

Deno.test("refs.bib travels in the deck ZIP and folder", async () => {
  const state = { markdown: "# A\n", bib: BIB };
  same(deckFiles(state).map((f) => f.path).join(), "deck/deck.md,deck/refs.bib");
  same((await openDeckZip(await buildDeckZip(state))).bib, BIB);
  same((await openDeckFiles([{ name: "d/deck.md", data: "# A" }, { name: "d/refs.bib", data: BIB }])).bib, BIB);
  same((await openDeckFiles([{ name: "deck.md", data: "# A" }])).bib, "");
});

Deno.test("the exported script has LF line ends, so its hash matches on a CRLF checkout", async () => {
  const { exportHtml } = await import("../src/deck.js");
  assert(!/<script>[^]*\r[^]*<\/script>/.test(exportHtml({ html: "<div></div>", css: "" })));
});
