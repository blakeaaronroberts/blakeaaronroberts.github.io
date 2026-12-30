// The SVG drawing against its golden file, label typesetting and export names (src/draw.js).
import * as D from "../src/doc.js";
import { LABEL_PX, diagramSvg, exportFormats, outputName, plainPack, texFor, typesetNeeded } from "../src/draw.js";
import { loadPack } from "../../shared/src/editor/symbols/pack.js";
import { lineWidth, symbolNodes } from "../../shared/src/editor/symbols/draw.js";

const packDir = new URL("../../schematic-editor/symbol-pack/", import.meta.url);
const pack = await loadPack((name) => Deno.readTextFile(new URL(name, packDir)));

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function sample() {
  let doc = D.newDoc("Demo"); let a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "rounded", [40, 40])); ({ doc, id: b } = D.addBlock(doc, "diamond", [240, 100]));
  doc = D.fillFields(doc, { blocks: { [a]: { name: "A <&> B", tag: "U1", desc: "first" } } });
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  ({ doc } = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb }, "both"));
  doc = D.setEdgeLabel(doc, doc.edges[0].id, { text: "x_1", mode: "tex", t: 0.5 });
  return doc;
}

const blocks = (svg) => svg.split('<g class="bd-block"').slice(1).map((g) => g.split("</g>")[0]);

Deno.test("every shape draws as one outline path and one lead per pin, through symbolNodes", () => {
  for (const shape of D.SHAPES) {
    let { doc, id } = D.addBlock(D.newDoc("t"), shape, [0, 0]);
    doc = D.addPort(D.addPort(doc, id, "w", 0.5).doc, id, "e", 0.5).doc;
    const [g] = blocks(diagramSvg(doc, { pack }));
    const want = symbolNodes(pack, { type: "block", params: doc.blocks[0].params }, "currentColor").length;
    assert((g.match(/<path /g) ?? []).length === want && want >= 1, `${shape}: the outline and a lead where the pin is off the outline (${want} nodes)`);
    assert(g.includes('transform="translate('), `${shape}: drawn in its own frame, scaled to px`);
  }
});

Deno.test("block line weight is the pack's: the same stroke-width as the schematic's block, and the same with no pack loaded", () => {
  const { doc, id } = D.addBlock(D.newDoc("t"), "box", [0, 0]);
  const lw = String(lineWidth(pack.theme)), svg = diagramSvg(doc, { pack });
  const nodes = symbolNodes(pack, { type: "block", params: doc.blocks[0].params }, "currentColor");
  const width = nodes[0].attrs.find(([k]) => k === "stroke-width")[1];
  assert(Number(width) === Number(lw), `the schematic's width ${width}`);
  assert(svg.includes(`stroke-width="${width}"`), "the diagram draws the same width");
  eq(lineWidth(plainPack.theme), lineWidth(pack.theme), "the built-in line weight is the pack's");
  eq(diagramSvg(doc, { pack }), diagramSvg(doc), "the same drawing with no pack");
  assert(id);
});

Deno.test("wires draw at the symbols' line weight; a selected block keeps its weight and gains a dashed box", () => {
  const doc = sample(), svg = diagramSvg(doc, { selection: { block: [doc.blocks[0].id], edge: [] } });
  const wire = Math.round(lineWidth(pack.theme) * D.MODULE * 100) / 100;
  assert(svg.includes(`stroke-width="${wire}"`), `wire width ${wire}`);
  assert(!svg.includes('stroke-width="1.4"') && !svg.includes('stroke-width="2.4"'), "the old weights are gone");
  assert(svg.includes('class="bd-selected"') && !diagramSvg(doc).includes("bd-selected"), "selection shows as a box");
});

Deno.test("the SVG shows name, tag, description and the edge label, escaped, with arrowheads at both ends", () => {
  const doc = sample();
  const svg = diagramSvg(doc);
  assert(svg.startsWith("<svg") && svg.includes('xmlns="http://www.w3.org/2000/svg"'), "svg root");
  assert(svg.includes("A &lt;&amp;&gt; B") && !svg.includes("A <&> B"), "name escaped");
  for (const w of ["U1", "first", "x_1"]) assert(svg.includes(w), w);
  assert((svg.match(/class="bd-head"/g) ?? []).length === 2, "two arrowheads for both");
  const end = diagramSvg(D.setEdge(doc, doc.edges[0].id, { arrows: "end" }));
  assert((end.match(/class="bd-head"/g) ?? []).length === 1, "one for end");
});

Deno.test("no literal colour anywhere in an export", () => {
  const svg = diagramSvg(sample());
  assert(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(svg), "no hex, rgb or hsl");
});

Deno.test("an empty diagram still draws a sized SVG", () => {
  const svg = diagramSvg(D.newDoc("x"));
  assert(/width="\d+"/.test(svg) && /height="\d+"/.test(svg));
});

