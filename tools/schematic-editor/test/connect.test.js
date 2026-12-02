// SE1: things that touch connect. A wire end on a port, pin or junction is anchored to it (so it follows when that
// moves); a wire end on another wire's run taps it (a T); a four-way meeting is NOT connected unless soldered; a port
// or pin lying on a wire is on that wire's net.

import {
  addElement, addPort, addWire, connectedWireIds, deleteSelection, deriveNets, endpoint, junctionConnected, moveSelection, newDoc, setJunctionConnected,
  wireCorners,
} from "../src/doc.js";
import { connectTouching } from "../src/connect.js";
import { assert, assertEquals, pack } from "./helpers.js";

const P = (at) => ({ kind: "point", at });
const wire = (doc, id) => doc.wires.find((w) => w.id === id);
const tip = (doc, ref) => endpoint(doc, pack, ref).at;
const netOf = (doc, ref) => Object.values(deriveNets(doc, pack)).find((refs) => refs.includes(ref));

Deno.test("a wire's free end that touches a port is anchored to the port, and follows it", () => {
  let doc = addPort(newDoc(), pack, [10, 4], "out").doc;
  doc = addWire(doc, pack, P([-10, 4]), P([10, 4])).doc;
  assertEquals(wire(doc, "w1").to, [10, 4]);
  doc = connectTouching(doc, pack);
  assertEquals(wire(doc, "w1").to, "out1");
  const moved = moveSelection(doc, pack, { ports: ["out1"] }, [0, 6]);
  assertEquals(wireCorners(moved, pack, wire(moved, "w1")).at(-1), [10, 10]);
});

Deno.test("a port placed on a wire's free end anchors that wire, and moving the port drags it", () => {
  let doc = addWire(newDoc(), pack, P([-10, 4]), P([10, 4])).doc;
  doc = connectTouching(addPort(doc, pack, [10, 4], "out").doc, pack);
  assertEquals(wire(doc, "w1").to, "out1");
});

Deno.test("an element placed with a pin on a wire's free end anchors the wire to that pin", () => {
  let doc = addWire(newDoc(), pack, P([-20, 0]), P([0, 0])).doc;
  const probe = addElement(newDoc(), pack, "not_gate", [0, 0]);
  const a = tip(probe.doc, "not1.A");
  doc = addElement(doc, pack, "not_gate", [-a[0], -a[1]]).doc;
  doc = connectTouching(doc, pack);
  assertEquals(wire(doc, "w1").to, "not1.A");
  const moved = moveSelection(doc, pack, { elements: ["not1"] }, [0, 4]);
  assertEquals(wireCorners(moved, pack, wire(moved, "w1")).at(-1), tip(moved, "not1.A"));
});

Deno.test("a wire end on another wire's run is a T junction: connected, and anchored to the junction", () => {
  let doc = addWire(newDoc(), pack, P([0, 0]), P([20, 0])).doc;
  doc = addWire(doc, pack, P([10, 8]), P([10, 0])).doc;
  doc = connectTouching(doc, pack);
  assertEquals(doc.junctions.map((j) => [j.on, j.at]), [["w1", [10, 0]]]);
  assertEquals(wire(doc, "w2").to, doc.junctions[0].id);
  assertEquals(connectedWireIds(doc, pack, ["w2"]).sort(), ["w1", "w2"]);
  assert(junctionConnected(doc, doc.junctions[0].id));
});

Deno.test("a four-way meeting does not connect by default; the through wire stays separate", () => {
  let doc = addWire(newDoc(), pack, P([0, 0]), P([20, 0])).doc;
  doc = addWire(doc, pack, P([10, 8]), P([10, 0])).doc;
  doc = addWire(doc, pack, P([10, -8]), P([10, 0])).doc;
  doc = connectTouching(doc, pack);
  const [j] = doc.junctions;
  assert(!junctionConnected(doc, j.id), "the four-way junction is created unconnected");
  assertEquals(connectedWireIds(doc, pack, ["w1"]), ["w1"]);
  assertEquals(connectedWireIds(doc, pack, ["w2"]).sort(), ["w2", "w3"]);
});

