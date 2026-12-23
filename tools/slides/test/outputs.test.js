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

// EX1D (second pass): each slide, and a figure shown as code, are outputs too.
import { codeFormats, codeSvg, slideFormats, slideSvg } from "../src/outputs.js";

Deno.test("a figure shown as code copies its code as verbatim and a fenced block, and exports it as a picture", async () => {
  const code = "module m;\n  assign y = a & b; // <ok>\nendmodule\n";
  let rastered = null;
  const f = codeFormats("adder-code", "verilog", () => code, async (s) => { rastered = s; return new Blob(["x"], { type: "image/png" }); });
  assertEquals(f.latex(), "\begin{verbatim}\nmodule m;\n  assign y = a & b; // <ok>\nendmodule\n\end{verbatim}");
  assertEquals(f.markdown(), "```verilog\nmodule m;\n  assign y = a & b; // <ok>\nendmodule\n```");
  const s = f.svg();
  assert(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assertEquals((s.match(/<tspan /g) ?? []).length, 3);
  assert(s.includes("assign y = a &amp; b; // &lt;ok&gt;"));
  assert(!/fill="#|stroke="#/.test(s), "no colour is set outside themes/");
  assertEquals((await f.png()).type, "image/png");
  assertEquals(rastered, s);
});

Deno.test("code with backticks gets a longer fence; code that would end verbatim is refused, not altered", () => {
  assertEquals(codeFormats("c", "", () => "a ``` b", null).markdown(), "````\na ``` b\n````");
  let threw = false;
  try { codeFormats("c", "", () => "x \end{verbatim} y", null).latex(); } catch { threw = true; }
  assert(threw);
  threw = false;
  try { codeFormats("c", "", () => null, null).svg(); } catch { threw = true; }
  assert(threw);
});

Deno.test("code svg expands tabs and grows with the longest line and the line count", () => {
  const a = codeSvg("ab"), b = codeSvg("abcd\nx\ty");
  const w = (s) => +/width="(\d+)"/.exec(s)[1], h = (s) => +/height="(\d+)"/.exec(s)[1];
  assert(w(b) > w(a));
  assert(h(b) > h(a));
  assert(b.includes("x  y"));
});

Deno.test("a slide copies its own Markdown, references its picture in LaTeX, and exports the drawn slide", async () => {
  const md = "\n# Title\n\n- one\n";
  const pic = '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"/>';
  const f = slideFormats(3, "deck", () => md, () => pic, raster);
  assertEquals(f.markdown(), "# Title\n\n- one");
  assertEquals(f.latex(), "\includegraphics{deck-slide-3}");
  assertEquals(f.svg(), pic);
  assertEquals((await f.png()).type, "image/png");
  let threw = false;
  try { slideFormats(1, "deck", () => null, () => null, raster).markdown(); } catch { threw = true; }
  assert(threw);
});

Deno.test("a slide svg stands alone: the deck's css and roles inside, sized from the slide's viewBox", () => {
  const slide = '<svg xmlns="http://www.w3.org/2000/svg" data-marpit-svg="" viewBox="0 0 960 540"><foreignObject width="960" height="540"><section xmlns="http://www.w3.org/1999/xhtml">Hi</section></foreignObject></svg>';
  const s = slideSvg(slide, "@import url(x.css); div.marpit > svg > foreignObject > section { a: b > c; } ]]>", "--role-ink:#123");
  assert(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">'));
  assert(s.includes('<div xmlns="http://www.w3.org/1999/xhtml" class="marpit">'));
  assert(s.includes(":root{--role-ink:#123}"));
  assert(s.includes("div.marpit > svg > foreignObject > section { a: b > c; }"));
  assert(!s.includes("@import"), "no remote stylesheet");
  assert(s.includes("]]]]><![CDATA[>"), "a \"]]>\" in the css cannot end the CDATA early");
  assert(s.includes(slide));
});

Deno.test("app mounts Copy and Export on each slide in the list and on code figures", async () => {
  const src = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
  assert(/outputs\.slides\.push\(mountOutputActions\(li, \{ label: \(\) => `\$\{stem\(\)\}-slide-\$\{i \+ 1\}`, formats: slideFormats\(/.test(src));
  assert(/codeFormats\(stem, /.test(src));
  assert(/code: r\.code, lang: r\.lang/.test(src));
  assertEquals((src.match(/dropOutputs\("(slides|figures|others)"\)/g) ?? []).length, 3, "each list ends its old controls when drawn again");
  assert(/destroy\(\) \{ for \(const list of Object\.keys\(outputs\)\) dropOutputs\(list\);/.test(src));
});
