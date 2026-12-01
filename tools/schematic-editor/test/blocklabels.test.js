// F22.1b: a module block draws its pin names. A block's own label is always in its middle (Blake, 2026-11-30).
// Real MathJax output is not captured for
// these strings, so the typesetter here is synthetic: every string is 0.6 em wide per character.

import { drawing } from "../src/export.js";
import { labelBoxes } from "../src/export.js";
import { labelItems } from "../src/labels.js";
import { parse } from "../src/doc.js";
import { assert, assertEquals, pack } from "./helpers.js";

const demoText = await Deno.readTextFile(new URL("../../shared/test/model/sv_demo.json", import.meta.url));
const fake = new Proxy(new Map(), {
  get(target, key) {
    if (key === "get") return (tex) => ({ ok: true, width: 0.6 * String(tex).replace(/\\[a-z]+|[{}]/g, "").length, left: 0, height: 0.7, depth: 0.2, nodes: [] });
    const v = Reflect.get(target, key); return typeof v === "function" ? v.bind(target) : v;
  },
});
const { doc } = parse(demoText);
const d = drawing(doc, pack, { typeset: fake });

const overlap = (a, b) => a.min[0] < b.max[0] && b.min[0] < a.max[0] && a.min[1] < b.max[1] && b.min[1] < a.max[1];

Deno.test("every pin of a module block is named, as drawn text; an ordinary block's pins are not", () => {
  const names = labelItems(doc, pack).filter((i) => i.kind === "pinname");
  const expected = doc.elements.flatMap((e) => ["left", "right", "top", "bottom"].flatMap((s) => (e.params.pins[s] ?? []).map((p) => `${e.id}.${typeof p === "string" ? p : p.name}`)));
  assertEquals(names.map((i) => i.id).sort(), expected.sort());
  assertEquals(names.every((i) => i.text === i.id.split(".")[1]), true);
  const plain = parse(demoText.replace(/"module": "[a-z_]+",?\s*/g, "")).doc;   // the same blocks, no longer instances
  assertEquals(labelItems(plain, pack).filter((i) => i.kind === "pinname").length, 0);
});

Deno.test("a pin that already has a label keeps that label, with no second name beside it", () => {
  const labelled = structuredClone(doc);
  labelled.elements[0].params.pins.left[0] = { name: "a1", label: "$A_1$" };
  const items = labelItems(labelled, pack);
  assertEquals(items.some((i) => i.kind === "pinname" && i.id === "add.a1"), false);
  assertEquals(items.some((i) => i.kind === "pin" && i.id === "add.a1"), true);
});

Deno.test("pin names are not selectable text", () => {
  assertEquals(labelBoxes(d).some((b) => b.kind === "pinname"), false);
});

Deno.test("a block's label stays in the middle of its block, however long it is", () => {
  const blocks = d.labels.filter((x) => x.kind === "block");
  assert(blocks.length > 0, "block labels are drawn");
  for (const l of blocks) {
    const b = d.elements.find((e) => e.el.id === l.id).box;
    const y = (l.box.min[1] + l.box.max[1]) / 2;
    assert(y > b.min[1] && y < b.max[1], `${l.key} is inside its block`);
  }
});
