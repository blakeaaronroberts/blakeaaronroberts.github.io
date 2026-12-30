// BDHOT1 step 5: alignment of dragged boxes (align.js).
import { alignDelta, alignLines, around } from "../src/editor/align.js";
const eq = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const box = (x, y, w = 60, h = 60) => ({ min: [x, y], max: [x + w, y + h] });

Deno.test("around: the box round several, none for none", () => { eq(around([box(0, 0), box(100, 20)]), { min: [0, 0], max: [160, 80] }); eq(around([]), null); });

Deno.test("alignDelta: nearest line within reach, one axis at a time, else the grid", () => {
  eq(alignDelta(box(200, 100), [box(0, 4)], [3, -97], [0, -100], 5), [0, -96]);
  eq(alignDelta(box(200, 100), [box(0, 4)], [3, -80], [0, -80], 5), [0, -80], "out of reach");
  eq(alignDelta(box(0, 0, 40), [box(103, 300)], [111, 0], [110, 0], 3), [113, 0], "centre to centre");
  eq(alignDelta(box(0, 0), [], [3, 3], [0, 0], 5), [0, 0]);
});

Deno.test("alignLines: edges and centres, one line per place, joining the boxes", () => {
  eq(alignLines(box(200, 0), [box(0, 0)]), [{ from: [0, 0], to: [260, 0] }, { from: [0, 60], to: [260, 60] }, { from: [0, 30], to: [260, 30] }]);
  eq(alignLines(box(200, 0, 60, 40), [box(0, 0), box(400, 0)]), [{ from: [0, 0], to: [460, 0] }], "two neighbours, one line");
  eq(alignLines(box(60, 200), [box(0, 0)]), [{ from: [60, 0], to: [60, 260] }], "an edge meets the opposite edge");
  eq(alignLines(box(30, 200, 100), [box(0, 0)]), [], "an edge on a centre is no line");
});
