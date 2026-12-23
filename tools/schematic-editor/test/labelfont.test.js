// SCHSTYLE: an element's label is set as a variable (math italic, the default), as upright text, or in monospace.
// The choice is editor data (groups.label_style["element:<id>"].font), never a field of the circuit element.
import { addElement, deleteSelection, extractFragment, labelFontOf, labelFontsOf, LABEL_FONTS, newDoc, parse, pasteFragment,
  serialize, setElementLabel, setElementLabelFont } from "../src/doc.js";
import { drawing, exportSvg } from "../src/export.js";
import { fontTex, labelItems, texNeeded } from "../src/labels.js";
import { texOf } from "../../shared/src/editor/typeset.js";
import { assert, assertEquals, assertThrows, pack } from "./helpers.js";

const fake = (asked) => ({ get: (tex) => { asked?.push(tex); return { ok: true, width: 1000, left: 0, height: 700, depth: 200, nodes: [] }; } });

function labelled(text) {
  const made = addElement(newDoc(), pack, "not_gate", [0, 0]);
  const id = made.doc.elements[0].id;
  return { id, key: `element:${id}`, doc: setElementLabel(made.doc, id, text) };
}
const elementTex = (doc) => labelItems(doc, pack).find((i) => i.kind === "element").tex;

Deno.test("the font list is variable, text and mono, and variable is the default", () => {
  assertEquals(LABEL_FONTS, ["variable", "text", "mono"]);
  const { key, doc } = labelled("R1");
  assertEquals(labelFontOf(doc, key), "variable");
});

Deno.test("text and mono set the element label upright or in monospace; variable keeps today's TeX", () => {
  const { id, key, doc } = labelled("R1");
  assertEquals(elementTex(doc), texOf("R1"));
  const text = setElementLabelFont(doc, [id], "text");
  assertEquals(labelFontOf(text, key), "text");
  assertEquals(elementTex(text), "\\text{R1}");
  assert(texNeeded(text, pack).includes("\\text{R1}"), "the typesetter is asked for the styled TeX");
  const mono = setElementLabelFont(text, [id], "mono");
  assertEquals(elementTex(mono), "\\texttt{R1}");
  const back = setElementLabelFont(mono, [id], "variable");
  assertEquals(elementTex(back), texOf("R1"));
  assertEquals(back.groups?.label_style?.[key], undefined, "the default leaves no entry behind");
});

Deno.test("the setter is pure and rejects unknown fonts", () => {
  const { id, key, doc } = labelled("R1");
  setElementLabelFont(doc, [id], "text");
  assertEquals(labelFontOf(doc, key), "variable", "the input document is unchanged");
  assertThrows(() => setElementLabelFont(doc, [id], "comic"), /font/);
});

Deno.test("plain words are escaped; text written with $ is taken as typed", () => {
  assertEquals(fontTex("R_1", "text"), "\\text{R\\_1}");
  assertEquals(fontTex("R_1", "mono"), "\\texttt{R\\_1}");
  assertEquals(fontTex("R1", "variable"), texOf("R1"));
  assertEquals(fontTex("$A_0$", "text"), texOf("$A_0$"));
  assertEquals(fontTex("$A_0$", "mono"), "A_0");
});

Deno.test("a file keeps the font; an unknown stored font loads as variable", () => {
  const { id, key, doc } = labelled("R1");
  const saved = serialize(setElementLabelFont(doc, [id], "text"), pack);
  assertEquals(labelFontOf(parse(saved).doc, key), "text");
  const bad = saved.replace(/"text"/, '"comic"');
  assert(bad !== saved, "the stored value was found");
  assertEquals(labelFontOf(parse(bad).doc, key), "variable");
});

Deno.test("copy and paste carry the font to the new element; delete removes it", () => {
  const { id, key, doc } = labelled("R1");
  const styled = setElementLabelFont(doc, [id], "mono");
  const frag = extractFragment(styled, pack, { elements: [id] });
  const pasted = pasteFragment(styled, pack, frag, [4, 0]);
  const newId = pasted.selection.elements[0];
  assert(newId !== id, "a fresh id");
  assertEquals(labelFontOf(pasted.doc, `element:${newId}`), "mono");
  assertEquals(labelFontOf(pasted.doc, key), "mono", "the original is untouched");
  const gone = deleteSelection(pasted.doc, pack, { elements: [newId] });
  assertEquals(gone.groups?.label_style?.[`element:${newId}`], undefined);
});

Deno.test("the drawing asks the typesetter for the styled TeX, so screen and exports follow it", () => {
  const { id, doc } = labelled("R1");
  const asked = [];
  drawing(setElementLabelFont(doc, [id], "text"), pack, { typeset: fake(asked) });
  assert(asked.includes("\\text{R1}"), "drawing used the styled TeX");
});

Deno.test("labelFontsOf reports one font, or mixed for a group", () => {
  const made = addElement(newDoc(), pack, "not_gate", [0, 0]);
  const a = made.doc.elements[0].id;
  const second = addElement(made.doc, pack, "not_gate", [8, 0]);
  const b = second.doc.elements.find((e) => e.id !== a).id;
  let doc = setElementLabelFont(second.doc, [a, b], "text");
  assertEquals(labelFontsOf(doc, [a, b]), { font: "text", mixed: false });
  doc = setElementLabelFont(doc, [a], "mono");
  assertEquals(labelFontsOf(doc, [a, b]), { font: "", mixed: true });
});

Deno.test("the SVG export draws the element label in the chosen font", () => {
  const { id, doc } = labelled("R1");
  const typesetFake = { get: (tex) => ({ ok: true, width: 1000, left: 0, height: 700, depth: 200, nodes: [{ tag: "path", attrs: [["d", tex]], children: [] }] }) };
  const svg = (d) => exportSvg(d, pack, { typeset: typesetFake });
  assert(svg(setElementLabelFont(doc, [id], "mono")).includes('d="\\texttt{R1}"'), "monospace in the SVG");
  assert(svg(setElementLabelFont(doc, [id], "text")).includes('d="\\text{R1}"'), "upright text in the SVG");
  assert(svg(doc).includes(`d="${texOf("R1")}"`), "variable is the default, as before");
});
