// BUG8: WYSIWYG editing on top of the Markdown. The Markdown is the only source: every edit changes its own block, the rest
// stays byte for byte. Run: quarto run tools/slides/test/run.js
import {
  blockInfo, changeStyle, deleteBlock, deleteSlide, duplicateSlide, fromNodes, insertBlock, moveBlock, moveSlide, newSlide, parseInline,
  slidesOf, titleOf, writeBlock,
} from "../src/blocks.js";
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck, SAMPLE_DECKS } from "./decks.js";
import { assert, assertEquals } from "../../schematic-editor/test/helpers.js";

const theme = await Deno.readTextFile(new URL("../src/marp-theme.css", import.meta.url));
const deck = createDeck(Marp, theme);
const MARK = / data-md="(\d+):(\d+)" data-md-kind="([a-z]+)"/g;
const marks = (md) => [...deck.render(md, new Map(), new Map(), { marks: true }).html.matchAll(MARK)].map((m) => ({ start: +m[1], end: +m[2], kind: m[3] }));

Deno.test("marks are opt-in: without them the render and the export are as before", () => {
  for (const md of SAMPLE_DECKS) {
    const plain = deck.render(md), marked = deck.render(md, new Map(), new Map(), { marks: true });
    assert(!plain.html.includes("data-md"), "plain render has no marks");
    assertEquals(marked.html.replace(MARK, ""), plain.html);
    assertEquals(marked.css, plain.css);
  }
});

Deno.test("stripMarks turns a marked render back into the plain one", async () => {
  const { createDeck, SAMPLE_DECKS } = await import("./decks.js");
  const { stripMarks } = await import("../src/deck.js");
  const deck = createDeck(Marp, "/* @theme t */");
  for (const md of SAMPLE_DECKS) assertEquals(stripMarks(deck.render(md, new Map(), new Map(), { marks: true }).html), deck.render(md, new Map(), new Map()).html);
});
Deno.test("every kind of block is marked with its source lines, also with CRLF and in a layout", () => {
  for (const eol of ["\n", "\r\n"]) {
    const md = ["---", "marp: true", "---", "", "# Head", "", "Text", "", "- one", "- two", "", "| a |", "|---|", "| 1 |", "", "$$", "x", "$$", "", "```js", "1", "```", "", "```circuit", "full-adder", "```", ""].join(eol);
    const got = marks(md).map((m) => `${m.kind}@${m.start}`);
    for (const want of ["heading@4", "paragraph@6", "item@8", "item@9", "table@11", "math@15", "code@19", "figure@23"]) assert(got.includes(want), `${want} missing: ${got}`);
  }
  assert(marks("<!-- _layout: textleft -->\n\n# H\n\nT\n").map((m) => m.kind).join() === "heading,paragraph", "layout slide");
});

Deno.test("round trip: opening any block and writing back what is shown changes nothing", () => {
  const odd = "# A **b** *c* `d` $e_1 * f_2$ ##\n\nx_y_z and __u__ _v_ ~~w~~ [l_1](http://e/a_b_c) \\*n\\*\nsecond  \n  third\n\n* [ ] task **x**\n1. n\n\n** open and ` tick and a * b * c\n\n> q\n\nA\n===\n";
  for (const md of [...SAMPLE_DECKS, odd, odd.replace(/\n/g, "\r\n")]) {
    for (const m of marks(md)) {
      const b = blockInfo(md, m);
      if (b.mode === "rich") assertEquals(writeBlock(md, b, fromNodes(parseInline(b.value))), md);
      else assertEquals(writeBlock(md, b, b.value), md);
    }
  }
});

Deno.test("an edit changes only its block; heading marks, list markers and CRLF stay", () => {
  const md = "# Old ##\r\n\r\nkeep  me *x*\r\n\r\n- [x] done\r\n";
  const [h, , item] = marks(md);
  assertEquals(writeBlock(md, blockInfo(md, h), "New"), "# New ##\r\n\r\nkeep  me *x*\r\n\r\n- [x] done\r\n");
  assertEquals(writeBlock(md, blockInfo(md, item), "gone"), "# Old ##\r\n\r\nkeep  me *x*\r\n\r\n- [x] gone\r\n");
  const p = marks("a\nb\n\nz\n")[0];
  assertEquals(writeBlock("a\r\nb\r\n\r\nz\r\n", blockInfo("a\r\nb\r\n\r\nz\r\n", p), "c\nd"), "c\r\nd\r\n\r\nz\r\n");
});

