// PLAN1A: the design-flow data contract. Run: quarto run tools/shared/test/run.js
import {
  addInterface, addProperty, INTERFACE_FORMAT, interfaceName, newInterfaceSet, populate, problems, readDiagram, readInterfaces,
  readRequirements, removeInterface, trace,
} from "../src/design/index.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const load = async (n) => JSON.parse(await Deno.readTextFile(new URL(`./fixtures/design/${n}.json`, import.meta.url)));
const all = async () => ({ requirements: await load("requirements"), interfaces: await load("interfaces"), diagram: await load("diagram") });
const codes = (flags) => flags.map((f) => `${f.code}:${f.id}`);

Deno.test("the fixtures, CR through verification, trace clean", async () => {
  const d = await all();
  assertEquals(problems(d.interfaces), []);
  assertEquals(codes(trace(d)), []);
});

Deno.test("requirements: a v2 file (one customerId, no approval) and the autosave wrapper read without change", () => {
  const v2 = { version: 2, title: "t", customers: [{ id: "C1", text: "a" }], requirements: [{ id: "R1", customerId: "C1", statement: "s", opener: null, verification: "idea" }, { id: "R2", customerId: null, statement: "u", opener: null }] };
  const before = JSON.stringify(v2), r = readRequirements({ version: 1, doc: v2 });
  assertEquals(r.ers.map((e) => e.crIds), [["C1"], []]);
  assertEquals([r.ers[0].testIdea, r.ers[0].approval, r.ers[0].check], ["idea", null, null]);
  assertEquals(JSON.stringify(v2), before);
  assertEquals(readRequirements(null), null);
  assertEquals(readRequirements({ nothing: 1 }), null);
});

Deno.test("diagram: external blocks read as outside with their name as label, and a start arrow is reversed", async () => {
  const d = readDiagram(await load("diagram"));
  assertEquals([d.arrows[0].from, d.arrows[0].fromLabel, d.arrows[0].to], ["outside", "Wall", "b1"]);
  assertEquals([d.arrows[1].from, d.arrows[1].to], ["b1", "b2"]);
  assertEquals(d.blocks.map((b) => b.id), ["b1", "b2"]);
  assertEquals(readDiagram({ format: "circuit" }), null);
});

Deno.test("names are derived from ends and type, never stored", async () => {
  const d = await all(), set = readInterfaces(d.interfaces), bd = readDiagram(d.diagram);
  assertEquals(set.interfaces.map((i) => interfaceName(i, bd)), ["outside_Supply_acpwr", "Supply_Logger_dcpwr"]);
  assertEquals(interfaceName({ id: "I9", type: "", from: null, to: "b7" }, null), "unset_b7_other");
});

Deno.test("stable ids: an id is never reused after a delete", () => {
  let set = newInterfaceSet();
  assertEquals(set.format, INTERFACE_FORMAT);
  const a = addInterface(set, { from: "outside", to: "system" }), b = addInterface(a.set, {});
  set = removeInterface(b.set, b.id);
  assertEquals([a.id, b.id, addInterface(set, {}).id], ["I1", "I2", "I3"]);
  assertEquals(set.interfaces.length, 1);
  const p = addProperty(a.set, "I1", { name: "Vmin" });
  assertEquals(p.id, "P1");
  assertEquals(addProperty(p.set, "I1", {}).id, "P2");
  assertEquals(a.set.interfaces[0].properties, [], "edits never change the input");
});

Deno.test("trace: orphan CR and ER, unknown links, unapproved and unverified ERs", async () => {
  const d = await all();
  d.requirements.customers.push({ id: "C3", text: "x" });
  d.requirements.requirements.push({ id: "R3", customerIds: [], statement: "s", opener: null }, { id: "R4", customerIds: ["C9"], statement: "s", opener: null });
  d.interfaces.interfaces[0].erIds = ["R9"];
  const c = codes(trace(d));
  for (const want of ["orphan-cr:C3", "orphan-er:R3", "er-unapproved:R3", "er-unverified:R3", "unknown-cr:R4", "unknown-er:I1"]) assert(c.includes(want), `${want} in ${c}`);
  d.requirements.requirements[0].check.result = "fail";
  assert(codes(trace(d)).includes("er-failed:R1"));
});

Deno.test("trace: interface and property gaps", async () => {
  const d = await all(), [i1, i2] = d.interfaces.interfaces;
  i1.erIds = [];
  i2.properties.pop();
  Object.assign(i2.properties[0], { value: "", why: null, how: null, checks: {} });
  i2.properties[1].why = { kind: "er", ref: "R9", text: "" };
  i2.properties[1].checks.b2.result = "fail";
  const c = codes(trace(d));
  for (const want of ["orphan-interface:I1", "few-properties:I2", "no-value:I2.P1", "no-why:I2.P1", "no-how:I2.P1", "unverified:I2.P1@b1", "unverified:I2.P1@b2", "unknown-why:I2.P2", "failed:I2.P2@b2"]) assert(c.includes(want), `${want} in ${c}`);
});

Deno.test("trace: arrows and interfaces that disagree", async () => {
  const d = await all();
  delete d.diagram.edges[0].interfaceId;
  d.diagram.edges[1].interfaceId = "I9";
  let c = codes(trace(d));
  for (const want of ["unlinked-arrow:e4", "unknown-interface:e5", "no-arrow:I1", "no-arrow:I2"]) assert(c.includes(want), `${want} in ${c}`);
  d.diagram.edges[0].interfaceId = "I2";
  c = codes(trace(d));
  assert(c.includes("end-mismatch:e4"), `${c}`);
  d.interfaces.interfaces[1].to = "b8";
  assert(codes(trace(d)).includes("unknown-block:I2"));
});

