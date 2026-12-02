// Ports that share a name are one net, for netlists, levels and the simulator.
import { addPort, deriveNets, levelWireIds, newDoc, setPort } from "../src/doc.js";
import { assertEquals, pack } from "./helpers.js";

Deno.test("two ports named the same join their wires into one net", () => {
  let d = newDoc();
  d.wires = [{ id: "w1", from: [0, 0], to: [4, 0] }, { id: "w2", from: [0, 8], to: [4, 8] }];
  for (const at of [[0, 0], [0, 8]]) {
    const r = addPort(d, pack, at, "in");
    d = setPort(r.doc, pack, r.id, { label: "A" });
  }
  assertEquals(levelWireIds(d, ["w1"], pack), ["w1", "w2"]);
  assertEquals(Object.keys(deriveNets(d, pack)).length, 1);
});
