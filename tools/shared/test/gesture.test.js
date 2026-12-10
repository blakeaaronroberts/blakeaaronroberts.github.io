// The shared drag gesture (EC1.4): one history step per drag, only if the document changed; cancel restores.
import { createHistory } from "../src/history.js";
import { boxRect, createGesture, exceeds, moveDelta, panDelta, resizeDeltas } from "../src/editor/gesture.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function rig() {
  let doc = { n: 0 };
  const history = createHistory({ encode: JSON.stringify, decode: JSON.parse });
  const g = createGesture({ history, getDoc: () => doc, setDoc: (d) => { doc = d; } });
  return { g, history, get doc() { return doc; } };
}

Deno.test("many previews, one history step", () => {
  const r = rig();
  r.g.begin("move", r.doc);
  for (let i = 1; i <= 5; i++) r.g.preview({ n: i });
  const done = r.g.end();
  assert(done.changed && done.kind === "move" && done.base.n === 0);
  assert(r.history.depth === 1, `depth ${r.history.depth}`);
  eq(r.history.undo(r.doc), { n: 0 });
});

Deno.test("no change, no step, and the document is back at base", () => {
  const r = rig();
  r.g.begin("resize", r.doc);
  r.g.preview({ n: 3 }); r.g.preview({ n: 0 });
  const done = r.g.end();
  assert(!done.changed && r.history.depth === 0 && r.doc.n === 0);
});

Deno.test("a drag with no document (pan, box) never writes history or the document", () => {
  const r = rig();
  r.g.begin("box", null, { start: [0, 0] });
  const done = r.g.end();
  assert(!done.changed && r.history.depth === 0);
  r.g.begin("pan", null, { x: 0, y: 0 });
  assert(r.g.cancel() && r.history.depth === 0);
});

Deno.test("cancel restores base and records nothing", () => {
  const r = rig();
  r.g.begin("move", r.doc);
  r.g.preview({ n: 9 });
  assert(r.g.active && r.g.kind === "move");
  assert(r.g.cancel() && r.doc.n === 0 && r.history.depth === 0 && !r.g.active);
  assert(r.g.end() === null && !r.g.cancel());
});

Deno.test("a tool's own gesture on the same contract: two drags are two steps", () => {
  const r = rig();
  for (const kind of ["segment", "wire-end"]) {
    const base = r.doc;
    r.g.begin(kind, base, { moved: false });
    r.g.preview({ n: base.n + 1 });
    r.g.end();
  }
  assert(r.history.depth === 2);
});

Deno.test("built-in helpers", () => {
  const ctx = { x: 10, y: 10 };
  eq(panDelta(ctx, 15, 7), [5, -3]); eq(panDelta(ctx, 15, 7), [0, 0]);
  eq(boxRect([5, 1], [2, 4]), { min: [2, 1], max: [5, 4] });
  eq(moveDelta([1, 1], [4.4, 2.6], ([x, y]) => [Math.round(x), Math.round(y)]), [3, 2]);
  assert(exceeds([0, 0], [0.3, 0.4], 0.5) && !exceeds([0, 0], [0.3, 0.3], 0.5));
  eq(resizeDeltas("e", [0, 0], [4, 9]), { dw: 2, dh: 0 });
  eq(resizeDeltas("nw", [0, 0], [-4, -2]), { dw: 2, dh: -1 });
  eq(resizeDeltas("e", [0, 0], [4, 0], { rotation: 90 }), { dw: 0, dh: 0 }, "rotated frame");
  eq(resizeDeltas("e", [0, 0], [0, 4], { rotation: 90 }), { dw: 2, dh: 0 }, "rotated frame");
  eq(resizeDeltas("e", [0, 0], [4, 0], { mirror: true }), { dw: -2, dh: 0 });
});
