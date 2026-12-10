// EX1D: copy/export formats of Slides outputs and the theme watch. Run: quarto run tools/slides/test/run.js
import { circuitFormats, exToPx, figureFormats, mathFormats } from "../src/outputs.js";
import { watchTheme } from "../src/themewatch.js";
import { assert, assertEquals } from "../../schematic-editor/test/helpers.js";

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="4cm" height="2cm"/>';
const ref = { source: "adder", show: { view: "circuit" } };
const raster = async () => new Blob(["x"], { type: "image/png" });

Deno.test("a figure offers all four formats from its current svg", async () => {
  const f = figureFormats(ref, "adder-circuit", () => svg, raster);
  assertEquals(f.latex(), "\\includegraphics{adder-circuit}");
  assertEquals(f.markdown(), "![adder circuit](adder-circuit.png)");
  assertEquals(f.svg(), svg);
  assertEquals((await f.png()).type, "image/png");
});

Deno.test("a formula copies as TeX and Markdown maths and exports svg and png", async () => {
  const mj = '<svg xmlns="http://www.w3.org/2000/svg" width="2.5ex" height="1ex"></svg>';
  const d = mathFormats("a+b", true, () => mj, raster);
  assertEquals(d.latex(), "\\[a+b\\]");
  assertEquals(d.markdown(), "$$a+b$$");
  const i = mathFormats("a+b", false, () => mj, raster);
  assertEquals(i.latex(), "\\(a+b\\)");
  assertEquals(i.markdown(), "$a+b$");
  assertEquals(d.svg(), mj);
  assertEquals(exToPx('<svg width="2.5ex" height="1ex">'), '<svg width="20" height="8">');
  assertEquals((await d.png()).type, "image/png");
});

Deno.test("a missing drawing is an explicit error, not an empty file", () => {
  const f = circuitFormats("full-adder", () => null, raster);
  let threw = false;
  try { f.svg(); } catch { threw = true; }
  assert(threw);
});

Deno.test("theme watch fires once after the last change in head, body or root", async () => {
  const fires = [], seen = [];
  const old = globalThis.MutationObserver;
  globalThis.MutationObserver = class { constructor(f) { fires.push(f); } observe(n) { seen.push(n); } disconnect() {} };
  let n = 0;
  const stop = watchTheme({ head: "h", body: "b", documentElement: "r" }, () => n++, { wait: 5 });
  fires.forEach((f) => f());
  await new Promise((r) => setTimeout(r, 30));
  stop();
  globalThis.MutationObserver = old;
  assertEquals(n, 1);
  assertEquals(seen.sort().join(), "b,h,r");
});

Deno.test("mount keeps the theme watch's stop function and destroy() calls it (no undefined themeWatch)", async () => {
  const src = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
  assertEquals(/\bthemeWatch\b/.test(src), false);
  const m = src.match(/const (\w+) = watchTheme\(document,/);
  assertEquals(m !== null, true);
  assertEquals(new RegExp(`destroy\\(\\) \\{[^}]*\\b${m[1]}\\(\\)`).test(src), true);
});
