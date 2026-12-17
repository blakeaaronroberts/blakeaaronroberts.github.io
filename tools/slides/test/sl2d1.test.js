// SL2d1: image size and place in Markdown, and the body fit calculation.
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck } from "../src/deck.js";
import { readAlt, writeAlt, setImageBox, imageBoxAt, resizeBox, fitScale } from "../src/imagebox.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("alt round trip", () => {
  assert(writeAlt("", { w: 300 }) === "w:300", "w");
  assert(writeAlt("w:300 logo", { x: 40.4, y: -12 }) === "w:300 x:40 y:-12 logo", writeAlt("w:300 logo", { x: 40.4, y: -12 }));
  const r = readAlt("w:300 x:40 y:-12 logo");
  assert(r.w === 300 && r.x === 40 && r.y === -12 && r.rest === "logo", JSON.stringify(r));
  assert(writeAlt("w:300 x:5", { x: 0, w: null }) === "", "dropped");
});
Deno.test("setImageBox edits only the image", () => {
  const t = "# A\n\n![cat](a.png)\n\ntext ![w:9](b.png)\n";
  const from = t.indexOf("![cat"), to = t.indexOf("\n\ntext");
  const o = setImageBox(t, from, to, { w: 300 });
  assert(o === "# A\n\n![w:300 cat](a.png)\n\ntext ![w:9](b.png)\n", o);
  assert(imageBoxAt(o, from, o.indexOf("\n\ntext")).w === 300, "read");
  assert(setImageBox(t, 0, 3, { w: 1 }) === t, "no image");
  const o2 = setImageBox(o, from, o.indexOf("\n\ntext"), { w: 200 });
  assert(o2.includes("![w:200 cat]"), o2);
});
Deno.test("resize keeps aspect and moves anchor", () => {
  assert(resizeBox({ w: 200, h: 100 }, "se", 100, 0).w === 300, "se");
  const nw = resizeBox({ w: 200, h: 100, x: 0, y: 0 }, "nw", -50, 0);
  assert(nw.w === 250 && nw.x === -50 && nw.y === -25, JSON.stringify(nw));
  assert(resizeBox({ w: 200, h: 100 }, "se", -999, 0).w === 20, "min");
});
Deno.test("fit scale", () => {
  assert(fitScale(500, 600) === 1, "fits");
  assert(fitScale(800, 400) === 0.5, "half");
  assert(fitScale(2000, 400) === 0.5, "floor");
  assert(fitScale(600, 500) === 0.83, String(fitScale(600, 500)));
  assert(fitScale(0, 100) === 1 && fitScale(10, 0) === 1, "degenerate");
});
Deno.test("x and y shift the rendered image, size renders", () => {
  const css = Deno.readTextFileSync(new URL("../src/marp-theme.css", import.meta.url));
  const html = createDeck(Marp, css).render("# A\n\n![w:300 x:40 y:-12 cat](a.png)\n").html;
  assert(/translate\(40px,\s*-12px\)/.test(html), "translate");
  assert(/width:\s*300px/.test(html), "width");
});
