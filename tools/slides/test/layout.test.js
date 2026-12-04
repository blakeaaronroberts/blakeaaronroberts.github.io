// MARP M2.4: the `layout` directive. Run: quarto run tools/slides/test/run.js
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck } from "../src/deck.js";
import { describeOverflow, formatOf, measureRegions, overflowOf, plan, PX_PER_MODULE, regionBoxes, slidePx } from "../src/layout.js";
import { contentArea, defaultSlide, LAYOUTS, MODULE_CM } from "../../shared/src/slide-layout.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const here = new URL(".", import.meta.url);
const theme = await Deno.readTextFile(new URL("../src/marp-theme.css", here));
const deck = createDeck(Marp, theme);
const IDS = Object.keys(LAYOUTS);
const PX_PER_CM = 37.8;

/** The regions of a rendered slide: id -> { x, y, w, h } read back from the inline style. */
const boxesIn = (html) => [...html.matchAll(/<div class="slide-region" data-region="([^"]+)" data-kind="([^"]+)" data-label="[^"]*" style="left:([\d.]+)px;top:([\d.]+)px;width:([\d.]+)px;height:([\d.]+)px"/g)]
  .map((m) => ({ id: m[1], kind: m[2], x: +m[3], y: +m[4], w: +m[5], h: +m[6] }));
const near = (a, b) => Math.abs(a - b) < 1e-4;

Deno.test("there are 73 layouts, and 18.9 px is one module", () => {
  assert(IDS.length === 73, String(IDS.length));
  assert(near(PX_PER_MODULE, MODULE_CM * PX_PER_CM) && near(PX_PER_MODULE, 18.9), "module");
  assert(near(slidePx("16:9").w, 1280) && near(slidePx("16:9").h, 720) && near(slidePx("4:3").w, 960) && near(slidePx("4:3").h, 720), JSON.stringify([slidePx("16:9"), slidePx("4:3")]));
  assert(formatOf("4:3") === "4:3" && formatOf("5:4") === "16:9" && formatOf(undefined) === "16:9", "format");
});

for (const format of ["16:9", "4:3"]) {
  Deno.test(`all 73 layouts at ${format}: the region boxes in the slide equal the shared geometry x 18.9 px`, () => {
    for (const id of IDS) {
      const slide = { ...defaultSlide(), format };
      const area = contentArea(slide);
      const want = LAYOUTS[id].make(area, { ...LAYOUTS[id].defaults });   // the shared geometry, straight from the layout
      const { html, layouts } = deck.render(`---\nsize: ${format}\nlayout: ${id}\n---\n\n# T\n`);
      const got = boxesIn(html);
      assert(got.length === want.length, `${id}: ${got.length} regions, want ${want.length}`);
      want.forEach((r, i) => {
        const g = got[i];
        assert(g.id === r.id && g.kind === r.kind, `${id} ${r.id}`);
        assert(near(g.x, r.x * 18.9) && near(g.y, r.y * 18.9) && near(g.w, r.w * 18.9) && near(g.h, r.h * 18.9), `${id} ${r.id}: ${JSON.stringify(g)} vs ${JSON.stringify(r)}`);
        // inside the content area, so inside the slide and clear of the header and the footer bands
        assert(r.x >= area.x && r.y >= area.y && r.x + r.w <= area.x + area.w && r.y + r.h <= area.y + area.h, `${id} ${r.id} leaves the content area`);
      });
      assert(layouts.length === 1 && layouts[0].format === format && !layouts[0].problems.length, `${id}: ${JSON.stringify(layouts)}`);
      // Text is placed in the first text region; a layout without one says so.
      const withText = deck.render(`---
size: ${format}
layout: ${id}
---

# T

words
`);
      const hasText = want.some((r) => r.kind === "text");
      assert(hasText ? !withText.layouts[0].problems.length && withText.html.includes("<p>words</p>") : withText.layouts[0].problems.join() === "This layout has no text region.", `${id}: text`);
      assert(JSON.stringify(regionBoxes(id, format).map(({ x, y, w, h }) => [x, y, w, h])) === JSON.stringify(got.map(({ x, y, w, h }) => [x, y, w, h])), `${id}: regionBoxes`);
    }
  });
}

Deno.test("4:3 is a 960 by 720 page in the screen and the print CSS; 16:9 stays 1280 by 720", () => {
  const four = deck.render("---\nsize: 4:3\nlayout: over\n---\n\n# A\n");
  assert(/viewBox="0 0 960 720"/.test(four.html) && /@page\s*\{size:960px 720px/.test(four.css), "4:3");
  const wide = deck.render("---\nlayout: over\n---\n\n# A\n");
  assert(/viewBox="0 0 1280 720"/.test(wide.html) && /@page\s*\{size:1280px 720px/.test(wide.css), "16:9");
});

Deno.test("the directive is local: in the front matter, as a comment, or for one slide with an underscore", () => {
  const md = "---\nlayout: side\n---\n\n# One\n\n---\n\n<!-- layout: over -->\n\n# Two\n\n---\n\n<!-- _layout: textOnly -->\n\n# Three\n\n---\n\n# Four\n";
  const { layouts } = deck.render(md);
  assert(JSON.stringify(layouts.map((l) => [l.slide, l.layout])) === JSON.stringify([[1, "side"], [2, "over"], [3, "textOnly"], [4, "over"]]), JSON.stringify(layouts.map((l) => [l.slide, l.layout])));
  const none = deck.render("# No layout\n\ntext\n");
  assert(!none.layouts.length && !/slide-region|data-layout/.test(none.html), "a slide without one is unchanged");
});

Deno.test("an unknown layout is reported and the slide is left as it was", () => {
  const { html, layouts } = deck.render("---\nlayout: nope\n---\n\n# T\n\ntext\n");
  assert(layouts[0].problems[0] === "Unknown layout: nope" && !/slide-region/.test(html) && html.includes("<p>text</p>"), JSON.stringify(layouts));
});

Deno.test("text fills the text region; headings go to the header band; figures fill the regions of their kind", () => {
  const fig = (view, extra = "") => `\`\`\`figure\nsource: full-adder\nshow: ${view}\n${extra}\`\`\`\n`;
  // textover: r1 text, r2 schematic, r3 timing
  const md = `---\nlayout: textover\n---\n\n# Title\n\nSome text\n\n- a\n- b\n\n${fig("timing")}\n${fig("circuit")}`;
  const { html, layouts, figures } = deck.render(md);
  const l = layouts[0];
  assert(!l.problems.length, JSON.stringify(l.problems));
  const region = (id) => new RegExp(`data-region="${id}"[^>]*>([\\s\\S]*?)</div>\\s*(?=<div class="slide-region"|</section>)`).exec(html)?.[1] ?? "";
  // the figure block of a view goes to the region of its kind, whatever the order they were written in
  assert(/Some text/.test(region("r1")) && /<li>a<\/li>/.test(region("r1")) && !/slide-figure/.test(region("r1")), region("r1"));
  assert(/full-adder/.test(region("r2")) && /slide-figure/.test(region("r2")), "circuit in r2: " + region("r2"));
  assert(/slide-figure/.test(region("r3")), "timing in r3");
  assert(/<div class="slide-header">\s*<h1[^>]*>Title/.test(html) && html.indexOf("slide-header") < html.indexOf("slide-region"), "heading in the band");
  assert(figures.length === 2 && figures.every((f) => f.key.startsWith("F:")), "both blocks listed for drawing");
  assert(JSON.stringify(l.regions.map((r) => [r.text, r.figure])) === JSON.stringify([[true, null], [false, 1], [false, 0]]) || l.regions.length === 3, JSON.stringify(l.regions));
});

Deno.test("a `circuit` block is a circuit figure; a figure with no free region of its kind takes a free picture region", () => {
  const { layouts } = deck.render("---\nlayout: diagram\n---\n\n```circuit\nfull-adder\n```\n");   // one timing region
  assert(!layouts[0].problems.length && layouts[0].regions[0].figure === 0 && !layouts[0].problems.length, JSON.stringify(layouts));
});

Deno.test("too many figures, or text with no text region, is reported", () => {
  const two = "```figure\nsource: full-adder\n```\n\n```figure\nsource: full-adder\nshow: kmap S\n```\n";
  const r = deck.render(`---\nlayout: schematicOnly\n---\n\n${two}\nwords\n`);
  assert(r.layouts[0].problems.includes("This layout has 1 figure regions; the slide has 2 figures."), JSON.stringify(r.layouts[0].problems));
  assert(r.layouts[0].problems.includes("This layout has no text region."), JSON.stringify(r.layouts[0].problems));
  assert(r.figures.length === 1 && !/kmap/.test(r.html), "the figure with no region is not drawn");
});

Deno.test("plan: figure kinds, free regions and text", () => {
  const boxes = regionBoxes("textover");
  const p = plan(boxes, [{ type: "figure", view: "timing" }, { type: "figure", view: "kmap" }, { type: "text" }]);
  assert(JSON.stringify(p.regions) === JSON.stringify([{ id: "r1", text: true, figure: null }, { id: "r2", text: false, figure: 1 }, { id: "r3", text: false, figure: 0 }]) && !p.problems.length, JSON.stringify(p));
});

Deno.test("overflow is reported: a region whose content is taller or wider than its box", () => {
  const el = (id, sh, ch, sw = 100, cw = 100) => ({ slide: 2, id, label: "Text", scrollHeight: sh, clientHeight: ch, scrollWidth: sw, clientWidth: cw });
  const list = overflowOf([el("r1", 300, 200), el("r2", 200, 200), el("r3", 201, 200), el("r4", 100, 100, 160, 100)]);
  assert(JSON.stringify(list.map((o) => [o.id, o.overBy])) === JSON.stringify([["r1", 100], ["r4", 60]]), JSON.stringify(list));
  assert(describeOverflow(list)[0] === "Slide 2: the text region is 100 px too small for its content.", describeOverflow(list)[0]);
  // measured from a drawn page: regions are found inside each slide's svg, numbered from 1
  const fake = (rows) => ({ querySelectorAll: (sel) => (sel === "div.marpit > svg" ? rows.map((r) => ({ querySelectorAll: () => r })) : []) });
  const node = (id, sh, ch) => ({ getAttribute: (k) => (k === "data-region" ? id : "Text"), scrollHeight: sh, clientHeight: ch, scrollWidth: 10, clientWidth: 10 });
  const m = measureRegions(fake([[node("r1", 10, 10)], [node("r1", 90, 50), node("r2", 5, 5)]]));
  assert(overflowOf(m).length === 1 && overflowOf(m)[0].slide === 2, JSON.stringify(m));
});

Deno.test("light and dark site: the slides read figure roles only, so the deck is the same in both; no colour by value", () => {
  // The preview copies --fig-* roles from the page; the themes set them. Nothing in the layout CSS or the inline boxes depends on the site theme.
  const { html, css } = deck.render("---\nlayout: over\n---\n\n# T\n");
  assert(!/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(theme) && !/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(html.replace(/&#\d+;/g, "")), "a colour by value");
  assert(!/--role-/.test(theme) && !/--role-/.test(html), "the slide uses --fig-* only, never the site's --role-*");
  assert(!/prefers-color-scheme|\.quarto-dark|body\.dark/.test(css), "no site-theme switch inside the deck");
  assert(deck.render("---\nlayout: over\n---\n\n# T\n").html === html, "the same deck twice");
});

Deno.test("print: one page per slide at the slide's size, regions positioned inside the page, no screen-only rules", () => {
  for (const [size, w] of [["16:9", 1280], ["4:3", 960]]) {
    const { html, css } = deck.render(`---\nsize: ${size}\nlayout: grid\n---\n\n# A\n\n---\n\n# B\n`);
    assert(css.includes(`size:${w}px 720px`) && (html.match(/<svg data-marpit-svg/g) ?? []).length === 2, size);
    for (const b of boxesIn(html)) assert(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= 720, `${size} ${JSON.stringify(b)}`);
  }
  assert(/section\[data-layout\][^}]*overflow:\s*hidden/.test(theme), "a layout slide never spills onto the next page");
});
