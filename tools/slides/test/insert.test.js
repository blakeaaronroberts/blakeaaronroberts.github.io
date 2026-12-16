// MARP M2.5: what the Insert figure dialog and the Layout picker write reads back as the same reference and layout.
// Run: quarto run tools/slides/test/run.js

import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck } from "../src/deck.js";
import { applyEdit, captionOf, insertFigure, layoutAt, refOfForm, SAMPLE_DECK, setLayout, slideAt } from "../src/insert.js";
import { figureBlocks, parseFigure } from "../../shared/src/figure-ref.js";
import { LAYOUTS } from "../../shared/src/slide-layout.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const same = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const theme = await Deno.readTextFile(new URL("../src/marp-theme.css", import.meta.url));
const deck = createDeck(Marp, theme);

const REFS = [
  { source: "full-adder", show: { view: "circuit" } },
  { source: "full-adder", show: { view: "timing" }, frame: 0 },
  { source: "my circuit 2", show: { view: "truth" }, frame: 3 },
  { source: "full-adder", show: { view: "kmap", arg: "Cout" } },
  { source: "cla-chevron", show: { view: "kmap", arg: "S[0]" }, frame: 0 },
];
const DOCS = {
  empty: "",
  title: "# Title\n",
  noEnd: "# Title",
  twoSlides: "---\nmarp: true\n---\n\n# One\n\ntext\n\n---\n\n# Two\n\nmore\n",
  crlf: "# One\r\n\r\ntext\r\n\r\n---\r\n\r\n# Two\r\n",
  fenced: "# One\n\n```js\nconst a = 1;\n---\n```\n\nafter\n",
  existing: "# One\n\n```figure\nsource: full-adder\nshow: truth\n```\n\n---\n\n# Two\n",
};

for (const [name, doc] of Object.entries(DOCS)) {
  Deno.test(`insert figure: into "${name}" at every caret, the block parses back to the same reference`, () => {
    for (const ref of REFS) {
      for (let at = 0; at <= doc.length; at++) {
        const text = applyEdit(doc, insertFigure(doc, at, ref));
        const added = figureBlocks(text), before = figureBlocks(doc);
        assert(added.length === before.length + 1, `one block more at ${at}`);
        assert(added.every((b) => b.ref && !b.errors.length), `all blocks parse at ${at}`);
        assert(added.some((b) => JSON.stringify(b.ref) === JSON.stringify(ref)), `ref found at ${at}: ${JSON.stringify(text)}`);
        // the old text is all still there, in order
        const strip = (t) => t.replace(/\r?\n/g, "\n").split("\n").filter(Boolean);
        const old = strip(doc);
        let i = 0;
        for (const line of strip(text)) if (i < old.length && line === old[i]) i++;
        assert(i === old.length, `old text kept at ${at}`);
      }
    }
  });
}

Deno.test("insert figure: on lines of its own, with a blank line each side, and never inside a fenced block or the front matter", () => {
  const doc = DOCS.fenced;
  const at = doc.indexOf("const");
  const text = applyEdit(doc, insertFigure(doc, at, REFS[0]));
  assert(text === "# One\n\n```js\nconst a = 1;\n---\n```\n\n```figure\nsource: full-adder\nshow: circuit\n```\n\nafter\n", JSON.stringify(text));
  const front = applyEdit(DOCS.twoSlides, insertFigure(DOCS.twoSlides, 6, REFS[0]));
  assert(front.startsWith("---\nmarp: true\n---\n\n```figure"), JSON.stringify(front.slice(0, 60)));
  same(applyEdit("", insertFigure("", 0, REFS[0])), "```figure\nsource: full-adder\nshow: circuit\n```\n");
});

Deno.test("insert figure: with a CRLF deck the inserted lines use CRLF", () => {
  const text = applyEdit(DOCS.crlf, insertFigure(DOCS.crlf, 3, REFS[0]));
  assert(!/[^\r]\n/.test(text), JSON.stringify(text));
});

Deno.test("caption: factual, from the reference alone, numbered by the blocks above", () => {
  same(captionOf(REFS[0], 1), "Fig. 1. Circuit, full-adder.");
  same(captionOf(REFS[3], 2), "Fig. 2. K-map of Cout, full-adder.");
  same(captionOf(REFS[1], 3), "Fig. 3. Timing diagram, full-adder, frame 0.");
  const doc = DOCS.existing, at = doc.length;
  const text = applyEdit(doc, insertFigure(doc, at, REFS[0], { caption: true }));
  assert(text.includes("Fig. 2. Circuit, full-adder."), text);
  assert(!/\b(simply|obviously|trivially)\b/i.test(text));
  // the caption does not disturb the block
  assert(figureBlocks(text).every((b) => b.ref), "blocks parse");
});

