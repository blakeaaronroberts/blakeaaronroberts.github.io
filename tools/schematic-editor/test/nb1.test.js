// NB1: small usability gaps (Blake's notes). Export file names, the E key, the Selection pane, double-click edits,
// and parts that stay connected when moved. DOM-free.

import { addElement, addLabel, addPort, addWire, endpoint, moveSelection, newDoc, wireCorners, deriveNets } from "../src/doc.js";
import { hitTest } from "../src/hit.js";
import { exportName } from "../src/filenames.js";
import { commandForKey } from "../src/hotkeys.js";
import { editRequest, applyEdit, opensSelectionPane } from "../src/edit.js";
import { BLOCK } from "../src/block.js";
import { KEYS } from "../src/app.js";
import { assert, assertEquals, assertThrows, pack } from "./helpers.js";

// ---- 1. export names ----------------------------------------------------------------------------

Deno.test("every export names its kind: _schematic, _slide, _timing, and the frame number after it", () => {
  assertEquals(exportName("half_adder", "schematic", "svg"), "half_adder_schematic.svg");
  assertEquals(exportName("half_adder", "slide", "png"), "half_adder_slide.png");
  assertEquals(exportName("half_adder", "timing", "svg", "03"), "half_adder_timing_03.svg");
  assertEquals(exportName("half_adder", "schematic", "png", "00"), "half_adder_schematic_00.png");
  assertEquals(exportName("half_adder", "slide", "svg", "region_a"), "half_adder_slide_region_a.svg");
  assertEquals(exportName("half_adder", "truth_table", "tex"), "half_adder_truth_table.tex");
  assertEquals(exportName("half_adder", "frames_slide", "svg"), "half_adder_frames_slide.svg");
});

// ---- 2. the E key -------------------------------------------------------------------------------

Deno.test("E opens the Elements pane, and the Keys list says so", () => {
  assertEquals(commandForKey("e"), "elements");
  assertEquals(commandForKey("E"), "elements");
  assertEquals(commandForKey("w"), "wire");
  assertEquals(commandForKey("q"), null);
  assert(KEYS.some(([k, text]) => k === "E" && /Elements/.test(text)), "the Keys list has an E row");
});

// ---- 3. the Selection pane ----------------------------------------------------------------------

Deno.test("selecting an element, a port or a label opens the Selection pane; nothing and wires alone do not", () => {
  const none = { elements: [], wires: [], ports: [], labels: [] };
  assert(opensSelectionPane({ ...none, ports: ["in1"] }));
  assert(opensSelectionPane({ ...none, labels: [0] }));
  assert(opensSelectionPane({ ...none, elements: ["and1"] }));
  assert(!opensSelectionPane(none));
  assert(!opensSelectionPane({ ...none, wires: ["w1"] }));
});

// ---- 4. double-click edits ----------------------------------------------------------------------

function scene() {
  let doc = newDoc();
  let r = addElement(doc, pack, "and_gate", [0, 0]); doc = r.doc;
  r = addPort(doc, pack, [-10, 4], "in"); doc = r.doc;
  doc = addLabel(doc, [20, 12], "$Q$").doc;
  return doc;
}
const hitsAt = (doc, p) => hitTest(doc, pack, p);

Deno.test("double-clicking a port edits its label, a label its text, an element its label", () => {
  const doc = scene();
  assertEquals(editRequest(doc, hitsAt(doc, [-10, 4]), () => null), { kind: "port", id: "in1", name: "Port label", text: "" });
  assertEquals(editRequest(doc, [{ kind: "label", index: 0 }], () => null), { kind: "label", index: 0, name: "Label", text: "$Q$" });
  assertEquals(editRequest(doc, [{ kind: "element", id: "and1" }], () => null), { kind: "element", id: "and1", name: "Block label", text: "" });
  assertEquals(editRequest(doc, [{ kind: "wire", id: "w1" }], () => null), null);
});

