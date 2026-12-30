// The shared typeset code (EC1.1): TeX from label text, MathJax SVG to path nodes, the queue, the XML reader. No browser.
import { createTypesetQueue, escapeText, parseTypeset, readsAsMaths, texOf, typesetAll } from "../src/editor/typeset.js";
import { attr, parseXml, walk, writeXml } from "../src/editor/xml.js";
import * as old from "../../schematic-editor/src/mathjax.js";
import * as oldLabels from "../../schematic-editor/src/labels.js";
import * as oldXml from "../../schematic-editor/src/xml.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b) => assert(JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("texOf: maths, words, mixed", () => {
  eq(texOf("$A_0$"), "A_0");
  eq(texOf("A_0"), "A_0");
  eq(texOf("A+B"), "A+B");
  eq(texOf("Clock"), "\\text{Clock}");
  eq(texOf("50% duty"), "\\text{50\\% duty}");
  eq(texOf("gain $K$ here"), "\\text{gain $K$ here}");
  eq(texOf("12"), "\\text{12}");
});

Deno.test("texOf refuses an empty label and an unclosed $", () => {
  for (const bad of ["", "  ", "a $b"]) { let threw = false; try { texOf(bad); } catch { threw = true; } assert(threw, bad); }
});

Deno.test("readsAsMaths and escapeText", () => {
  assert(readsAsMaths("C_{out}") && readsAsMaths("\\alpha") && !readsAsMaths("out") && !readsAsMaths("A_") && !readsAsMaths("{A"));
  eq(escapeText("a_b{c}"), "a\\_b\\{c\\}");
});

const svg = (inner, vb = "0 -750 1000 1000") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" id="x" data-a="1">${inner}</svg>`;

Deno.test("parseTypeset: clean nodes and sizes in em", () => {
  const r = parseTypeset(svg('<g data-mml-node="math" fill="currentColor"><path id="p" d="M0 0L1 1Z" fill="currentColor"/></g>'));
  assert(r.ok);
  eq([r.left, r.width, r.height, r.depth], [0, 1, 0.75, 0.25]);
  eq(r.nodes[0].tag, "g");
  assert(!r.nodes[0].attrs.some(([k]) => k.startsWith("data-")));
  assert(!r.nodes[0].children[0].attrs.some(([k]) => k === "id"));
});

Deno.test("parseTypeset refuses text glyphs, own colours, bad input", () => {
  assert(!parseTypeset(svg("<g><text>x</text></g>")).ok);
  assert(/colour/.test(parseTypeset(svg('<g><path d="M0 0" fill="red"/></g>')).error));
  assert(!parseTypeset("<svg").ok);
  assert(!parseTypeset("<svg></svg>").ok);
});

Deno.test("parseTypeset: a stretched piece becomes a clipped rect", () => {
  const r = parseTypeset(svg('<g><svg x="0" y="0" width="500" height="60" viewBox="0 0 500 60"><path d="M0 0L800 0L800 60L0 60Z"/></svg></g>'));
  assert(r.ok);
  const rect = r.nodes[0].children[0];
  eq(rect.tag, "rect");
  eq(attr(rect, "width"), "500");
});

Deno.test("typesetAll skips what the cache holds", async () => {
  const cache = new Map([["a", { ok: true }]]);
  eq(await typesetAll(["a"], cache), false);
});

Deno.test("typeset queue: one run at a time, reruns when asked again", async () => {
  const cache = new Map();
  let want = ["a"], redraws = 0, runs = 0;
  const request = createTypesetQueue({ needed: () => { runs++; return want; }, cache, redraw: () => redraws++ });
  cache.set("a", { ok: true });
  await request();
  eq([runs, redraws], [1, 0]);   // nothing new: no typeset, no redraw
  const p1 = request(), p2 = request();   // the second arrives while the first runs
  await Promise.all([p1, p2]);
  assert(runs >= 2);
});

Deno.test("xml: round trip, text refused outside title/desc/metadata", () => {
  const n = parseXml('<svg a="1"><title>t &amp; u</title><g><path d="M0 0"/></g></svg>');
  eq(attr(n, "a"), "1");
  assert(writeXml(n).includes("t &amp; u"));
  let tags = 0; walk(n, () => tags++); eq(tags, 5);
  let threw = false; try { parseXml("<svg>hi</svg>"); } catch { threw = true; } assert(threw);
  eq(parseXml("<svg>hi</svg>", ["svg"]).children[0].text, "hi");
});

Deno.test("old schematic paths re-export the shared code", () => {
  assert(old.typesetAll === typesetAll && oldLabels.texOf === texOf && oldLabels.parseTypeset === parseTypeset);
  assert(oldXml.parseXml === parseXml && oldXml.writeXml === writeXml);
  assert(typeof old.loadMathJax === "function" && /^\/assets\/vendor\//.test(old.MATHJAX_URL) && old.MATHJAX_SRI);
});
