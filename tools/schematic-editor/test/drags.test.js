// EC1.4: every drag kind goes through the shared gesture and is exactly ONE undo step; cancel restores.

import { createHistory } from "../../shared/src/history.js";
import { createGesture, resizeDeltas } from "../../shared/src/editor/gesture.js";
import { addElement, addWire, moveSelection, moveWireEnd, moveWireSegment, newDoc, resizeBlock } from "../src/doc.js";
import { orient } from "../src/geometry.js";
import { assert, assertEquals, pack } from "./helpers.js";

const pin = (ref) => ({ kind: "pin", ref });
function rig(start) {
  let doc = start;
  const history = createHistory({ encode: JSON.stringify, decode: JSON.parse });
  const g = createGesture({ history, getDoc: () => doc, setDoc: (d) => { doc = d; } });
  return { g, history, get doc() { return doc; } };
}
function zWire() {
  let doc = newDoc();
  doc = addElement(doc, pack, "and_gate", [0, 0]).doc;
  doc = addElement(doc, pack, "not_gate", [20, 6]).doc;
  return addWire(doc, pack, pin("and1.Y"), pin("not1.A")).doc;
}
const block = () => addElement(newDoc(), pack, "block", [10, 0], 0, { shape: "rect", w: 4, h: 4, pins: { left: ["A"], right: ["Y"] } }).doc;

function dragMany(r, kind, steps) {
  const base = r.doc;
  r.g.begin(kind, base);
  for (const next of steps(base)) r.g.preview(next);
  return r.g.end();
}

Deno.test("move: many previews, one Undo", () => {
  const r = rig(zWire());
  const done = dragMany(r, "move", (b) => [2, 4, 6].map((dx) => moveSelection(b, pack, { elements: ["and1"] }, [dx, 0])));
  assert(done.changed); assertEquals(r.history.depth, 1);
  assertEquals(r.history.undo(r.doc), done.base);
});

Deno.test("resize: many previews, one Undo", () => {
  const r = rig(block());
  const done = dragMany(r, "resize", (b) => [1, 2, 3].map((n) => resizeBlock(b, pack, "blk1", "e", n, 0)));
  assert(done.changed); assertEquals(r.history.depth, 1);
});

Deno.test("segment: many previews, one Undo; back to start is none", () => {
  const r = rig(zWire());
  const done = dragMany(r, "segment", (b) => [1, 2, 3].map((d) => moveWireSegment(b, pack, "w1", 1, d)));
  assert(done.changed); assertEquals(r.history.depth, 1);
  const r2 = rig(zWire());
  dragMany(r2, "segment", (b) => [moveWireSegment(b, pack, "w1", 1, 2), b]);
  assertEquals(r2.history.depth, 0);
});

Deno.test("wire end: many previews, one Undo", () => {
  const r = rig(zWire());
  const done = dragMany(r, "wire-end", (b) => [[18, 8], [18, 10], [16, 10]].map((at) => moveWireEnd(b, pack, "w1", "to", { kind: "point", at })));
  assert(done.changed); assertEquals(r.history.depth, 1);
});

Deno.test("box and pan: no history", () => {
  const r = rig(zWire());
  r.g.begin("box", null); r.g.end();
  r.g.begin("pan", null); r.g.end();
  assertEquals(r.history.depth, 0);
});

Deno.test("cancel restores the document for each document drag", () => {
  const start = zWire();
  const r = rig(start);
  for (const [kind, next] of [
    ["move", (b) => moveSelection(b, pack, { elements: ["and1"] }, [4, 0])],
    ["segment", (b) => moveWireSegment(b, pack, "w1", 1, 2)],
    ["wire-end", (b) => moveWireEnd(b, pack, "w1", "to", { kind: "point", at: [18, 8] })],
  ]) {
    r.g.begin(kind, r.doc); r.g.preview(next(r.doc));
    assert(r.doc !== start); r.g.cancel();
    assert(r.doc === start, kind); assertEquals(r.history.depth, 0);
  }
});

Deno.test("shared resize math matches the schematic's orient for every rotation and mirror", () => {
  for (const rotation of [0, 90, 180, 270]) for (const mirror of [false, true]) for (const h of ["e", "w", "n", "s", "se", "nw"]) {
    const d = [6, -4];
    let local = orient(d, (360 - rotation) % 360, false);
    if (mirror) local = [-local[0], local[1]];
    const dw = Math.round((h.includes("e") ? local[0] : h.includes("w") ? -local[0] : 0) / 2);
    const dh = Math.round((h.includes("n") ? local[1] : h.includes("s") ? -local[1] : 0) / 2);
    const got = resizeDeltas(h, [0, 0], d, { rotation, mirror });
    assertEquals([got.dw, got.dh].map((v) => v + 0), [dw, dh].map((v) => v + 0), `${rotation} ${mirror} ${h}`);
  }
});
