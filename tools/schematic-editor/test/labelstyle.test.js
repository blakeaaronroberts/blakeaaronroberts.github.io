// Each label's own size and position (groups.label_style).
import { drawing } from "../src/export.js";
import { labelStyleOf, setLabelStyle } from "../src/labels.js";
import { addLabel, newDoc } from "../src/doc.js";
import { assert, assertEquals, pack } from "./helpers.js";

const fake = { get: () => ({ ok: true, width: 1000, left: 0, height: 700, depth: 200, nodes: [] }) };

Deno.test("a label's size and offset change where and how big it is drawn", () => {
  const d = addLabel(newDoc(), [0, 0], "A").doc;
  const box = (doc) => drawing(doc, pack, { typeset: fake }).labels[0].box;
  const a = box(d), moved = box(setLabelStyle(d, ["label:0"], { dx: 4, dy: 2 })), big = box(setLabelStyle(d, ["label:0"], { size: 20 }));
  assertEquals([moved.min[0] - a.min[0], moved.min[1] - a.min[1]].map((x) => Math.round(x * 100) / 100), [2, -1]);
  assert(big.max[0] - big.min[0] > a.max[0] - a.min[0], "bigger");
  assertEquals(labelStyleOf(setLabelStyle(setLabelStyle(d, ["label:0"], { dx: 4 }), ["label:0"], { dx: "" }), "label:0"), {});
});
