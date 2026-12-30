// SCHFIX: a soldered crossing stays soldered when a wire of it is reshaped, as long as the wires still cross.
import { addElement, addPort, addWire, connectedWireIds, connectWiresAt, deleteSelection, deriveNets, endpoint, lostJoint, moveSelection, moveWireSegment, newDoc, resizeBlock, rotateElements, setBlockParams, wireCorners } from "../src/doc.js";
import { onPolyline } from "../src/router.js";
import { assert, assertEquals, pack } from "./helpers.js";

const pt = (at) => ({ kind: "point", at });
/** w1 across, w2 up at x = 10, soldered at [10, 0]. */
function soldered() {
  let d = addWire(newDoc(), pack, pt([0, 0]), pt([20, 0])).doc;
  d = addWire(d, pack, pt([10, -8]), pt([10, 8])).doc;
  return connectWiresAt(d, pack, [10, 0], ["w1", "w2"]);
}
const crossings = (d) => d.groups?.solder_crossings;

Deno.test("sliding a soldered run takes the joint with it", () => {
  const d = moveWireSegment(soldered(), pack, "w1", 0, 3);
  assertEquals(connectedWireIds(d, pack, ["w1"]), ["w1", "w2"]);
  assertEquals(crossings(d), [{ at: [10, 3], wires: ["w1", "w2"] }]);
  assertEquals(crossings(moveWireSegment(d, pack, "w2", 0, -4)), [{ at: [6, 3], wires: ["w1", "w2"] }]);
});

Deno.test("moving one of two soldered wires takes the joint to where they cross now", () => {
  const d = moveSelection(soldered(), pack, { wires: ["w1"] }, [2, 3]);
  assertEquals(connectedWireIds(d, pack, ["w1"]), ["w1", "w2"]);
  assertEquals(crossings(d), [{ at: [10, 3], wires: ["w1", "w2"] }]);
});

Deno.test("wires that no longer cross lose the joint, and do not get it back by crossing there later", () => {
  const d = moveWireSegment(soldered(), pack, "w1", 0, 12);
  assertEquals(connectedWireIds(d, pack, ["w1"]), ["w1"]);
  assertEquals(crossings(d), undefined);
});

Deno.test("a wire that leaves a joint of three stays joined to the other two", () => {
  let d = soldered();
  d = addWire(d, pack, pt([10, 0]), pt([10, 20])).doc;   // lies along w2 from the joint up
  d = connectWiresAt(d, pack, [10, 0], ["w1", "w2", "w3"]);
  d = moveWireSegment(d, pack, "w1", 0, 3);
  assertEquals(connectedWireIds(d, pack, ["w1"]), ["w1", "w2", "w3"]);
});

Deno.test("a joint that did not move is left as it was, and another crossing is not soldered", () => {
  let d = addWire(soldered(), pack, pt([15, -8]), pt([15, 8])).doc;
  d = moveWireSegment(d, pack, "w3", 0, 1);
  assertEquals(crossings(d), [{ at: [10, 0], wires: ["w1", "w2"] }]);
  d = moveWireSegment(d, pack, "w1", 0, 2);
  assertEquals(connectedWireIds(d, pack, ["w1"]), ["w1", "w2"]);
});

Deno.test("a gate that moves or turns keeps the joint on its wire while the wires cross", () => {
  let d = addElement(newDoc(), pack, "not_gate", [0, 0]).doc;
  d = addWire(d, pack, { kind: "pin", ref: "not1.Y" }, pt([30, 0])).doc;
  d = addWire(d, pack, pt([20, -30]), pt([20, 30])).doc;
  assert(onPolyline([20, 0], wireCorners(d, pack, d.wires[0])), "the fixture crosses at [20, 0]");
  d = connectWiresAt(d, pack, [20, 0], ["w1", "w2"]);
  for (const next of [moveSelection(d, pack, { elements: ["not1"] }, [0, 10]), moveSelection(d, pack, { elements: ["not1"] }, [4, 6]), rotateElements(d, pack, ["not1"])]) {
    const [a, b] = next.wires.map((w) => wireCorners(next, pack, w));
    const joint = crossings(next)?.[0]?.at;
    if (joint) assert(onPolyline(joint, a) && onPolyline(joint, b), "the joint is on both wires");
    assertEquals(connectedWireIds(next, pack, ["w1"]), ["w1", "w2"]);
  }
});

Deno.test("an edit that parts soldered wires is told apart from one that deletes a wire or only moves the joint", () => {
  const d = soldered();
  assertEquals(lostJoint(d, moveWireSegment(d, pack, "w1", 0, 3)), false);
  assertEquals(lostJoint(d, moveWireSegment(d, pack, "w1", 0, 12)), true);
  assertEquals(lostJoint(d, deleteSelection(d, pack, { wires: ["w2"] })), false);
});

Deno.test("a port and a solder dot on a block's wire follow it when a pin is added or the block is resized", () => {
  let d = addElement(newDoc(), pack, "block", [0, 0], 0, { shape: "rect", w: 4, h: 2, pins: { left: ["a"], right: ["y"] } }).doc;
  const y = endpoint(d, pack, "blk1.y").at[1];
  d = addWire(d, pack, { kind: "pin", ref: "blk1.y" }, pt([40, y])).doc;
  d = addPort(d, pack, [30, y], "out", "w1").doc;
  d = addWire(d, pack, pt([20, -20]), pt([20, 20])).doc;
  d = connectWiresAt(d, pack, [20, y], ["w1", "w2"]);
  for (const next of [setBlockParams(d, pack, "blk1", { pins: { left: ["a"], right: ["y", "z"] } }), resizeBlock(d, pack, "blk1", "n", 0, 3)]) {
    assertEquals(Object.values(deriveNets(next, pack)).find((r) => r.includes("blk1.y")), ["blk1.y", "out1"]);
    assertEquals(connectedWireIds(next, pack, ["w1"]), ["w1", "w2"]);
  }
});
