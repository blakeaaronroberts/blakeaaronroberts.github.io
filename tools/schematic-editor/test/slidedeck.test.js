// M2.7: the Workbench's slide exported as a Slides deck. The deck parses back through shared/figure-ref.js and the `layout`
// directive, renders through Slides' own deck code with every figure in the region it came from, and sits in the project ZIP layout.
import { deckEntries, deckSourceName, slideDeck } from "../src/slidedeck.js";
import { projectZip } from "../src/projectfiles.js";
import { targetList } from "../src/export-dialog.js";
import { figureBlocks, parseFigure } from "../../shared/src/figure-ref.js";
import { cleanSlide, defaultSlide, LAYOUTS, withLayout } from "../../shared/src/slide-layout.js";
import { readZip } from "../../shared/src/zip-read.js";
import { checkProject } from "../../shared/src/project.js";
import { Marp } from "../../slides/src/third_party/marp/marp.js";
import { createDeck } from "../../slides/src/deck.js";
import { openDeckZip } from "../../slides/src/bundle.js";
import { drawFigure, loadFigures } from "../../slides/src/figures.js";
import { assert, assertEquals, pack, typeset } from "./helpers.js";

const here = new URL(".", import.meta.url);
const theme = await Deno.readTextFile(new URL("../../slides/src/marp-theme.css", here));
const marp = createDeck(Marp, theme);
const circuit = await Deno.readTextFile(new URL("../examples/full-adder.json", here));
const wavedrom = JSON.stringify({ signal: [{ name: "A", wave: "0101" }, { name: "B", wave: "0011" }, { name: "Cin", wave: "0000" }] });
const all = { source: "full-adder", frames: 4, selected: -1, timing: true, truth: true, kmaps: ["S", "Cout"] };
const slideOf = (layout, format = "16:9") => withLayout({ ...defaultSlide(), format }, layout);
const KIND = { schematic: "circuit", timing: "timing", truth: "truth", kmap: "kmap" };

Deno.test("all 73 layouts, both formats: Slides reads the layout, places every figure in the region it came from, no problem", () => {
  assertEquals(Object.keys(LAYOUTS).length, 73);
  for (const format of ["16:9", "4:3"]) for (const id of Object.keys(LAYOUTS)) {
    const slide = slideOf(id, format), deck = slideDeck({ ...all, slide });
    const r = marp.render(deck.markdown), L = r.layouts[0];
    assertEquals(r.layouts.length, 1, `${id}: one slide`);
    assertEquals([L.layout, L.format], [id, format], `${id} ${format}: layout and format`);
    assertEquals(L.problems, [], `${id} ${format}: problems`);
    const wanted = slide.regions.filter((g) => g.kind !== "text");
    const placed = L.regions.filter((g) => g.figure !== null);
    assertEquals(placed.map((g) => g.id), wanted.map((g) => g.id), `${id}: the regions that hold a figure`);
    assertEquals(placed.map((g) => g.figure), wanted.map((_, i) => i), `${id}: figure i is in region i`);
    assertEquals(r.figures.map((f) => f.ref.show.view), wanted.map((g) => KIND[g.kind]), `${id}: the view matches the region's kind`);
    assertEquals(L.regions.filter((g) => g.text).length, 0, `${id}: no text is written`);
  }
});

Deno.test("the blocks parse back to the refs that were meant, through figure-ref.js, with a frame only where there are frames", () => {
  const d = slideDeck({ ...all, slide: slideOf("mix-schematic+timing+truth+kmap-grid"), selected: 2 });
  const blocks = figureBlocks(d.markdown);
  assert(blocks.length === 4 && blocks.every((b) => b.ref && !b.errors.length), "four blocks, each valid");
  assertEquals(blocks.map((b) => b.ref), d.slides[0].refs);
  assertEquals(blocks.map((b) => b.ref.frame), [2, 2, 2, 2], "the frame shown now");
  assertEquals(blocks[3].ref.show, { view: "kmap", arg: "S" });
  const none = figureBlocks(slideDeck({ ...all, frames: 0, slide: slideOf("side") }).markdown);
  assert(none.every((b) => b.ref.frame === undefined), "no frame in a circuit with none");
});