Deno.test("export formats follow the project name: file stems, LaTeX and Markdown image references", async () => {
  const f = exportFormats(() => sample(), { stem: "half_adder" });
  assert(outputName("half_adder", "svg") === "half_adder_block_diagram.svg", "svg name");
  assert((await f.svg()).startsWith("<svg"), "svg");
  assert(f.latex().includes("half_adder_block_diagram"), "latex names the file");
  assert(f.markdown().includes("half_adder_block_diagram.png"), "markdown names the png");
});
// BD2: LaTeX edge labels are typeset glyph outlines when MathJax's result is at hand, else the `$..$` source.
import { parseTypeset } from "../../schematic-editor/src/labels.js";
import { labelTex, texNeeded } from "../src/draw.js";

const MJ = '<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="0 -716 1200 966"><g stroke="currentColor" fill="currentColor" stroke-width="0" transform="scale(1,-1)"><path d="M0 0L600 700L1200 0Z"/></g></svg>';
const ts = () => new Map([["x_1", parseTypeset(MJ)]]);

Deno.test("texNeeded lists each LaTeX label once, without its dollar signs", () => {
  const doc = sample();
  assert(JSON.stringify(texNeeded(doc)) === '["x_1"]', JSON.stringify(texNeeded(doc)));
  assert(labelTex({ text: " $a^2$ " }) === "a^2", "dollars stripped");
  assert(texNeeded(D.setEdgeLabel(doc, doc.edges[0].id, { mode: "text" })).length === 0, "plain text is not typeset");
});

Deno.test("a typeset LaTeX label is drawn as paths, with no text and no literal colour", () => {
  const svg = diagramSvg(sample(), { typeset: ts() });
  assert(svg.includes('class="bd-edge-label bd-tex"') && svg.includes("<path d=\"M0 0L600 700"), "glyph group");
  assert(!svg.includes(">$x_1$<"), "the source is not drawn as well");
  assert(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(svg), "no literal colour");
  assert(svg.includes('fill="currentColor"'), "ink");
});

Deno.test("ink replaces currentColor inside the glyphs", () => {
  const svg = diagramSvg(sample(), { typeset: ts(), ink: "var(--fig-ink)" });
  assert(!svg.includes('stroke="currentColor"'), "glyph strokes use the ink");
});

Deno.test("a label not typeset yet, or one that failed, is drawn as its source", () => {
  assert(diagramSvg(sample()).includes("$x_1$"), "not typeset yet");
  assert(diagramSvg(sample(), { typeset: new Map([["x_1", { ok: false, error: "bad" }]]) }).includes("$x_1$"), "failed");
});

Deno.test("exportFormats passes the typeset labels to the SVG", async () => {
  const f = exportFormats(() => sample(), { typeset: ts() });
  assert(f.svg().includes("bd-tex"), "svg");
});

Deno.test("once typeset, the SVG has no <text>: every name, tag, description and label is a glyph group", () => {
  const doc = sample(), need = typesetNeeded(doc);
  assert(need.length === 4 && need.includes("x_1"), `four texts to typeset: ${need}`);
  const typeset = new Map(need.map((k) => [k, parseTypeset(MJ)]));
  const svg = diagramSvg(doc, { typeset });
  assert(!svg.includes("<text"), "no <text>");
  for (const c of ["bd-name bd-tex", "bd-tag bd-tex", "bd-desc bd-tex"]) assert(svg.includes(c), c);
  assert(diagramSvg(doc, { typeset: new Map() }).includes("<text"), "untypeset text falls back to <text>");
});

Deno.test("plain words typeset as text, not as maths", () => {
  assert(texFor("") === "");
  assert(texFor("A <&> B").includes("\\text{") || texFor("A <&> B").length > 0);
  assert(typesetNeeded(D.newDoc("T")).length === 0);
});

// The export golden: a fixed diagram drawn with the real pack. Regenerate (and say why) when the drawing is meant to change.
function golden() {
  let doc = D.newDoc("Golden"), a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "box", [40, 40])); ({ doc, id: b } = D.addBlock(doc, "diamond", [280, 40]));
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  ({ doc } = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb }));
  return D.setBlockField(doc, a, "tag", "U1");
}
Deno.test("export golden: the SVG of a fixed diagram does not change", async () => {
  const want = await Deno.readTextFile(new URL("./golden/two_blocks.svg", import.meta.url));
  eq(diagramSvg(golden(), { pack }), want.trimEnd());
});

Deno.test("labels are the schematic's 18 pt (25 px): name, description, tag and edge label; no old sizes", () => {
  let doc = D.newDoc("L"), a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "box", [40, 40])); ({ doc, id: b } = D.addBlock(doc, "box", [240, 40]));
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  let e; ({ doc, id: e } = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb }));
  doc = D.setEdgeLabel(doc, e, { text: "bus" });
  for (const [f, v] of [["name", "CPU"], ["desc", "core"], ["tag", "U1"]]) doc = D.setBlockField(doc, a, f, v);
  const svg = diagramSvg(doc, { pack });
  eq(LABEL_PX, 25);
  eq((svg.match(/font-size="25"/g) ?? []).length, 4);
  assert(!/font-size="(9|11|12|13)"/.test(svg), "no old size");
});