Deno.test("severed: a tool alone gets no flags about documents it does not have", async () => {
  const d = await all();
  delete d.diagram.edges[0].interfaceId;
  assertEquals(codes(trace({ diagram: d.diagram })), []);
  assertEquals(codes(trace({ interfaces: d.interfaces })), []);
  assertEquals(codes(trace({ requirements: d.requirements })), []);
  assertEquals(codes(trace({})), []);
  assertEquals(populate({ diagram: d.diagram }), { interfaces: null, links: [], arrows: [] });
});

Deno.test("populate: an arrow with no interface gets a stub from its ends, label and old props", () => {
  const diagram = { format: "block-diagram/0.3", blocks: [{ id: "b1", name: "A", tag: "" }, { id: "b2", name: "B", tag: "" }],
    edges: [{ id: "e1", from: { block: "b1", port: "a" }, to: { block: "b2", port: "a" }, arrows: "end", label: { text: "A_B_dcpwr" }, props: { Vmin: "4.4V" } }] };
  const interfaces = newInterfaceSet(), r = populate({ diagram, interfaces });
  assertEquals(r.links, [{ arrowId: "e1", interfaceId: "I1" }]);
  const i = r.interfaces.interfaces[0];
  assertEquals([i.from, i.to, i.type, i.properties[0].name, i.properties[0].value], ["b1", "b2", "dcpwr", "Vmin", "4.4V"]);
  assertEquals(interfaces.interfaces, [], "input unchanged");
  // Run again before the diagram has stored the link: the stub is matched, not duplicated.
  const again = populate({ diagram, interfaces: r.interfaces });
  assertEquals([again.interfaces.interfaces.length, again.links], [1, r.links]);
});

Deno.test("populate: an interface made elsewhere is linked to its arrow, or proposed as a new one", async () => {
  const d = await all();
  delete d.diagram.edges[0].interfaceId;
  d.interfaces.interfaces[0].to = "system";   // made from an ER before the architecture existed
  d.diagram.edges.pop();
  const r = populate(d);
  assertEquals(r.links, [{ arrowId: "e4", interfaceId: "I1" }]);
  assertEquals(r.arrows, [{ interfaceId: "I2", from: "b1", to: "b2" }]);
  assertEquals(r.interfaces.interfaces.length, 2);
});

Deno.test("nav: hrefs, hash targets and focus", async () => {
  const { toolHref, targetId, focusTarget, openTool } = await import("../src/design/nav.js");
  assertEquals([toolHref("interface", "IF-1"), toolHref("requirements"), toolHref("nope")], ["../interface-definition/#IF-1", "../requirements/", null]);
  assertEquals(toolHref("diagram", "a b", { workbench: true }), "../workbench/?view=blocks#a%20b");
  assertEquals([targetId("#IF-1"), targetId("#a%20b"), targetId(""), targetId("#%E0%A4%A")], ["IF-1", "a b", null, null]);
  const el = { getAttribute: () => "IF-1", hasAttribute: () => false, setAttribute() {}, scrollIntoView() { this.s = 1; }, focus() { this.f = 1; } };
  const root = { querySelectorAll: () => [el] };
  assert(focusTarget(root, "IF-1") === el && el.s && el.f, "focused");
  assert(focusTarget(root, "X") === null && focusTarget(root, null) === null, "unknown id ignored");
  let opened = null;
  assert(openTool("interface", "IF-1", { win: { open: (...a) => { opened = a; } } }) && opened[0] === "../interface-definition/#IF-1", "opens");
  assert(!openTool("interface", "IF-1", { embedded: true, win: { open() { throw new Error("no"); } } }), "embed never navigates");
});

Deno.test("diagram: a block tagged outside reads as outside, like the legacy external tag", async () => {
  const raw = await load("diagram"), tagged = (t) => ({ ...raw, blocks: raw.blocks.map((b) => (b.tag === "external" ? { ...b, tag: t } : b)) });
  assertEquals(readDiagram(tagged("outside")).blocks.map((b) => b.id), readDiagram(raw).blocks.map((b) => b.id));
  assertEquals(readDiagram(tagged("Outside")).arrows[0].from, "outside");
});

Deno.test("diagram: an open arrow at an outside block runs between outside and the system; an arrow between two outside blocks is no interface", () => {
  const block = (id, tag) => ({ id, name: id, tag }), free = { at: [90, 0], name: "USB" }, on = { block: "b1", port: "@e1" };
  const read = (e, tag = "outside") => readDiagram({ format: "block-diagram/0.7", blocks: [block("b1", tag), block("b2", "outside")], edges: [{ id: "e1", arrows: "end", ...e }] }).arrows;
  assertEquals(read({ from: on, to: free }).map((a) => [a.from, a.fromLabel, a.to, a.toLabel, a.label]), [["outside", "b1", "system", undefined, "USB"]]);
  assertEquals(read({ from: free, to: on }).map((a) => [a.from, a.fromLabel, a.to, a.toLabel]), [["system", undefined, "outside", "b1"]]);
  assertEquals(read({ from: on, to: free, arrows: "start" }).map((a) => [a.from, a.to]), [["system", "outside"]]);
  assertEquals(read({ from: on, to: free }, "").map((a) => [a.from, a.to, a.toLabel]), [["b1", "outside", "USB"]]);
  assertEquals(read({ from: on, to: { block: "b2", port: "@w1" } }), []);
});
