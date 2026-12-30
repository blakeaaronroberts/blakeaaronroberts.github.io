// Arrow-to-interface links: flags, stubs, the stored interface set and the #id address.
import * as D from "../src/doc.js";
import { project } from "../src/views.js";
import { arrowLinkFlags, stubInterfaces } from "../../shared/src/design/link.js";
import { addInterface, newInterfaceSet } from "../../shared/src/design/schema.js";
import { createConfig } from "../src/config.js";
import { memoryInterfaces } from "../src/links.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function two() {
  let { doc, id: a } = D.addBlock(D.newDoc("t"), "box", [0, 0]);
  let b; ({ doc, id: b } = D.addBlock(doc, "box", [200, 0]));
  doc = D.setBlockField(D.setBlockField(doc, a, "name", "A"), b, "name", "B");
  const e = D.addEdge(doc, { block: a, port: "@e1" }, { block: b, port: "@w1" });
  return { doc: D.setEdgeProps(e.doc, e.id, { rate: "1 Mbps" }), e: e.id };
}

Deno.test("an arrow keeps interfaceId through save and open", () => {
  const { doc, e } = two();
  const linked = D.setEdgeInterface(doc, e, "I3");
  eq(D.parse(D.serialize(linked)).edges[0].interfaceId, "I3");
  eq(D.setEdgeInterface(linked, e, null).edges[0].interfaceId, undefined, "cleared");
  let threw = false; try { D.setEdgeInterface(doc, "nope", "I1"); } catch { threw = true; } assert(threw);
});

Deno.test("old files open unchanged: no interfaceId appears", () => {
  const { doc } = two();
  const old = D.serialize(doc).replace("block-diagram/0.7", "block-diagram/0.5");
  const d = D.parse(old);
  eq(d.format, "block-diagram/0.7");
  assert(!("interfaceId" in d.edges[0]), "no link invented");
  assert(!D.serialize(d).includes("interfaceId"), "not written");
});

Deno.test("unlinked arrows are flagged; a stub links and clears the flag", () => {
  const { doc, e } = two(), set = newInterfaceSet();
  eq(arrowLinkFlags(doc, set).map((f) => [f.code, f.arrowId]), [["unlinked-arrow", e]]);
  const { set: s2, links } = stubInterfaces(doc, set);
  eq(links.length, 1);
  const linked = D.applyLinks(doc, links);
  eq(linked.edges[0].interfaceId, links[0].interfaceId);
  eq(arrowLinkFlags(linked, s2), []);
  eq(arrowLinkFlags(D.setEdgeInterface(doc, e, "I99"), s2).map((f) => f.code), ["unknown-interface"]);
});

Deno.test("embedded alone: no interface set, no flags, props kept", () => {
  const { doc } = two();
  eq(arrowLinkFlags(doc, null), []);
  eq(doc.edges[0].props, { rate: "1 Mbps" });
});

Deno.test("views live in block-diagram", () => {
  const { doc } = two();
  eq(project(doc, { view: "architecture" }).blocks.length, 2);
});

// ---- BUG18h: the arrow's interface dropdown and stub button ----

const sel = (e) => ({ block: [], edge: [e] });

Deno.test("with an interface set the arrow pane offers a dropdown of interfaces, a new one, and the stub button", () => {
  const { doc, e } = two(), store = memoryInterfaces(addInterface(newInterfaceSet(), { type: "usb" }).set);
  const p = createConfig(undefined, { interfaces: store }).pane(doc, sel(e));
  assert(p.html.includes('data-field="interfaceLink"'), "dropdown");
  assert(p.html.includes("&quot;I1&quot;") && p.html.includes("&quot;__new&quot;"), "options (SEL2: in the ui-select's data-options)");
  assert(p.html.includes('data-action="open-interface"'), "stub button");
  assert(!p.html.includes('data-field="interfaceId"'), "no free text");
});

Deno.test("without an interface set (embedded alone) the pane keeps the plain id field", () => {
  const { doc, e } = two(), p = createConfig().pane(doc, sel(e));
  assert(p.html.includes('data-field="interfaceId"') && !p.html.includes("interfaceLink") && !p.html.includes("open-interface"));
});

Deno.test("picking an interface links the arrow; New creates a stub with the arrow's props and links it", () => {
  const { doc, e } = two(), store = memoryInterfaces(addInterface(newInterfaceSet(), { type: "usb" }).set), c = createConfig(undefined, { interfaces: store });
  eq(c.onField(doc, "interfaceLink", "I1", sel(e)).edges[0].interfaceId, "I1");
  const made = c.onField(doc, "interfaceLink", "__new", sel(e));
  eq(made.edges[0].interfaceId, "I2");
  eq(store.read().interfaces.length, 2);
  eq(store.read().interfaces[1].properties.map((x) => x.name), ["rate"], "props carried");
  eq(c.onField(made, "interfaceLink", "", sel(e)).edges[0].interfaceId, undefined, "none clears");
});

Deno.test("the stub button creates and links an unlinked arrow, and only reports a linked one", () => {
  const { doc, e } = two(), store = memoryInterfaces(newInterfaceSet()), c = createConfig(undefined, { interfaces: store });
  const r = c.onAction(doc, "open-interface", { edge: e }, sel(e));
  eq(r.doc.edges[0].interfaceId, "I1"); eq(store.read().interfaces.length, 1);
  const again = c.onAction(r.doc, "open-interface", { edge: e }, sel(e));
  eq(store.read().interfaces.length, 1, "no second stub"); assert(again.message.includes("I1"));
});

// ---- PLAN1E: unlinked flag in the pane (warn only) and "outside" ----

Deno.test("with an interface set an unlinked arrow shows a warning; linked or embedded alone shows none", () => {
  const { doc, e } = two(), store = memoryInterfaces(addInterface(newInterfaceSet(), { type: "usb" }).set), c = createConfig(undefined, { interfaces: store });
  assert(c.pane(doc, sel(e)).html.includes("bd-warn"), "warned");
  assert(!c.pane(c.onField(doc, "interfaceLink", "I1", sel(e)), sel(e)).html.includes("bd-warn"), "linked: none");
  assert(!createConfig().pane(doc, sel(e)).html.includes("bd-warn"), "alone: none");
});

Deno.test("a block tagged outside lies outside the system (external still read)", async () => {
  const { sample } = await import("./sample.js");
  const { doc, host } = sample();
  const n = (d) => project(d, { view: "system" }).blocks.length;
  eq(n(D.setBlockField(doc, host, "tag", "outside")), n(doc));
  assert(n(D.setBlockField(doc, host, "tag", "")) !== n(doc), "untagged is inside");
});
