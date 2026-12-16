// MARP M2.3: `figure` blocks draw every kind from the full-adder example, say so when they cannot, and set no colour.
// Run: quarto run tools/slides/test/run.js

import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck, figureKey, refOfKey } from "../src/deck.js";
import { drawFigure, figureImg, figureRolesOf, kindOfJson, loadFigures, stemOf, unitOf } from "../src/figures.js";
import { parseFigure } from "../../shared/src/figure-ref.js";
import { assert, assertEquals, pack, typeset } from "../../schematic-editor/test/helpers.js";

const here = new URL(".", import.meta.url);
const circuit = await Deno.readTextFile(new URL("../../schematic-editor/examples/full-adder.json", here));
// A WaveDrom text of the test's own, on the example's input names.
const wavedrom = JSON.stringify({ signal: [{ name: "A", wave: "0101" }, { name: "B", wave: "0011" }, { name: "Cin", wave: "0000" }] });
const figures = await loadFigures();
const ctx = { circuit, wavedrom, pack, figures, typeset, typesetAll: async () => {}, figureRoles: { ink: "currentcolor", accent: "currentcolor", background: "none" } };
const ref = (text) => parseFigure(text).ref;

for (const [show, frame] of [["circuit", -1], ["circuit", 0], ["timing", -1], ["timing", 0], ["truth", -1], ["kmap S", -1], ["kmap Cout", 0], ["slide", -1], ["slide", 0]]) {
  Deno.test(`figure: show ${show} at frame ${frame} of full-adder draws an SVG`, async () => {
    const r = ref(`source: full-adder\nshow: ${show}${frame >= 0 ? `\nframe: ${frame}` : ""}`);
    const out = await drawFigure(r, ctx);
    assert(out.svg?.includes("<svg"), JSON.stringify(out).slice(0, 200));
    assert(out.svg.length > 400, "a drawing, not an empty shell");
  });
}

Deno.test("figure: the circuit is drawn in cm and the other views in px (the PNG size unit)", async () => {
  const unit = async (show) => unitOf((await drawFigure(ref(`source: full-adder\nshow: ${show}`), ctx)).svg);
  assertEquals([await unit("circuit"), await unit("timing"), await unit("truth"), await unit("kmap S")], ["cm", "px", "px", "px"]);
  assertEquals(unitOf((await drawFigure(ref("source: full-adder\nshow: slide"), ctx)).svg), "cm");
});

Deno.test("figure: a missing source, a missing diagram, an unknown output, a frame out of range each say why", async () => {
  const say = async (text, over = {}) => drawFigure(ref(text), { ...ctx, ...over });
  assertEquals((await say("source: nothing", { circuit: undefined })).error, "Source not found: nothing");
  assertEquals((await say("source: full-adder\nshow: timing", { wavedrom: undefined })).cannot.message, "No timing diagram is attached for full-adder.");
  assert((await say("source: full-adder\nshow: kmap Q")).cannot?.message.includes("Q"), "unknown output named");
  assert((await say("source: full-adder\nframe: 99")).cannot?.code === "no-frame", "frame range");
  assert((await say("source: x", { circuit: "not json" })).error, "an unreadable source is an error, not a throw");
});

Deno.test("figure blocks in a deck: listed, drawn by key, and a bad block shows its errors", async () => {
  const deck = createDeck(Marp, await Deno.readTextFile(new URL("../src/marp-theme.css", here)));
  const md = "# T\n\n```figure\nsource: full-adder\nshow: kmap S\n```\n\n---\n\n```figure\nsource: full-adder\nshow: nope\n```\n";
  const first = deck.render(md);
  const key = figureKey(ref("source: full-adder\nshow: kmap S"));
  assertEquals(first.needs, [key]);
  assertEquals(first.figures.map((f) => [f.key, f.line]), [[key, 2]]);
  assertEquals(refOfKey(key), ref("source: full-adder\nshow: kmap S"));
  assert(first.html.includes("Unknown view"), "errors shown");
  const out = await drawFigure(first.figures[0].ref, ctx);
  const second = deck.render(md, new Map([[key, { html: figureImg(out.svg, first.figures[0].ref), svg: out.svg }]]));
  assert(!second.needs.length && second.html.includes("data:image/svg+xml"), "drawn");
});

