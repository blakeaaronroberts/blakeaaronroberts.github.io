// BUG48b: calculate timing gives a lane to every internal (unnamed) net: n1, n2, ... after inputs and outputs.
import { addElement, addWire, newDoc } from "../src/doc.js";
import { calculateSteps } from "../src/simlevels.js";
import { calculatedLevelUpdates } from "../src/timinglanes.js";
import { assertEquals, pack } from "./helpers.js";

Deno.test("bug48b: an unnamed net between two gates gets a lane, ordered after the ports", () => {
  let doc = newDoc("chain");
  doc = addElement(doc, pack, "not_gate", [10, 10]).doc;
  doc = addElement(doc, pack, "not_gate", [60, 10]).doc;
  doc.ports.push({ id: "A", at: [-2, 10], dir: "in" }, { id: "Y", at: [90, 10], dir: "out" });
  for (const [a, b] of [[{ kind: "port", id: "A" }, { kind: "pin", ref: "not1.A" }], [{ kind: "pin", ref: "not1.Y" }, { kind: "pin", ref: "not2.A" }], [{ kind: "pin", ref: "not2.Y" }, { kind: "port", id: "Y" }]]) {
    const w = addWire(doc, pack, a, b); doc = w.doc ?? w;
  }
  const { results } = calculateSteps(doc, pack, [{ A: "0" }, { A: "0" }, { A: "1" }]);
  const updates = calculatedLevelUpdates(doc, pack, results);
  assertEquals(Object.keys(updates), ["Y", "n1"]);
  assertEquals(Object.values(updates.n1).join(""), "10");
});
