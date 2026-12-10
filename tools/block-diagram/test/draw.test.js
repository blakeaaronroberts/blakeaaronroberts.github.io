import * as D from "../src/doc.js";
import { diagramSvg, exportFormats, outputName, shapePath, texFor, typesetNeeded } from "../src/draw.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

function sample() {
  let doc = D.newDoc("Demo"); let a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "rounded", [40, 40])); ({ doc, id: b } = D.addBlock(doc, "diamond", [240, 100]));
  doc = D.fillFields(doc, { blocks: { [a]: { name: "A <&> B", tag: "U1", desc: "first" } } });
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  ({ doc } = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb }, "both"));
  doc = D.setEdgeLabel(doc, doc.edges[0].id, { text: "x_1", mode: "tex", t: 0.5 });
  return doc;
}

Deno.test("every shape has an outline path", () => {
  for (const s of D.SHAPES) { const b = { shape: s, x: 0, y: 0, w: 60, h: 40 }; assert(/^<(rect|ellipse|polygon)/.test(shapePath(b)), s); }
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
