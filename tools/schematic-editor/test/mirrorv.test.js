// SE3: a vertical mirror next to the horizontal one. It is stored as mirror plus a half turn, so the file format has
// no new field: the same `mirror` and `rotation` the horizontal mirror uses. A flip across the page, top to bottom.

import { addElement, mirrorElements, newDoc, parse, serialize } from "../src/doc.js";
import { place } from "../src/geometry.js";
import { assert, assertEquals, mirrorablePack, pack } from "./helpers.js";

const pts = [[2, 1], [5, -3], [-4, 2]];
const posed = (rotation, mirror) => ({ id: "m1", type: "mux2", at: [10, 20], ...(rotation ? { rotation } : {}), ...(mirror ? { mirror: true } : {}) });
const withEl = (el) => ({ ...newDoc(), elements: [el] });

Deno.test("a vertical mirror turns every point of the symbol top to bottom about its origin, in every pose", () => {
  for (const rotation of [0, 90, 180, 270]) for (const mirror of [false, true]) {
    const el = posed(rotation, mirror);
    const { doc } = mirrorElements(withEl(el), mirrorablePack, ["m1"], "v");
    for (const p of pts) {
      const [x, y] = place(el, p), [x2, y2] = place(doc.elements[0], p);
      assertEquals([x2, y2], [x, 40 - y], `rotation ${rotation}, mirror ${mirror}, point ${p}`);
    }
  }
});

Deno.test("the horizontal mirror still flips left to right in every pose", () => {
  for (const rotation of [0, 90, 180, 270]) for (const mirror of [false, true]) {
    const el = posed(rotation, mirror);
    const { doc } = mirrorElements(withEl(el), mirrorablePack, ["m1"]);
    for (const p of pts) assertEquals(place(doc.elements[0], p), [20 - place(el, p)[0], place(el, p)[1]]);
  }
});

Deno.test("two vertical mirrors are the identity; vertical then horizontal is a half turn", () => {
  const start = withEl(posed(90, false));
  const twice = mirrorElements(mirrorElements(start, mirrorablePack, ["m1"], "v").doc, mirrorablePack, ["m1"], "v").doc;
  assertEquals(twice.elements, start.elements);
  const both = mirrorElements(mirrorElements(start, mirrorablePack, ["m1"], "v").doc, mirrorablePack, ["m1"]).doc;
  for (const p of pts) {
    const [x, y] = place(start.elements[0], p);
    assertEquals(place(both.elements[0], p), [20 - x, 40 - y]);
  }
});

Deno.test("a vertical mirror is refused for an element the pack does not mark mirrorable", () => {
  const r = addElement(newDoc(), pack, "and_gate", [0, 0]);
  const out = mirrorElements(r.doc, { ...pack, mirrorable: () => false }, [r.id], "v");
  assertEquals(out.refused, [r.id]);
  assertEquals(out.doc.elements, r.doc.elements);
});

Deno.test("the vertical mirror is saved with the fields the horizontal one uses, and opens the same", () => {
  const r = addElement(newDoc(), pack, "mux2", [4, 4]);
  const doc = mirrorElements(r.doc, pack, [r.id], "v").doc;
  assertEquals(doc.elements[0].mirror, true);
  assertEquals(doc.elements[0].rotation, 180);
  const text = serialize(doc, pack);
  const back = parse(text).doc;
  assertEquals([back.elements[0].mirror, back.elements[0].rotation], [true, 180]);
  assert(!/vertical|flip/i.test(text), "no new field in the file");
});