Deno.test("a soldered four-way stays connected when the editor connects touching ends again", () => {
  let doc = addWire(newDoc(), pack, P([0, 0]), P([20, 0])).doc;
  doc = addWire(doc, pack, P([10, 8]), P([10, 0])).doc;
  doc = addWire(doc, pack, P([10, -8]), P([10, 0])).doc;
  doc = connectTouching(doc, pack);
  const soldered = setJunctionConnected(doc, doc.junctions[0].id, true);
  assertEquals(connectTouching(soldered, pack), soldered);
  assertEquals(connectedWireIds(soldered, pack, ["w1"]).sort(), ["w1", "w2", "w3"]);
});

Deno.test("two wires that only cross are not connected", () => {
  let doc = addWire(newDoc(), pack, P([0, 0]), P([20, 0])).doc;
  doc = addWire(doc, pack, P([10, 8]), P([10, -8])).doc;
  assertEquals(connectTouching(doc, pack), doc);
  assertEquals(connectedWireIds(doc, pack, ["w1"]), ["w1"]);
});

/** A wire from one placed `not` gate's output to a second one's input, long enough to lie under a third part. */
function runWithTwoGates() {
  let doc = addElement(newDoc(), pack, "not_gate", [0, 0]).doc;
  doc = addElement(doc, pack, "not_gate", [60, 0]).doc;
  return addWire(doc, pack, { kind: "pin", ref: "not1.Y" }, { kind: "pin", ref: "not2.A" }).doc;
}

Deno.test("a port placed on a wire's run joins that wire's net; moved off it, it leaves", () => {
  let doc = runWithTwoGates();
  const mid = wireCorners(doc, pack, wire(doc, "w1"));
  const at = [Math.round((mid[0][0] + mid.at(-1)[0]) / 2), mid[0][1]];
  doc = addPort(doc, pack, at, "out").doc;
  assert(!netOf(doc, "not1.Y").includes("out1"), "not connected before the editor connects it");
  doc = connectTouching(doc, pack, { ports: ["out1"] });
  assert(netOf(doc, "not1.Y").includes("out1") && netOf(doc, "not1.Y").includes("not2.A"));
  const away = connectTouching(moveSelection(doc, pack, { ports: ["out1"] }, [0, 8]), pack, { ports: ["out1"] });
  assert(!netOf(away, "not1.Y").includes("out1"), "released");
  assertEquals(away.groups?.port_taps, undefined);
});

Deno.test("an element placed with a pin on a wire's run joins that wire's net, and deleting it clears the tap", () => {
  let doc = runWithTwoGates();
  const mid = wireCorners(doc, pack, wire(doc, "w1"));
  const x = Math.round((mid[0][0] + mid.at(-1)[0]) / 2), y = mid[0][1];
  const probe = tip(addElement(newDoc(), pack, "not_gate", [0, 0]).doc, "not1.A");
  const r = addElement(doc, pack, "not_gate", [x - probe[0], y - probe[1]]);
  assert(!netOf(r.doc, "not1.Y").includes(`${r.id}.A`), "not connected before the editor connects it");
  doc = connectTouching(r.doc, pack, { elements: [r.id] });
  assert(netOf(doc, "not1.Y").includes(`${r.id}.A`));
  assertEquals(doc.groups.pin_taps[`${r.id}.A`], "w1");
  assertEquals(deleteSelection(doc, pack, { elements: [r.id] }).groups, undefined);
});

Deno.test("connecting touching ends is idempotent", () => {
  let doc = addPort(newDoc(), pack, [10, 4], "out").doc;
  doc = addWire(doc, pack, P([-10, 4]), P([10, 4])).doc;
  const once = connectTouching(doc, pack);
  assertEquals(connectTouching(once, pack), once);
});
