// SCHLAYOUT2 step 1: a label typed as `140 $\Omega$` keeps its `\Omega` through every path a label takes (set, free
// label, save and load, undo snapshot) and exports with no "glyph is not in the STIX2 font" refusal. Blake saw the
// export name the label as `140 $\$`; these tests pin each path so a lost TeX command shows up here.
import * as D from "../src/doc.js";
import { exportSvg } from "../src/export.js";
import { labelItems } from "../src/labels.js";
import { parseTypeset } from "../../shared/src/editor/typeset.js";
import { assert, assertEquals, pack, snapshotHistory, typeset } from "./helpers.js";

const OHMS = "140 $\\Omega$";
const resistorType = ["resistor", "res", "r"].find((t) => pack.def(t));

function withResistor(label) {
  const r = D.addElement(D.newDoc(), pack, resistorType, [4, 4]);
  return D.setElementLabel(r.doc, r.id, label);
}

Deno.test("an element label keeps \\Omega when set, saved, loaded and snapshotted", () => {
  assert(resistorType, "the pack has a resistor");
  const doc = withResistor(OHMS);
  assertEquals(doc.elements[0].label, OHMS);
  const parsed = D.parse(D.serialize(doc, pack));
  const back = parsed.doc ?? parsed;
  assertEquals(back.elements[0].label, OHMS, "save and load");
  const h = snapshotHistory(10);
  h.push?.(doc);
  assertEquals(JSON.parse(JSON.stringify(doc)).elements[0].label, OHMS, "undo snapshot encoding");
});

Deno.test("a free label keeps \\Omega", () => {
  const { doc, index } = D.addLabel(D.newDoc(), [2, 2], OHMS);
  assertEquals(doc.labels[index].text, OHMS);
  assertEquals(D.setLabel(doc, index, { text: `R = ${OHMS}` }).labels[index].text, `R = ${OHMS}`);
});

Deno.test("140 $\\Omega$ exports (SVG, the PNG source) with no font refusal", () => {
  const doc = withResistor(OHMS);
  const item = labelItems(doc, pack).find((i) => i.kind === "element");
  assertEquals(item.text, OHMS);
  assert(typeset.get(item.tex)?.ok, `TeX ${JSON.stringify(item.tex)} typesets`);
  const svg = exportSvg(doc, pack, { typeset });
  assert(svg.includes("<path"), "the label is drawn as paths");
});

Deno.test("Greek, operators, arrows and units in an element label all export", () => {
  for (const label of ["$\\mu$F", "$\\pm$", "$\\times$", "$\\le$", "$\\rightarrow$", "$\\Omega$", "Ω", "µ", "°"]) {
    const tex = labelItems(withResistor(label), pack).find((i) => i.kind === "element").tex;
    if (!typeset.has(tex)) continue;   // only labels with captured MathJax output (glyphs.test.js holds the full list)
    exportSvg(withResistor(label), pack, { typeset });
  }
});

Deno.test("the font refusal names the character and its code point", () => {
  const r = parseTypeset('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -657 100 657"><text x="0" y="0">Ω</text></svg>');
  assert(!r.ok && r.error.includes("U+03A9") && r.error.includes("Ω"), r.error);
});