Deno.test("helpers: JSON kinds, role names, file stems", () => {
  assertEquals([kindOfJson(wavedrom), kindOfJson(circuit), kindOfJson("{")], ["wavedrom", "circuit", null]);
  assertEquals(figureRolesOf((n) => ({ "--fig-ink": " X ", "--fig-rule": "" })[n]), { ink: "X" });
  assertEquals(stemOf(ref("source: full-adder\nshow: kmap S\nframe: 2")), "full-adder-kmap-S-f2");
});

Deno.test("the Slides source and styles set no colour or font by value; only roles", async () => {
  const names = [];
  for await (const e of Deno.readDir(new URL("../src/", here))) if (/\.(js|css)$/.test(e.name)) names.push(`../src/${e.name}`);
  names.push("../slides.css");
  for (const n of names) {
    const text = (await Deno.readTextFile(new URL(n, here))).replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    assert(!/#[0-9a-fA-F]{3,8}\b/.test(text.replace(/&#\d+;/g, "")), `${n}: a hex colour`);
    assert(!/\b(rgba?|hsla?)\(/.test(text), `${n}: an rgb or hsl colour`);
  }
});

Deno.test("figure: show slide of full-adder is the circuit's own slide; a missing source and a frame out of range still say why", async () => {
  const say = (text, over = {}) => drawFigure(ref(text), { ...ctx, ...over });
  const none = await say("source: full-adder\nshow: slide", { wavedrom: undefined }), full = await say("source: full-adder\nshow: slide");
  assert(none.svg && full.svg && full.svg.length > none.svg.length, "the timing region fills when a diagram is attached");
  assertEquals((await say("source: nothing\nshow: slide", { circuit: undefined })).error, "Source not found: nothing");
  assertEquals((await say("source: full-adder\nshow: slide\nframe: 99")).cannot.code, "no-frame");
});

// SL1: an attached timing diagram is drawn by default; `as: code` shows its WaveDrom text instead.
import { figureCode } from "../src/figures.js";

Deno.test("SL1: a timing figure draws the diagram by default and the WaveDrom code with `as: code`", async () => {
  const dflt = await drawFigure(ref("source: full-adder\nshow: timing"), ctx);
  assert(dflt.svg?.includes("<svg") && dflt.code === undefined, "diagram by default");
  const code = await drawFigure(ref("source: full-adder\nshow: timing\nas: code"), ctx);
  assertEquals(code.svg, undefined);
  assertEquals(code.lang, "wavedrom");
  assertEquals(JSON.parse(code.code), JSON.parse(wavedrom));
});

Deno.test("SL1: `as: code` on a circuit shows its JSON; views with no source say so; a missing timing says so", async () => {
  const c = await drawFigure(ref("source: full-adder\nshow: circuit\nas: code"), ctx);
  assertEquals(c.lang, "json");
  assertEquals(JSON.parse(c.code), JSON.parse(circuit));
  assertEquals((await drawFigure(ref("source: full-adder\nshow: truth\nas: code"), ctx)).cannot.code, "no-code");
  assertEquals((await drawFigure(ref("source: full-adder\nshow: timing\nas: code"), { ...ctx, wavedrom: undefined })).cannot.message, "No timing diagram is attached for full-adder.");
});

Deno.test("SL1: the reference round-trips `as`; `as: diagram` is the default and is not written", () => {
  assertEquals(ref("source: a\nshow: timing\nas: code").as, "code");
  assertEquals(ref("source: a\nshow: timing\nas: diagram").as, undefined);
  assert(parseFigure("source: a\nas: pdf").errors.length > 0);
  assertEquals(stemOf(ref("source: a\nshow: timing\nas: code")), "a-timing-code");
});

Deno.test("SL1: the deck shows the code block in preview/export html, escaped, and the drawing otherwise", async () => {
  const deck = createDeck(Marp, await Deno.readTextFile(new URL("../src/marp-theme.css", here)));
  const code = figureCode('{"a":"<b>"}', "wavedrom");
  const r = deck.render("```figure\nsource: x\nshow: timing\nas: code\n```", new Map([[figureKey(ref("source: x\nshow: timing\nas: code")), { html: code }]]));
  assert(r.html.includes('<pre class="slide-code"') && r.html.includes("&lt;b&gt;") && !r.html.includes("<b>"), r.html.slice(0, 300));
  assertEquals(r.figures[0].ref.as, "code");
});
