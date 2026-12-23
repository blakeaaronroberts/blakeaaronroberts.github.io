// SYM1: the dashed mechanical-link annotation joins two switches (S1A/S1B "mechanically linked").

import { addElement, deleteSelection, linkSwitches, newDoc, parse, serialize, unlinkSwitches } from "../src/doc.js";
import { drawing, exportSvg as svgOf } from "../src/export.js";
import { assert, assertEquals, assertThrows, pack } from "./helpers.js";

function two() {
  let { doc, id: a } = addElement(newDoc(), pack, "switch", [0, 0]);
  const r = addElement(doc, pack, "push_button", [0, 10]);
  return { doc: r.doc, a, b: r.id };
}

Deno.test("linking two switches stores one link in the editor's data and survives save and open", () => {
  const { doc, a, b } = two();
  const linked = linkSwitches(doc, pack, a, b);
  assertEquals(linked.groups.mechanical_links, [{ a, b }]);
  const raw = JSON.parse(serialize(linked, pack));
  assertEquals(raw.annotations["schematic-editor"].mechanical_links, [{ a, b }]);
  assertEquals(parse(serialize(linked, pack)).doc.groups.mechanical_links, [{ a, b }]);
  assertEquals(linkSwitches(linked, pack, b, a).groups.mechanical_links.length, 1, "the same pair is linked once");
});

Deno.test("only two different switches can be linked", () => {
  const { doc, a } = two();
  const r = addElement(doc, pack, "resistor", [10, 0]);
  assertThrows(() => linkSwitches(r.doc, pack, a, r.id), /switch/);
  assertThrows(() => linkSwitches(doc, pack, a, a), /two/);
});

Deno.test("unlinking removes the link; deleting a switch drops its links", () => {
  const { doc, a, b } = two();
  const linked = linkSwitches(doc, pack, a, b);
  assertEquals(unlinkSwitches(linked, a, b).groups?.mechanical_links, undefined);
  const gone = deleteSelection(linked, pack, { elements: [a], wires: [], ports: [], labels: [], junctions: [] });
  assertEquals(gone.groups?.mechanical_links, undefined);
});

Deno.test("a link is drawn as one dashed line, on screen and in the exported SVG", () => {
  const { doc, a, b } = two();
  const d = drawing(linkSwitches(doc, pack, a, b), pack);
  assertEquals(d.links.length, 1);
  assertEquals(d.links[0].points.length, 2);
  const svg = svgOf(linkSwitches(doc, pack, a, b), pack);
  assert(svg.includes(`<path data-link="${a}-${b}" d="M `) && /stroke-dasharray="[^"]+">\s*<path data-link=/.test(svg), "a dashed path in the SVG");
});

Deno.test("a file with a bad link is refused readably", () => {
  const { doc } = two();
  const raw = JSON.parse(serialize(doc, pack));
  raw.annotations = { "schematic-editor": { mechanical_links: [{ a: "S1" }] } };
  raw.schema = raw.schema ?? "circuit/0.3";
  assertThrows(() => parse(JSON.stringify(raw)), /mechanical_links/);
});
