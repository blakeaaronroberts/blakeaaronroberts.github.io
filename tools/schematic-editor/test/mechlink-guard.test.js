// UXFIX-E: a stored mechanical link is kept only when both ends are switches in the file; copy and paste of a linked
// pair links the copy to itself, and a link with one end outside the selection is not copied.

import { addElement, extractFragment, linkSwitches, newDoc, parse, pasteFragment, serialize } from "../src/doc.js";
import { assert, assertEquals, pack } from "./helpers.js";

function switches() {
  let { doc, id: a } = addElement(newDoc(), pack, "switch", [0, 0]);
  const s2 = addElement(doc, pack, "switch", [0, 10]);
  const btn = addElement(s2.doc, pack, "push_button", [0, 20]);
  const r = addElement(btn.doc, pack, "resistor", [0, 30]);
  return { doc: r.doc, a, b: s2.id, c: r.id };
}

Deno.test("a stored link to a missing part or a non-switch is dropped on open; a valid one stays", () => {
  const { doc, a, b, c } = switches();
  const raw = JSON.parse(serialize(doc, pack));
  raw.annotations = { ...(raw.annotations ?? {}), "schematic-editor": { ...(raw.annotations?.["schematic-editor"] ?? {}),
    mechanical_links: [{ a, b: "NOPE" }, { a, b: c }, { a, b }] } };
  assertEquals(parse(JSON.stringify(raw)).doc.groups?.mechanical_links, [{ a, b }]);
  raw.annotations["schematic-editor"].mechanical_links = [{ a, b: "NOPE" }];
  assertEquals(parse(JSON.stringify(raw)).doc.groups?.mechanical_links, undefined);
});

Deno.test("copying a linked pair pastes a copy linked to itself and keeps the original link", () => {
  const { doc, a, b } = switches();
  const linked = linkSwitches(doc, pack, a, b);
  const frag = extractFragment(linked, pack, { elements: [a, b] });
  const r = pasteFragment(linked, pack, frag, [4, 0]);
  const links = r.doc.groups.mechanical_links;
  assertEquals(links.length, 2);
  assert(links.some((l) => l.a === a && l.b === b), "original link kept");
  const fresh = links.find((l) => l.a !== a && l.a !== b);
  assert(fresh, "a new link for the copy");
  assert(r.selection.elements.includes(fresh.a) && r.selection.elements.includes(fresh.b), "the copy is what was pasted");
  assert(r.doc.elements.some((e) => e.id === fresh.a && e.type === "switch"));
  assert(r.doc.elements.some((e) => e.id === fresh.b && e.type === "switch"));
});

Deno.test("copying one end of a link does not copy the link", () => {
  const { doc, a, b } = switches();
  const linked = linkSwitches(doc, pack, a, b);
  const frag = extractFragment(linked, pack, { elements: [a] });
  assertEquals(frag.mechanical_links, undefined);
  const r = pasteFragment(linked, pack, frag, [4, 0]);
  assertEquals(r.doc.groups.mechanical_links.length, 1);
});
