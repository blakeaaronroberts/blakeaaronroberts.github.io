import * as D from "../src/doc.js";
import { project } from "../src/views.js";
import { arrowLinkFlags, stubInterfaces } from "../../shared/src/design/link.js";
import { newInterfaceSet } from "../../shared/src/design/schema.js";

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
  const old = D.serialize(doc).replace("block-diagram/0.6", "block-diagram/0.5");
  const d = D.parse(old);
  eq(d.format, "block-diagram/0.6");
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
