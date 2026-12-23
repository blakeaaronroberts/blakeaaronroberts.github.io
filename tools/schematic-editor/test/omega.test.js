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
  // The editor's real undo: the shared history with JSON snapshots, as app.js builds it.
  const h = snapshotHistory(10);
  const MU = "220 $\\mu$F";
  const changed = D.setElementLabel(doc, doc.elements[0].id, MU);
  h.push(doc);
  const undone = h.undo(changed);
  assert(undone, "undo gives the value before the edit");
  assertEquals(undone.elements[0].label, OHMS, "undo brings back 140 Omega");
  const redone = h.redo(undone);
  assertEquals(redone.elements[0].label, MU, "redo brings back the mu label");
  assertEquals(h.undo(redone).elements[0].label, OHMS, "a second undo still has Omega");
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

// Every Greek letter (the TeX command and the typed character) and the common symbols. Each must have real MathJax
// output in fixtures/mathjax.json and export: a missing capture or a font refusal fails here, it is never skipped.
const GREEK = ["Gamma", "Delta", "Theta", "Lambda", "Xi", "Pi", "Sigma", "Upsilon", "Phi", "Psi", "Omega",
  "alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "nu", "xi",
  "pi", "rho", "sigma", "tau", "upsilon", "phi", "chi", "psi", "omega", "varepsilon", "vartheta", "varphi"];
const SYMBOLS = ["pm", "times", "le", "ge", "approx", "infty", "rightarrow"].map((c) => `$\\${c}$`).concat(["$^\\circ$", "Ω", "µ", "°", "±", "→"]);

Deno.test("every Greek letter, and operators, arrows and units, in an element label export", () => {
  const labels = [...GREEK.map((g) => `$\\${g}$`), ...SYMBOLS, OHMS, "100 $\\mu$F"];
  for (const label of labels) {
    const item = labelItems(withResistor(label), pack).find((i) => i.kind === "element");
    const ts = typeset.get(item.tex);
    assert(ts, `${JSON.stringify(label)} (TeX ${JSON.stringify(item.tex)}) has no captured MathJax output`);
    assert(ts.ok, `${JSON.stringify(label)}: ${ts.error}`);
    const svg = exportSvg(withResistor(label), pack, { typeset });
    assert(svg.includes("<path") && !svg.includes("<text"), `${JSON.stringify(label)} exports as paths`);
  }
});

Deno.test("an element label with a missing glyph is refused, so the loop above can fail", () => {
  const label = "$\\Omega$";
  const tex = labelItems(withResistor(label), pack).find((i) => i.kind === "element").tex;
  const broken = new Map(typeset);
  broken.set(tex, parseTypeset('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -657 100 657"><text>Ω</text></svg>'));
  let threw = null;
  try { exportSvg(withResistor(label), pack, { typeset: broken }); } catch (e) { threw = e; }
  assert(threw && /STIX2/.test(threw.message), `export refuses the label: ${threw?.message}`);
});

Deno.test("the font refusal names the character and its code point", () => {
  const r = parseTypeset('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -657 100 657"><text x="0" y="0">Ω</text></svg>');
  assert(!r.ok && r.error.includes("U+03A9") && r.error.includes("Ω"), r.error);
});