Deno.test("one slide per frame when chosen: n slides, frame i on slide i, a region's own frame kept", () => {
  const d = slideDeck({ ...all, slide: slideOf("mix-schematic+truth-side"), perFrame: true });
  assertEquals(d.slides.length, 4);
  assertEquals(d.slides.map((s) => s.refs.map((r) => r.frame)), [[0, 0], [1, 1], [2, 2], [3, 3]]);
  const r = marp.render(d.markdown);
  assertEquals(r.layouts.map((l) => l.layout), Array(4).fill("mix-schematic+truth-side"));
  assertEquals(r.figures.map((f) => f.ref.frame), [0, 0, 1, 1, 2, 2, 3, 3]);
  assertEquals(figureBlocks(d.markdown).length, 8);
  const grid = slideDeck({ ...all, slide: slideOf("grid"), perFrame: true }), g = marp.render(grid.markdown);
  assertEquals(grid.slides[2].refs.map((x) => x.frame), [0, 1, 2, 3], "the four regions keep frames 0 to 3 on every slide");
  assertEquals(g.layouts.flatMap((l) => l.problems), []);
  const few = slideDeck({ ...all, frames: 2, slide: slideOf("grid"), perFrame: true });
  assertEquals(few.slides[0].refs.map((x) => x.frame), [0, 1, 0, 0], "a region frame beyond the circuit's frames falls back to the slide's");
});

Deno.test("one slide per frame with no frames gives one slide and says so", () => {
  const d = slideDeck({ ...all, frames: 0, slide: slideOf("over"), perFrame: true });
  assertEquals(d.slides.length, 1);
  assert(d.notes.some((n) => /no/i.test(n) && /frames/.test(n)), d.notes.join("|"));
});

Deno.test("the layout directive is a per-slide comment; show: slide and a front-matter layout are never written; 4:3 sets the size", () => {
  for (const id of Object.keys(LAYOUTS)) {
    const m = slideDeck({ ...all, slide: slideOf(id, "4:3"), perFrame: true }).markdown;
    assert(!/show:\s*slide/.test(m), `${id}: no show: slide`);
    assert(!/^layout:/m.test(m), `${id}: no front-matter layout`);
    assert(/^size: 4:3$/m.test(m) && m.split("<!-- _layout: ").length - 1 === 4, `${id}: size and four comments`);
  }
  assert(!/^size:/m.test(slideDeck({ ...all, slide: slideOf("over") }).markdown), "16:9 sets no size");
});

Deno.test("a custom layout exports one show: slide ref per slide, no layout comment, no note", () => {
  const custom = cleanSlide({ ...slideOf("over"), layout: "custom", regions: [{ id: "a", kind: "timing", x: 1, y: 6, w: 20, h: 8 }, { id: "b", kind: "schematic", x: 1, y: 14, w: 20, h: 8 }] });
  assertEquals(custom.layout, "custom");
  const d = slideDeck({ ...all, slide: custom });
  assert(!d.markdown.includes("_layout"), "no layout comment");
  assertEquals(d.slides[0].refs, [{ source: "full-adder", show: { view: "slide" } }]);
  assert(/show:\s*slide/.test(d.markdown), "show: slide written");
  assertEquals(d.notes, []);
  const f = slideDeck({ ...all, slide: custom, perFrame: true });
  assertEquals(f.slides.map((x) => x.refs[0].frame), [0, 1, 2, 3], "one slide ref per frame");
});

Deno.test("what cannot be drawn is left out and said: no timing diagram, no truth table, extra K-maps, moved dividers", () => {
  const d = slideDeck({ ...all, timing: false, truth: false, slide: slideOf("mix-schematic+timing+truth+kmap-grid") });
  assertEquals(d.slides[0].refs.map((r) => r.show.view), ["circuit", "kmap"]);
  assert(d.notes.length >= 2 && d.notes.some((n) => /timing/.test(n)) && d.notes.some((n) => /truth/.test(n)), d.notes.join("|"));
  const k = slideDeck({ ...all, slide: slideOf("mix-kmap-side") });
  assertEquals(k.slides[0].refs.map((r) => r.show.arg), ["S"]);
  assert(k.notes.some((n) => /1 K-map/.test(n)), k.notes.join("|"));
  const chosen = slideDeck({ ...all, slide: { ...slideOf("mix-kmap-side"), kmapOutputs: ["Cout"] } });
  assertEquals(chosen.slides[0].refs.map((r) => r.show.arg), ["Cout"], "the slide's own choice of K-map outputs");
  const moved = slideDeck({ ...all, slide: withLayout({ ...slideOf("over"), splits: { h: 40 } }, "over") });
  assert(moved.notes.some((n) => /divider/.test(n)), moved.notes.join("|"));
  assert(!slideDeck({ ...all, slide: slideOf("over") }).notes.length, "a plain layout needs no note");
});

