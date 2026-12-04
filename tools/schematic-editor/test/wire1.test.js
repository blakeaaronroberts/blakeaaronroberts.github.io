// WIRE1: runs stay orthogonal and connected when parts, runs and ends move; tees attach; one net highlighted.

import { addElement, addWire, connectedWireIds, hasDiagonal, lint, moveSelection, moveWireEnd, moveWireSegment, netHighlight, newDoc, wireCorners } from "../src/doc.js";
import { connectTouching } from "../src/connect.js";
import { assert, assertEquals, assertThrows, pack } from "./helpers.js";

const pin = (ref) => ({ kind: "pin", ref });
const P = (at) => ({ kind: "point", at });
const corners = (doc, id = "w1") => wireCorners(doc, pack, doc.wires.find((w) => w.id === id));
const orthogonal = (c) => c.every((p, i) => i === 0 || p[0] === c[i - 1][0] || p[1] === c[i - 1][1]);
const sel = (o) => ({ elements: [], wires: [], ports: [], labels: [], ...o });

/** and1.Y at [5,0], not1.A at [16,6]; w1 is drawn the way generated circuits are: every leg "straight", corners [8,0], [8,6]. */
function generated() {
  let doc = newDoc();
  doc = addElement(doc, pack, "and_gate", [0, 0]).doc;
  doc = addElement(doc, pack, "not_gate", [20, 6]).doc;
  return addWire(doc, pack, pin("and1.Y"), pin("not1.A"), [[8, 0], [8, 6]], ["straight", "straight", "straight"]).doc;
}

Deno.test("an axis-aligned wire with straight legs is not diagonal; a slanted one is", () => {
  const doc = generated();
  assertEquals(corners(doc), [[5, 0], [8, 0], [8, 6], [16, 6]]);
  assert(!hasDiagonal(doc, pack, doc.wires[0]));
  const slant = addWire(doc, pack, P([0, 20]), P([3, 23]), [], ["straight"]).doc;
  assert(hasDiagonal(slant, pack, slant.wires[1]));
});

Deno.test("dragging the middle of a generated wire slides that run; the neighbours follow and stay orthogonal", () => {
  const moved = moveWireSegment(generated(), pack, "w1", 1, 2);
  assertEquals(corners(moved), [[5, 0], [10, 0], [10, 6], [16, 6]]);
  assertEquals(moved.wires[0].route, undefined);
  assertEquals([moved.wires[0].from, moved.wires[0].to], ["and1.Y", "not1.A"]);
  const slant = addWire(newDoc(), pack, P([0, 0]), P([6, 3]), [[3, 3]], ["straight", "auto"]).doc;
  assertThrows(() => moveWireSegment(slant, pack, "w1", 0, 1), /diagonal/);
});

Deno.test("moving a part stretches the run next to it: the far corner keeps its place across the wire", () => {
  const doc = generated();
  // not1 moves right 3, up 2: the last run is horizontal, so its corner [8,6] rises to [8,8]; the run grows to x=19.
  assertEquals(corners(moveSelection(doc, pack, sel({ elements: ["not1"] }), [3, 2])), [[5, 0], [8, 0], [8, 8], [19, 8]]);
  assertEquals(corners(moveSelection(doc, pack, sel({ elements: ["not1"] }), [0, -10])), [[5, 0], [8, 0], [8, -4], [16, -4]]);
  // and1 moves left 2, up 1: the first run is horizontal, its corner [8,0] rises to [8,1].
  const left = moveSelection(doc, pack, sel({ elements: ["and1"] }), [-2, 1]);
  assertEquals(corners(left), [[3, 1], [8, 1], [8, 6], [16, 6]]);
  assertEquals(left.wires[0].route, undefined);
  assertEquals([left.wires[0].from, left.wires[0].to], ["and1.Y", "not1.A"]);
});

Deno.test("a single straight run between two pins stretches along itself and jogs orthogonally across", () => {
  let doc = newDoc();
  doc = addElement(doc, pack, "and_gate", [0, 0]).doc;
  doc = addElement(doc, pack, "not_gate", [20, 0]).doc;
  doc = addWire(doc, pack, pin("and1.Y"), pin("not1.A"), [], ["straight"]).doc;
  assertEquals(corners(moveSelection(doc, pack, sel({ elements: ["not1"] }), [3, 0])), [[5, 0], [19, 0]]);
  const across = corners(moveSelection(doc, pack, sel({ elements: ["not1"] }), [0, 2]));
  assert(orthogonal(across), `orthogonal: ${JSON.stringify(across)}`);
  assertEquals([across[0], across.at(-1)], [[5, 0], [16, 2]]);
});

