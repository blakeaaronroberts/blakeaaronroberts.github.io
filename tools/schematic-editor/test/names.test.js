// W3 (Blake, 2026-11-29): the label always supersedes the node name in what the user sees; a timing label edited by
// hand wins over both, survives regeneration and save, and clearing it returns to the port's label.

import { parse, serialize } from "../src/doc.js";
import { labelText, nameFromPlain, namesKey, plainLabel, plainName, renameNet, shownTex, withSignalLabel } from "../src/names.js";
import { setWireLabels } from "../src/levelframes.js";
import { sweep } from "../src/sweep.js";
import { assert, assertEquals, pack } from "./helpers.js";

const r = String.raw;
const design = () => parse(JSON.stringify({
  schema: "circuit/0.2", id: "and2", grid_cm: 0.25, nets: {},
  elements: [{ id: "g1", type: "and_gate", at: [0, 0] }],
  ports: [
    { id: "a", dir: "in", at: [-6, 1], label: "$A$" }, { id: "b", dir: "in", at: [-6, -1], label: "$B$" },
    { id: "c_out", dir: "out", at: [6, 0], label: "$C_{out}$" }, { id: "en", dir: "in", at: [-6, 4] },
  ],
  wires: [{ id: "w1", from: "a", to: "g1.A" }, { id: "w2", from: "b", to: "g1.B" }, { id: "w3", from: "g1.Y", to: "c_out" }],
})).doc;

Deno.test("a port's label is what every view shows; an unlabelled net follows the naming rule", () => {
  const d = design();
  assertEquals(shownTex(d, "c_out"), "C_{out}");       // by the SystemVerilog name the timing diagram uses
  assertEquals(shownTex(d, "$C_{out}$"), "C_{out}");   // by the label itself (node levels, hand-drawn names)
  assertEquals(shownTex(d, "en"), "EN");               // no label: the rule
  assertEquals(labelText(d, "en"), "");
});

Deno.test("an edited label wins; editing the port's label changes every view; clearing returns to the port's label", () => {
  let d = withSignalLabel(design(), "c_out", "carry");
  assertEquals([labelText(d, "c_out"), shownTex(d, "c_out")], ["carry", r`\text{carry}`]);
  d = withSignalLabel(d, "c_out", "$C_o$");
  assertEquals(shownTex(d, "c_out"), "C_o");
  const before = namesKey(d);
  d = { ...d, ports: d.ports.map((p) => (p.id === "a" ? { ...p, label: "$X$" } : p)) };
  assert(namesKey(d) !== before, "a port label edit is seen");
  assertEquals(shownTex(d, "a"), "X");
  d = withSignalLabel(d, "c_out", "");
  assertEquals(shownTex(d, "c_out"), "C_{out}");
  assertEquals(d.groups, undefined, "nothing left behind");
  assertEquals(withSignalLabel(design(), "c_out", "$C_{out}$").groups, undefined, "the port's own label is not stored again");
});

Deno.test("an edited label survives save and reopen, and regenerating the timing diagram", () => {
  const d = withSignalLabel(design(), "c_out", "$C_o$");
  const back = parse(serialize(d, pack)).doc;
  assertEquals(back.groups?.signal_labels, { c_out: "$C_o$" });
  assertEquals(shownTex(back, "c_out"), "C_o");
  const regenerated = sweep(back, pack);
  assert(regenerated.timing.signal.some((s) => s.name === "c_out"), "the diagram keeps the signal's real name");
  assertEquals(shownTex(back, "c_out"), "C_o");
});

Deno.test("where TeX cannot be drawn (the truth table's fields and suggestions) the label is plain text, read back as the name", () => {
  const d = withSignalLabel(design(), "b", String.raw`\text{carry}`);
  assertEquals(plainLabel("$C_{out}$"), "C_out");
  assertEquals(plainLabel(String.raw`$\overline{A}$`), "A'");
  assertEquals([plainName(d, "c_out"), plainName(d, "a"), plainName(d, "b"), plainName(d, "en")], ["C_out", "A", "carry", "en"]);
  const names = ["a", "b", "c_out", "en"];
  assertEquals(["C_out", "c_out", "carry", "A", "en", "zz"].map((t) => nameFromPlain(d, names, t)), ["c_out", "c_out", "b", "a", "en", "zz"]);
});

// FX2: renaming a lane that is a circuit node renames the net's label in the circuit (one name everywhere).
import { nodesOf } from "../../timing/src/nodes.js";
const nodeNames = (d) => nodesOf(serialize(d, pack), { mergeConnected: true, allowTexNames: true }).nodes.map((n) => n.name);

Deno.test("renameNet: a port's net takes the new name as its net label; the old name is gone from the node list", () => {
  const d = design(), before = nodeNames(d);
  assert(before.includes("a") && !before.includes("x"), `before: ${before}`);
  const r = renameNet(d, pack, "a", "x");
  assert(r.doc, r.error);
  assertEquals(r.doc.groups.wire_labels, { w1: "x" });
  const after = nodeNames(r.doc);
  assertEquals(after, before.map((n) => (n === "a" ? "x" : n)));
  assertEquals(nodeNames(parse(serialize(r.doc, pack)).doc), after, "it survives save and reopen");
});

Deno.test("renameNet round trip: renaming back leaves the same node names and the same wire labels as the start", () => {
  const d = design(), before = nodeNames(d);
  const back = renameNet(renameNet(d, pack, "a", "x").doc, pack, "x", "a").doc;
  assertEquals(nodeNames(back), before);
  assertEquals(back.groups?.wire_labels, { w1: "a" }, "the net now carries its old name as a label, which names the same node");
});

Deno.test("renameNet: an existing net label is replaced, an edited signal label follows the name, a free label is renamed", () => {
  let d = setWireLabels(design(), ["w3"], "sum");
  d = withSignalLabel(d, "sum", "$S$");
  d = { ...d, labels: [{ at: [0, 8], text: "free" }] };
  const r = renameNet(d, pack, "sum", "total");
  assertEquals([r.doc.groups.wire_labels, r.doc.groups.signal_labels], [{ w3: "total" }, { total: "$S$" }]);
  assertEquals(renameNet(d, pack, "free", "loose").doc.labels[0].text, "loose");
});

Deno.test("renameNet refuses a name already in use, an unknown name, and a node with no wire to carry the label", () => {
  const d = design();
  assertEquals(renameNet(d, pack, "a", "b").error, "b is already a signal name.");
  assertEquals(renameNet(d, pack, "a", "c_out").error, "c_out is already a signal name.");
  assertEquals(renameNet(setWireLabels(d, ["w2"], "n2"), pack, "a", "n2").error, "n2 is already a signal name.");
  assertEquals(renameNet(d, pack, "nope", "x").error, "nope is not a net of the circuit.");
  assertEquals(renameNet(d, pack, "en", "x").error, "en has no wire to carry a label.");
});
