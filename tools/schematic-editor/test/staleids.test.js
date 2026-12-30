// SCHFIX: deleting a part removes everything kept under its id, so a new part that is given the same id starts clean.
import { addElement, addWire, deleteSelection, deriveNets, levelWireIds, newDoc, parse, serialize } from "../src/doc.js";
import { closeModule, openModule } from "../src/hierarchy.js";
import { captureFrame, setLevelTagStyle, setWireLabels, setWireLabelStyle, wireLabelOf } from "../src/levelframes.js";
import { assertEquals, pack } from "./helpers.js";

/** Three separate wires; w1 and w3 are both named N. */
function labelled() {
  const d = newDoc();
  d.wires = [0, 4, 8].map((y, i) => ({ id: `w${i + 1}`, from: [0, y], to: [4, y] }));
  return setWireLabels(d, ["w1", "w3"], "N");
}

Deno.test("a new wire does not take a deleted wire's net label", () => {
  const cut = deleteSelection(labelled(), pack, { wires: ["w3"] });
  assertEquals(cut.groups.wire_labels, { w1: "N" });
  const next = addWire(cut, pack, { kind: "point", at: [20, 0] }, { kind: "point", at: [24, 0] });
  const d = next.doc ?? next;
  assertEquals(d.wires.at(-1).id, "w3", "the id is used again");
  assertEquals(wireLabelOf(d, "w3"), "");
  assertEquals(levelWireIds(d, ["w1"], pack), ["w1"], "the new wire is not on net N");
});

Deno.test("deleting the last labelled wire leaves no empty record", () => {
  const cut = deleteSelection(labelled(), pack, { wires: ["w1", "w3"] });
  assertEquals(cut.groups, undefined);
});

Deno.test("every record kept by id goes with its wire, element or port; the others stay", () => {
  let d = labelled();
  d.elements = [{ id: "dff1", type: "d_flipflop", at: [40, 0] }, { id: "dff2", type: "d_flipflop", at: [60, 0] }];
  d.ports = [{ id: "in1", dir: "in", at: [80, 0] }, { id: "in2", dir: "in", at: [80, 8] }];
  d.wires[0].level = "1"; d.wires[2].level = "0";
  d = setLevelTagStyle(setWireLabelStyle(d, ["w1", "w3"], { side: "down" }), ["w1", "w3", "dff2"], { side: "left" });
  const both = { in1: "1", in2: "0" };
  Object.assign(d.groups, {
    port_levels: { ...both }, signal_labels: { in1: "a", in2: "b", N: "n" },
    logic_generated_levels: { w1: "1", w3: "0" }, logic_history: [{ w1: "1", w3: "0", in2: "0" }],
    scenario: { initial: { dff1: "0", dff2: "1" }, force: [{ id: "w1", level: "1", from: 1, to: 1 }, { id: "w3", level: "1", from: 1, to: 1 }] },
  });
  d = captureFrame(d, "one");
  Object.assign(d.groups.frames[1], { calculated: { w1: "1", w3: "0" }, forced: ["w1", "w3"] });
  const g = deleteSelection(d, pack, { wires: ["w3"], elements: ["dff2"], ports: ["in2"] }).groups;
  assertEquals(g.wire_labels, { w1: "N" });
  assertEquals(g.wire_label_style, { w1: { side: "down" } });
  assertEquals(g.level_tag_style, { w1: { side: "left" } });
  assertEquals(g.port_levels, { in1: "1" });
  assertEquals(g.signal_labels, { in1: "a", N: "n" });
  assertEquals(g.logic_generated_levels, { w1: "1" });
  assertEquals(g.logic_history, [{ w1: "1" }]);
  assertEquals(g.scenario, { initial: { dff1: "0" }, force: [{ id: "w1", level: "1", from: 1, to: 1 }] });
  assertEquals(g.frames[1], { name: "one", levels: { in1: "1", w1: "1" }, calculated: { w1: "1" }, forced: ["w1"] });
});

Deno.test("a new gate on a net does not short to another net after a delete", () => {
  const add = (d, at) => { const r = addElement(d, pack, "not_gate", at); return r.doc; };
  let d = add(newDoc(), [0, 0]);
  d = addWire(d, pack, { kind: "pin", ref: "not1.Y" }, { kind: "point", at: [20, 0] });
  d = d.doc ?? d;
  d = addWire(d, pack, { kind: "point", at: [0, 20] }, { kind: "point", at: [8, 20] });
  d = d.doc ?? d;
  d = setWireLabels(d, d.wires.map((w) => w.id), "N");
  d = deleteSelection(d, pack, { wires: [d.wires[1].id] });
  d = addWire(d, pack, { kind: "pin", ref: "not1.A" }, { kind: "point", at: [-20, 0] });
  d = d.doc ?? d;
  for (const refs of Object.values(deriveNets(d, pack))) assertEquals(refs.includes("not1.A") && refs.includes("not1.Y"), false);
  assertEquals(levelWireIds(d, [d.wires[0].id], pack), [d.wires[0].id]);
});

Deno.test("a file saved with a deleted wire's records is cleaned when it is opened", () => {
  const d = labelled();
  d.wires.pop();
  assertEquals(parse(serialize(d, pack)).doc.groups.wire_labels, { w1: "N" });
  const top = newDoc();
  top.schema = "circuit/0.4";
  top.modules = { m: { elements: [], ports: [], nets: {}, wires: [], junctions: [], labels: [] } };
  const inside = openModule(closeModule(top, { ...openModule(top, "m"), wires: d.wires, groups: d.groups }, "m", pack).doc, "m");
  assertEquals(inside.groups.wire_labels, { w1: "N" });
});