Deno.test("moving a wire drags the free ends that share its corner, so a two-wire corner stays joined", () => {
  let doc = newDoc();
  doc = addWire(doc, pack, P([0, 10]), P([5, 10])).doc;
  doc = addWire(doc, pack, P([5, 10]), P([5, 15])).doc;
  const moved = moveSelection(doc, pack, sel({ wires: ["w1"] }), [0, 2]);
  assertEquals(corners(moved, "w1"), [[0, 12], [5, 12]]);
  assertEquals(corners(moved, "w2"), [[5, 12], [5, 15]]);
  const slid = moveWireSegment(doc, pack, "w1", 0, -1);
  assertEquals(corners(slid, "w2"), [[5, 9], [5, 15]]);
});

Deno.test("a tee on a generated wire follows its run, and the wire on it stays orthogonal", () => {
  let doc = generated();
  doc = addWire(doc, pack, { kind: "wire", id: "w1", at: [8, 3] }, P([12, 3]), [], ["straight"]).doc;
  assertEquals(doc.wires[1].from, "j1");
  const moved = moveWireSegment(doc, pack, "w1", 1, 2);
  assertEquals(doc.junctions.length, 1);
  assertEquals(moved.junctions[0].at, [10, 3]);
  assertEquals(corners(moved, "w2"), [[10, 3], [12, 3]]);
  // The whole drawing moved as one keeps the tee on the run.
  const all = moveSelection(doc, pack, sel({ elements: ["and1", "not1"], wires: ["w1", "w2"] }), [0, 4]);
  assertEquals(all.junctions[0].at, [8, 7]);
  assertEquals(corners(all, "w2"), [[8, 7], [12, 7]]);
});

Deno.test("a tee on the run next to a moved part moves across with the run, so the wire on it only stretches", () => {
  let doc = generated();
  doc = addWire(doc, pack, P([13, 12]), { kind: "wire", id: "w1", at: [13, 6] }).doc;
  // not1 moves up 4: the last run goes from y=6 to y=10, and the tee at [13,6] with it; the wire on it shrinks to [13,12]-[13,10].
  const moved = moveSelection(doc, pack, sel({ elements: ["not1"] }), [0, 4]);
  assertEquals(corners(moved, "w1"), [[5, 0], [8, 0], [8, 10], [16, 10]]);
  assertEquals(moved.junctions[0].at, [13, 10]);
  assertEquals(corners(moved, "w2"), [[13, 12], [13, 10]]);
});

Deno.test("a wire end dropped on a run, or a run slid onto an end, makes a tee that lint and the nets agree on", () => {
  let doc = newDoc();
  doc = addWire(doc, pack, P([0, 0]), P([10, 0])).doc;
  doc = addWire(doc, pack, P([4, 6]), P([4, 2])).doc;
  // Ending on the run.
  const ended = connectTouching(moveWireEnd(doc, pack, "w2", "to", P([4, 0])), pack);
  assertEquals(ended.wires[1].to, "j1");
  assertEquals(ended.junctions[0], { id: "j1", on: "w1", at: [4, 0] });
  assertEquals(connectedWireIds(ended, pack, ["w1"]), ["w1", "w2"]);
  assert(!lint(ended, pack).some((m) => /j1/.test(m)), "lint has nothing to say about the tee");
  // Sliding the run up onto the free end at [4,2].
  const slid = connectTouching(moveWireSegment(doc, pack, "w1", 0, 2), pack);
  assertEquals(slid.wires[1].to, "j1");
  assertEquals(connectedWireIds(slid, pack, ["w2"]), ["w1", "w2"]);
  assert(!lint(slid, pack).some((m) => /j1/.test(m)), "lint has nothing to say about the tee");
});

Deno.test("net highlighting is the selected or hovered net only, and nothing when neither", () => {
  let doc = newDoc();
  doc = addWire(doc, pack, P([0, 0]), P([10, 0])).doc;
  doc = addWire(doc, pack, { kind: "wire", id: "w1", at: [4, 0] }, P([4, 5])).doc;
  doc = addWire(doc, pack, P([0, 20]), P([10, 20])).doc;
  assertEquals([...connectedWireIds(doc, pack, ["w1"])].sort(), ["w1", "w2"]);
  assertEquals(netHighlight(doc, pack, [], null), { selected: [], net: [] });
  assertEquals(netHighlight(doc, pack, ["w1"], null), { selected: ["w1"], net: ["w2"] });
  assertEquals(netHighlight(doc, pack, [], "w2"), { selected: [], net: ["w1", "w2"] });
  assertEquals(netHighlight(doc, pack, ["w3"], "w2"), { selected: ["w3"], net: ["w1", "w2"] });
});
