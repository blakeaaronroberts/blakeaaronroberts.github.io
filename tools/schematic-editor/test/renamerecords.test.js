// SCHFIX: what is kept under a port's id or a block pin's name follows a rename.
import { addElement, deriveNets, newDoc, setBlockParams, setPort } from "../src/doc.js";
import { connectTouching } from "../src/connect.js";
import { captureFrame } from "../src/levelframes.js";
import { assertEquals, pack } from "./helpers.js";

Deno.test("a renamed port keeps its level, its frames, its forces and its edited label", () => {
  let d = newDoc();
  d.ports = [{ id: "in1", dir: "in", at: [0, 0] }];
  d.groups = { port_levels: { in1: "1" }, signal_labels: { in1: "clk" }, scenario: { force: [{ id: "in1", level: "0", from: 1, to: 1 }] } };
  d = setPort(captureFrame(d, "one"), pack, "in1", { id: "A" });
  assertEquals(d.groups.port_levels, { A: "1" });
  assertEquals(d.groups.signal_labels, { A: "clk" });
  assertEquals(d.groups.scenario.force[0].id, "A");
  assertEquals(d.groups.frames[1].levels, { A: "1" });
});

Deno.test("a renamed block pin stays joined to the wire it lies on", () => {
  let d = addElement(newDoc(), pack, "block", [0, 0], 0, { shape: "rect", w: 4, h: 2, pins: { left: ["a"], right: ["y"] } }).doc;
  const at = [-4, 0];
  d.wires = [{ id: "w1", from: [at[0] - 1, -10], to: [at[0] - 1, 10] }];
  for (let x = -12; x <= 0 && !d.groups?.pin_taps; x++) { d.wires[0].from = [x, -10]; d.wires[0].to = [x, 10]; d = connectTouching(d, pack, { elements: ["blk1"] }); }
  assertEquals(d.groups.pin_taps, { "blk1.a": "w1" });
  const next = setBlockParams(d, pack, "blk1", { pins: { left: ["b"], right: ["y"] } });
  assertEquals(next.groups.pin_taps, { "blk1.b": "w1" });
  assertEquals(Object.values(deriveNets(next, pack)), [["blk1.b"]]);
});
