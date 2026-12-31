// SLIDES2 S2g: alt text of a picture, and figures in (a)/(b) pairs. Run: quarto run tools/slides/test/run.js
import { imageBoxAt, setImageAlt } from "../src/imagebox.js";
import { pair } from "../src/author.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const same = (a, b) => assert(a === b, `${JSON.stringify(a)} != ${JSON.stringify(b)}`);

Deno.test("alt text is set without touching size or place", () => {
  const md = "![w:300 x:4 old words](a.png)";
  same(setImageAlt(md, 0, md.length, "A half adder"), "![w:300 x:4 A half adder](a.png)");
  same(setImageAlt(md, 0, md.length, ""), "![w:300 x:4](a.png)");
  same(imageBoxAt(md, 0, md.length).rest, "old words");
});

Deno.test("alt text cannot break the picture or change its size", () => {
  const md = "![w:300](a.png)";
  same(setImageAlt(md, 0, md.length, "in [1]\nw:9 here"), "![w:300 in 1 here](a.png)");
});

Deno.test("a pair takes files, pictures already in the deck, and figure blocks", () => {
  const p = pair({ a: { picture: "my pic.png", alt: "Left [one]" }, b: { figure: "half-adder", view: "truth" }, caption: "Both" });
  assert(p.includes("![w:510 Left one](<my pic.png>)\n(a)"), p);
  assert(p.includes("```figure\nsource: half-adder\nshow: truth\n```\n(b)"), p);
  assert(p.includes("##### Both"), p);
  const q = pair({ a: { figure: "s", view: "kmap", output: "F", frame: 2 }, b: "b.png" });
  assert(q.includes("show: kmap F") && q.includes("frame: 2") && q.includes("![w:510 b](b.png)"), q);
});
