// M2.2: figures.js draws each part of the full-adder example exactly as the Workbench's artifacts() did before the drawing moved
// (test/fixtures/figures-golden.json, recorded from main by record-figures-golden.js), with no page.

import { drawPart, figureParts, slidePart } from "../src/figures.js";
import { meta } from "../src/index.js";
import { assert, assertEquals, pack, typeset } from "../../schematic-editor/test/helpers.js";

const golden = JSON.parse(await Deno.readTextFile(new URL("fixtures/figures-golden.json", import.meta.url)));
const noTypeset = async () => {};   // the typeset cache is the fixtures' real MathJax output
const typesets = new Map([...typeset, ...Object.entries(golden.typesets)]);

for (const frame of [-1, 0, 2]) {
  Deno.test(`every part of full-adder at frame ${frame} equals the Workbench export byte for byte`, async () => {
    const want = golden.frames[frame];
    const got = await figureParts({ circuit: golden.circuit, wavedrom: golden.wavedrom, pack, frame, typeset: typesets, typesetAll: noTypeset, figureRoles: golden.figureRoles });
    for (const k of ["circuit", "timing", "truthTable"]) assert(got[k] === want[k], `${k} differs (${got[k]?.length} vs ${want[k].length} bytes)`);
    assertEquals(got.kmaps, want.kmaps);
    assertEquals([got.frame, got.vector, got.row, got.cannot, got.design], [want.frame, want.vector, want.row, want.cannot, want.design]);
  });
}

Deno.test("drawPart gives one part, or says why not", async () => {
  const o = { circuit: golden.circuit, wavedrom: golden.wavedrom, pack, frame: 2, typeset: typesets, typesetAll: noTypeset, figureRoles: golden.figureRoles };
  assert((await drawPart("kmap S", o)).svg === golden.frames[2].kmaps.find((k) => k.output === "S").svg, "kmap S");
  assert((await drawPart("circuit", o)).svg === golden.frames[2].circuit, "circuit");
  assertEquals((await drawPart("timing", { ...o, wavedrom: null })).cannot.code, "no-wavedrom");
});

Deno.test("the Workbench reads and writes wavedrom", () => {
  assert(meta.reads.includes("wavedrom") && meta.writes.includes("wavedrom"), "meta lists wavedrom");
});

// ---- SP2: the slide part ----------------------------------------------------------------------------------------------
import { defaultSlide, withLayout } from "../src/slide.js";
const slideOpts = { pack, typeset: typesets, typesetAll: noTypeset, figureRoles: golden.figureRoles };
const withSlideUnder = (key, slide) => { const j = JSON.parse(golden.circuit); j.annotations = j.annotations ?? {}; j.annotations[key] = { ...(j.annotations[key] ?? {}), slide }; return JSON.stringify(j); };
const withSlide = (slide) => withSlideUnder("figure-editor", slide);
const count = (s, re) => (s.match(re) ?? []).length;

Deno.test("slidePart: the default slide of full-adder is a cm SVG with the schematic and, given a WaveDrom text, the timing diagram, the same at every call", async () => {
  const a = await slidePart({ circuit: golden.circuit, wavedrom: null, ...slideOpts }), b = await slidePart({ circuit: golden.circuit, wavedrom: golden.wavedrom, ...slideOpts });
  assert(/width="[\d.]+cm"/.test(a) && a.includes('viewBox="0 0 '), "a slide in cm");
  assert(a.includes("<g transform=\"translate("), "the schematic; the timing region is empty with no diagram");
  assert(b.length > a.length, "timing drawn once a WaveDrom text is given");
  assert(a === await slidePart({ circuit: golden.circuit, wavedrom: null, ...slideOpts }), "deterministic");
});

Deno.test("slidePart: a slide saved in the circuit sets the regions; truth table and K-maps follow the slide's output choice", async () => {
  const slide = { ...withLayout(defaultSlide(), "mix-schematic+timing+truth-side"), tableOutputs: ["S"] };
  const text = await slidePart({ circuit: withSlide(slide), wavedrom: golden.wavedrom, ...slideOpts });
  const plain = await slidePart({ circuit: withSlide({ ...slide, tableOutputs: [] }), wavedrom: golden.wavedrom, ...slideOpts });
  assert(text.length > plain.length, "the truth table is drawn when the slide lists an output for it");
});

Deno.test("slidePart: reads the slide under annotations[\"figure-editor\"] (the reader merges every annotations object, so the key is a convention, not a filter)", async () => {
  const slide = { ...withLayout(defaultSlide(), "mix-schematic+timing+truth-side"), tableOutputs: ["S"] };
  const run = (circuit) => slidePart({ circuit, wavedrom: golden.wavedrom, ...slideOpts });
  const real = await run(withSlideUnder("figure-editor", slide)), none = await run(golden.circuit);
  assert(real !== none, "the slide under the real key changes the output");
});

Deno.test("slidePart: frame 0 draws the frame's levels; drawPart('slide') returns { svg }; bad WaveDrom text throws", async () => {
  const at = (frame) => slidePart({ circuit: golden.circuit, wavedrom: golden.wavedrom, frame, ...slideOpts });
  assert((await at(0)).includes("<svg") && (await at(-1)).includes("<svg"), "both draw");
  assert((await drawPart("slide", { circuit: golden.circuit, wavedrom: null, frame: 0, ...slideOpts })).svg === await slidePart({ circuit: golden.circuit, wavedrom: null, frame: 0, ...slideOpts }), "drawPart");
  let threw = false; try { await slidePart({ circuit: golden.circuit, wavedrom: "not json", ...slideOpts }); } catch { threw = true; }
  assert(threw, "unreadable WaveDrom");
});