Deno.test("form: a form's values become a reference that survives write and parse", () => {
  const r = refOfForm({ source: " full-adder ", view: "kmap", output: "S", frame: "0" });
  same(r, { source: "full-adder", show: { view: "kmap", arg: "S" }, frame: 0 });
  const plain = refOfForm({ source: "full-adder", view: "truth", output: "S", frame: "" });
  same(plain, { source: "full-adder", show: { view: "truth" } });
  for (const x of [r, plain, ...REFS]) same(parseFigure(applyEdit("", insertFigure("", 0, x)).replace(/^```figure\n|```\n$/g, "")).ref, x);
  assert(refOfForm({ source: "", view: "kmap", output: "" }) && parseFigure("source:\nshow: kmap").ref === null, "an empty form is an error, not a block");
});

Deno.test("slides: the caret's slide is found past front matter, fenced rules and headings underlined by a rule", () => {
  const doc = "---\nmarp: true\n---\n\n# One\n\n```\n---\n```\n\nText\n---\n\n---\n\n# Three\n";
  same(slideAt(doc, doc.indexOf("# One")).index, 0);
  same(slideAt(doc, doc.indexOf("Text")).index, 0, "a rule under text is an underline");
  same(slideAt(doc, doc.indexOf("# Three")).index, 1);
  same(slideAt(doc, 0).index, 0, "front matter");
});

Deno.test("layout: set, change in place, remove; the slide reads it back and Marp places by it", () => {
  const doc = DOCS.twoSlides, two = doc.indexOf("# Two");
  const set = applyEdit(doc, setLayout(doc, two, "caption"));
  same(layoutAt(set, set.indexOf("# Two")), "caption");
  same(layoutAt(set, set.indexOf("# One")), null, "the other slide is unchanged");
  assert(set.includes("---\n<!-- _layout: caption -->\n\n# Two"), JSON.stringify(set));
  const again = applyEdit(set, setLayout(set, set.indexOf("# Two"), "side"));
  same(layoutAt(again, again.indexOf("# Two")), "side");
  assert(again.split("_layout").length === 2, "one directive, not two");
  const gone = applyEdit(again, setLayout(again, again.indexOf("# Two"), null));
  same(gone, doc, "removing restores the deck");
  // a `layout:` comment keeps its key
  const kept = "# A\n\n<!-- layout: over -->\n";
  same(applyEdit(kept, setLayout(kept, 0, "side")), "# A\n\n<!-- layout: side -->\n");
  same(applyEdit("# A\n", setLayout("# A\n", 0, "over")), "<!-- _layout: over -->\n\n# A\n");
});

Deno.test("layout: every one of the 73 layouts, set on a slide, is the layout Marp reports for it", () => {
  const ids = Object.keys(LAYOUTS);
  assert(ids.length === 73, `${ids.length} layouts`);
  for (const id of ids) {
    const doc = applyEdit("# T\n\ntext\n", setLayout("# T\n\ntext\n", 0, id));
    const r = deck.render(doc);
    same(r.layouts.map((l) => l.layout), [id], id);
    assert(!r.layouts[0].problems.some((p) => p.startsWith("Unknown")), id);
  }
});

Deno.test("sample deck: parses, names only full-adder, places its figures without a problem, and uses real layouts", () => {
  const blocks = figureBlocks(SAMPLE_DECK);
  assert(blocks.length === 4 && blocks.every((b) => b.ref?.source === "full-adder"), "four blocks on full-adder");
  const r = deck.render(SAMPLE_DECK);
  same(r.layouts.map((l) => l.layout), ["caption", "mix-schematic+truth+kmap-side"]);
  same(r.layouts.flatMap((l) => l.problems), [], "no problems");
  same(r.figures.length, 4);
  assert(/Fig\. 1\. Circuit, full-adder\./.test(SAMPLE_DECK), "factual caption");
  assert(!/(simply|obviously|trivially)/i.test(SAMPLE_DECK));
});

Deno.test("SL1: the insert form writes `as: code` only on request, and only for timing and circuit", async () => {
  const { refOfForm } = await import("../src/insert.js");
  same(refOfForm({ source: "a", view: "timing" }).as, undefined);
  same(refOfForm({ source: "a", view: "timing", code: true }).as, "code");
  same(refOfForm({ source: "a", view: "truth", code: true }).as, undefined);
});

Deno.test("SL1: setFigureForm switches every matching block to code and back, leaving others alone", async () => {
  const { setFigureForm } = await import("../src/insert.js");
  const ref = { source: "a", show: { view: "timing" } };
  const doc = "```figure\nsource: a\nshow: timing\n```\n\ntext\n\n```figure\nsource: a\nshow: circuit\n```\n";
  const code = setFigureForm(doc, ref, true);
  assert(code.includes("show: timing\nas: code\n```"), code);
  assert(code.includes("show: circuit\n```"), "other block untouched");
  same(setFigureForm(code, { ...ref, as: "code" }, false), doc);
});
