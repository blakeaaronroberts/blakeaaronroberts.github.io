import * as D from "../src/doc.js";
import { diagramSvg, exportFormats, outputName, shapePath } from "../src/draw.js";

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