Deno.test("a port or label under the pointer wins over the element beneath it; a module's block keeps opening instead", () => {
  const doc = scene();
  const hits = [{ kind: "element", id: "and1" }, { kind: "port", id: "in1" }];
  assertEquals(editRequest(doc, hits, () => null).kind, "port");
  assertEquals(editRequest(doc, [{ kind: "element", id: "and1" }], () => "half_adder"), null);
});

Deno.test("applyEdit writes the typed text: port, label, element and a drawn block", () => {
  let doc = scene();
  doc = applyEdit(doc, pack, { kind: "port", id: "in1" }, "$A$");
  assertEquals(doc.ports[0].label, "$A$");
  doc = applyEdit(doc, pack, { kind: "label", index: 0 }, "$R$");
  assertEquals(doc.labels[0].text, "$R$");
  assertThrows(() => applyEdit(doc, pack, { kind: "label", index: 0 }, "  "), /needs some text/);
  doc = applyEdit(doc, pack, { kind: "element", id: "and1" }, "$G_1$");
  assertEquals(doc.elements[0].label, "$G_1$");
  doc = applyEdit(doc, pack, { kind: "element", id: "and1" }, "");
  assertEquals(doc.elements[0].label, undefined);
});

Deno.test("a block element's label is its block text, and the request reads it from there", () => {
  let doc = newDoc();
  const r = addElement(doc, pack, BLOCK, [0, 0], 0, { shape: "rect", w: 6, h: 4, label: "ALU", pins: { left: ["A"], right: ["Y"] } });
  doc = r.doc;
  assertEquals(editRequest(doc, [{ kind: "element", id: r.id }], () => null), { kind: "element", id: r.id, name: "Block label", text: "ALU" });
  doc = applyEdit(doc, pack, { kind: "element", id: r.id }, "MUX");
  assertEquals(doc.elements[0].params.label, "MUX");
});

// ---- 5. connected parts stay connected ----------------------------------------------------------

Deno.test("a port sitting on a pin tip goes with its element, so the connection survives the move", () => {
  let doc = newDoc();
  const g = addElement(doc, pack, "and_gate", [0, 0]); doc = g.doc;
  const tip = endpoint(doc, pack, `${g.id}.A`).at;
  doc = addPort(doc, pack, tip, "in").doc;
  const moved = moveSelection(doc, pack, { elements: [g.id] }, [0, 5]);
  assertEquals(moved.ports[0].at, endpoint(moved, pack, `${g.id}.A`).at);
  assertEquals(Object.values(deriveNets(moved, pack)).some((refs) => refs.includes("in1") && refs.includes(`${g.id}.A`)), true);
});

Deno.test("a port stays where it was when it was never on that element", () => {
  let doc = scene();
  const moved = moveSelection(doc, pack, { elements: ["and1"] }, [0, 5]);
  assertEquals(moved.ports[0].at, [-10, 4]);
});

Deno.test("a port tapped onto a wire's run slides with the run when the wire reshapes", () => {
  let doc = newDoc();
  let r = addElement(doc, pack, "and_gate", [0, 0]); doc = r.doc; const g1 = r.id;
  r = addElement(doc, pack, "not_gate", [20, 6]); doc = r.doc; const g2 = r.id;
  const w = addWire(doc, pack, { kind: "pin", ref: `${g1}.Y` }, { kind: "pin", ref: `${g2}.A` });
  doc = w.doc;
  doc = addPort(doc, pack, [10, 3], "out", w.id).doc;
  const moved = moveSelection(doc, pack, { elements: [g2] }, [4, 4]);
  const corners = wireCorners(moved, pack, moved.wires[0]);
  const p = moved.ports[0].at;
  assertEquals(corners.some((c, i) => i && ((c[0] === corners[i - 1][0] && p[0] === c[0] && p[1] >= Math.min(c[1], corners[i - 1][1]) && p[1] <= Math.max(c[1], corners[i - 1][1])) || (c[1] === corners[i - 1][1] && p[1] === c[1] && p[0] >= Math.min(c[0], corners[i - 1][0]) && p[0] <= Math.max(c[0], corners[i - 1][0])))), true, `port ${p} on ${JSON.stringify(corners)}`);
});