Deno.test("source names parse back as figure sources", () => {
  for (const id of ["full-adder", "my circuit 2", "a/b\\c", "  x  ", "", "é", "-".repeat(80), "ripple[3:0]"]) {
    const name = deckSourceName(id);
    assert(name.length <= 60, `${id}: length`);
    assert(parseFigure(`source: ${name}`).ref?.source === name, `${JSON.stringify(id)} -> ${JSON.stringify(name)} is a source name`);
  }
  assertEquals(deckSourceName("full-adder"), "full-adder");
  assertEquals(deckSourceName("a/b"), "a-b");
});

Deno.test("the deck is a project ZIP with deck/deck.md and deck/sources, and opens in Slides as the same deck, drawing every figure", async () => {
  const source = deckSourceName("full-adder");
  const slide = slideOf("mix-schematic+timing+truth+kmap-grid"), d = slideDeck({ ...all, frames: 1, source, slide, perFrame: true });
  const files = deckEntries({ markdown: d.markdown, source, circuit, wavedrom });
  const { bytes, names } = await projectZip({ name: "full-adder", files, parts: [{ role: "circuit", path: "circuit.json", data: circuit }] });
  assertEquals(names, ["project.json", "circuit.json", "deck/deck.md", "deck/sources/full-adder.json", "deck/sources/full-adder.wavedrom.json"]);
  const zip = await readZip(bytes), chk = await checkProject(zip.files);
  assert(chk.ok, JSON.stringify(chk.problems));
  assertEquals(Object.fromEntries(chk.manifest.files.map((f) => [f.path, f.role])), { "circuit.json": "circuit", "deck/deck.md": "deck", "deck/sources/full-adder.json": "source", "deck/sources/full-adder.wavedrom.json": "source" });
  assertEquals(chk.problems, []);
  const open = await openDeckZip(bytes);
  assertEquals(open.problems, []);
  assertEquals(open.markdown, d.markdown);
  assertEquals([...open.circuits.keys()], [source]);
  assertEquals([...open.waves.keys()], [source]);
  const r = marp.render(open.markdown);
  assertEquals(r.layouts.flatMap((l) => l.problems), []);
  assertEquals(r.figures.map((f) => f.ref), d.slides[0].refs);
  const figures = await loadFigures();
  const ctx = { circuit: open.circuits.get(source), wavedrom: open.waves.get(source), pack, figures, typeset, typesetAll: async () => {}, figureRoles: { ink: "currentcolor", accent: "currentcolor", background: "none" } };
  for (const f of r.figures) { const out = await drawFigure(f.ref, ctx); assert(out.svg?.includes("<svg"), `${JSON.stringify(f.ref)}: ${JSON.stringify(out).slice(0, 120)}`); }
  const again = await projectZip({ name: "full-adder", files, parts: [{ role: "circuit", path: "circuit.json", data: circuit }] });
  assertEquals([...again.bytes], [...bytes], "the same deck gives the same bytes");
});

Deno.test("the Export window lists the Slides target last, only where the Workbench lends the project writer; frames mode shows Figures alone", () => {
  assertEquals(targetList({ project: true, data: true, slides: true }).map((t) => t.id), ["project", "figures", "hardware", "data", "slides"]);
  assertEquals(targetList({ project: false, data: false, slides: false }).map((t) => t.id), ["figures", "hardware"]);
  assertEquals(targetList({ project: true, data: true, slides: true, frames: true }).map((t) => t.id), ["figures"]);
  assertEquals(targetList({ project: true, data: true, slides: true }).find((t) => t.id === "slides").title, "Slides (Markdown)");
});

Deno.test("slidedeck.js imports only tools/shared", async () => {
  const text = await Deno.readTextFile(new URL("../src/slidedeck.js", here));
  const specs = [...text.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1]);
  assertEquals(specs, ["../../shared/src/figure-ref.js", "../../shared/src/slide-layout.js"]);
});
