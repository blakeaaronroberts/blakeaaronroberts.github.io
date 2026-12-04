// M2.1: the `figure` block grammar: parse, write, round trip.

import { fencedFigure, figureBlocks, parseFigure, writeFigure } from "../src/figure-ref.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const same = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const REFS = [
  { source: "full-adder", show: { view: "circuit" } },
  { source: "full-adder", show: { view: "kmap", arg: "S" }, frame: 2 },
  { source: "cla chevron", show: { view: "timing" }, frame: 0 },
  { source: "adder.v2", show: { view: "truth" } },
  { source: "x", show: { view: "slide" } },
  { source: "x", show: { view: "slide", arg: "r2" }, frame: -1 },
];

Deno.test("write then parse returns the same reference, and write is stable", () => {
  for (const ref of REFS) {
    const text = writeFigure(ref), back = parseFigure(text);
    same(back.errors, [], text);
    same(back.ref, ref, text);
    assert(writeFigure(back.ref) === text, "second write equal");
  }
});

Deno.test("the example from the plan parses, comments dropped, show defaults to circuit", () => {
  same(parseFigure("source: full-adder        # a circuit file\nshow: kmap S              # view\nframe: 2\n").ref, { source: "full-adder", show: { view: "kmap", arg: "S" }, frame: 2 });
  same(parseFigure("source: a").ref, { source: "a", show: { view: "circuit" } });
  same(parseFigure("source: a\r\nshow: timing\r\n").ref, { source: "a", show: { view: "timing" } });
});

Deno.test("bad blocks report errors and give no reference", () => {
  for (const [body, re] of [["show: circuit", /Missing "source"/], ["source: a\nshow: kmap", /needs an output/], ["source: a\nshow: pie", /Unknown view/],
    ["source: a\nshow: truth S", /takes no argument/], ["source: a\nframe: two", /frame number/], ["source: a\nsource: b", /twice/], ["source: a\nfoo: 1", /unknown key/], ["nonsense", /key: value/], ["source: <b>", /Not a source name/]]) {
    const r = parseFigure(body);
    assert(r.ref === null && r.errors.some((e) => re.test(e)), `${body}: ${r.errors}`);
  }
});

Deno.test("figureBlocks finds each block with its lines, and a rewrite replaces one in place", () => {
  const ref = REFS[1], md = `# T\n\n${fencedFigure(REFS[0])}\n\ntext\n\n${fencedFigure(ref)}\n`;
  const blocks = figureBlocks(md);
  assert(blocks.length === 2, "two blocks");
  same(blocks.map((b) => b.ref), [REFS[0], ref]);
  assert(blocks[0].start === 2 && blocks[0].end === 5, "line numbers");
  const lines = md.split("\n"), b = blocks[1];
  lines.splice(b.start, b.end - b.start + 1, ...fencedFigure({ ...ref, frame: 0 }).split("\n"));
  same(figureBlocks(lines.join("\n")).map((x) => x.ref.frame), [undefined, 0]);
  same(figureBlocks("```js\nsource: a\n```\n"), []);
});