Deno.test("what cannot be edited in place is edited as source", () => {
  const md = "A\n===\n\n| a |\n|---|\n| 1 |\n\n- two\n  lines\n\n> quote\n";
  assertEquals(marks(md).map((m) => blockInfo(md, m).mode), ["raw", "raw", "raw", "raw"]);
});

Deno.test("the inline serialiser reads what a browser makes while typing", () => {
  const t = (s) => ({ nodeType: 3, textContent: s }), el = (n, ...c) => ({ nodeType: 1, nodeName: n, childNodes: c, getAttribute: () => null });
  assertEquals(fromNodes([t("a "), el("B", t("b")), el("I", t("c")), el("CODE", t("d`")), el("STRIKE", t("e")), el("BR"), t("f"), el("BR")]), "a **b***c*`` d` ``~~e~~\nf");
  assertEquals(fromNodes([t("x"), el("DIV", t("y")), el("SPAN", t("z")), el("STRONG")]), "x\nyz");
});

Deno.test("block style, delete, move and insert", () => {
  const md = "# T\n\nalpha\n\nbeta\n";
  const [, a] = marks(md);
  assertEquals(changeStyle(md, blockInfo(md, a), "h2"), "# T\n\n## alpha\n\nbeta\n");
  assertEquals(changeStyle(md, blockInfo(md, a), "bullet"), "# T\n\n- alpha\n\nbeta\n");
  assertEquals(deleteBlock(md, a), "# T\n\nbeta\n");
  assertEquals(moveBlock(md, a, 1).text, "# T\n\nbeta\n\nalpha\n");
  assertEquals(moveBlock(moveBlock(md, a, 1).text, { start: 4, end: 5 }, -1).text, md);
  const ins = insertBlock(md, 0, a, "gamma");
  assertEquals(ins.text, "# T\n\nalpha\n\ngamma\n\nbeta\n");
  assertEquals(ins.line, 4);
  assertEquals(insertBlock(md, 0, null, "end").text, "# T\n\nalpha\n\nbeta\n\nend\n");
  const two = "- a\n- b\n\nx\n", [first] = marks(two);
  assertEquals(deleteBlock(two, first), "- b\n\nx\n");
});

Deno.test("slides: new, duplicate, move and delete keep the rest byte for byte", () => {
  const md = "---\nmarp: true\n---\n\n# One\n\n---\n\n# Two\n\n```\n---\n```\n\n---\n\nThree\n";
  assertEquals(slidesOf(md).length, 3);
  assertEquals(slidesOf(md).map((s) => titleOf(md, s)), ["One", "Two", "Three"]);
  const down = moveSlide(md, 0, 1);
  assertEquals(down.index, 1);
  assertEquals(slidesOf(down.text).map((s) => titleOf(down.text, s)), ["Two", "One", "Three"]);
  assertEquals(moveSlide(down.text, 1, -1).text, md);
  assertEquals(moveSlide(md, 0, -1).text, md);
  const dup = duplicateSlide(md, 2);
  assertEquals(slidesOf(dup.text).length, 4);
  assertEquals(deleteSlide(dup.text, 3).text, md);
  assertEquals(deleteSlide(md, 0).text, "---\nmarp: true\n---\n\n# Two\n\n```\n---\n```\n\n---\n\nThree\n");
  const added = newSlide(md, 0, "## N");
  assertEquals(slidesOf(added.text).map((s) => titleOf(added.text, s)), ["One", "N", "Two", "Three"]);
  assertEquals(deleteSlide(added.text, 1).text, md);
  assertEquals(slidesOf(deleteSlide("x\n", 0).text).length, 1);
  assertEquals(newSlide("", 0, "## N").text, "## N\n");
});
