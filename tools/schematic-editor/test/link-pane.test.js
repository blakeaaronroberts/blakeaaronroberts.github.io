// UXFIX-E: the Selection pane's Link action. linkPairState is pure: null unless exactly two switches or push buttons
// are selected; otherwise the pair and whether they are already linked (the pane then offers Unlink).

import { addElement, addWire, linkSwitches, linkPairState, newDoc, parse, serialize } from "../src/doc.js";
import { assert, assertEquals, pack } from "./helpers.js";

function parts() {
  let { doc, id: a } = addElement(newDoc(), pack, "switch", [0, 0]);
  const s2 = addElement(doc, pack, "switch", [0, 10]);
  const btn = addElement(s2.doc, pack, "push_button", [0, 20]);
  const res = addElement(btn.doc, pack, "resistor", [0, 30]);
  return { doc: res.doc, a, b: s2.id, btn: btn.id, res: res.id };
}

Deno.test("two switches: the pane offers Link, then Unlink once they are linked", () => {
  const { doc, a, b } = parts();
  assertEquals(linkPairState(doc, [a, b]), { a, b, linked: false });
  assertEquals(linkPairState(linkSwitches(doc, pack, a, b), [b, a]), { a: b, b: a, linked: true });
});

Deno.test("a switch and a push button qualify", () => {
  const { doc, a, btn } = parts();
  assertEquals(linkPairState(doc, [a, btn]).linked, false);
});

Deno.test("anything but exactly two switches or push buttons gives no action", () => {
  const { doc, a, b, res } = parts();
  assertEquals(linkPairState(doc, [a]), null, "one");
  assertEquals(linkPairState(doc, [a, b, res]), null, "three");
  assertEquals(linkPairState(doc, [a, res]), null, "a resistor");
  assertEquals(linkPairState(doc, [a, "NOPE"]), null, "missing");
  assertEquals(linkPairState(doc, []), null, "none");
});
