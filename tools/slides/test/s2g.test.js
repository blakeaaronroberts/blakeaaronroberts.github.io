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
