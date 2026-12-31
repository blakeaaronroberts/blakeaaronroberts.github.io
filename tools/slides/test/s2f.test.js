// S2f: what the lecture template needs that the UI could not yet write.
import { blockInfo, changeStyle, styleOf, STYLES } from "../src/blocks.js";
import { applyEdit } from "../src/insert.js";
import { tableAt, writeTable } from "../src/author.js";
import { citeAt, updateReferences } from "../src/cite.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const same = (a, b) => assert(a === b, `${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const item = (md, line) => blockInfo(md, { start: line, end: line + 1, kind: "item" });

Deno.test("a list item can be set to level 2 or 3, and back, keeping its mark", () => {
  assert(STYLES.includes("bullet2") && STYLES.includes("bullet3"));
  let md = "- a\n- b\n";
  md = changeStyle(md, item(md, 1), "bullet2");
  same(md, "- a\n  - b\n");
  same(styleOf(md, item(md, 1)), "bullet2");
  md = changeStyle(md, item(md, 1), "bullet3");
  same(md, "- a\n    - b\n");
  same(styleOf(md, item(md, 1)), "bullet3");
  same(changeStyle(md, item(md, 1), "bullet"), "- a\n- b\n");
  same(changeStyle("* a\n", item("* a\n", 0), "bullet2"), "  * a\n");
});

Deno.test("the table editor keeps column alignment", () => {
  const md = "| A | B | C |\n|:--|--:|:-:|\n| 1 | 2 | 3 |\n", t = tableAt(md, 0);
  same(t.align.join(), "left,right,center");
  same(writeTable(t), "| A | B | C |\n| :--- | ---: | :---: |\n| 1 | 2 | 3 |");
  same(writeTable({ rows: [["A"], ["1"]] }), "| A |\n| --- |\n| 1 |");
});

Deno.test("a citation can carry pages or a chapter", () => {
  const md = "# T\n\nWords\n", bib = "@book{a, author={Ann Able}, title={B}, publisher={P}, year=2001}";
  const cited = applyEdit(md, citeAt(md, md.length, 0, "a", " Ch. 5] "));
  assert(cited.includes("Words [@a, Ch. 5]"), cited);
  assert(updateReferences(cited, bib).deck.includes("[[1, Ch. 5]][a]"));
});
