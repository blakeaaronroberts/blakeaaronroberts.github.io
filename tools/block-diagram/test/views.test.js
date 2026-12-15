// IF1: the naming rule and the three views, over the block-diagram document. Pure, no DOM.
import * as D from "../../block-diagram/src/index.js";
import { sample } from "./sample.js";
import { fullName, parseName, part, project, syncNames, typeOf } from "../src/views.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("the naming rule: from_to_type reads back, with a type that may hold underscores", () => {
  eq(parseName("A_B_spi"), { from: "A", to: "B", type: "spi" });
  eq(parseName("A_B_i2c_fast"), { from: "A", to: "B", type: "i2c_fast" });
  eq(parseName("spi"), null); eq(parseName("A_B"), null); eq(parseName("A__x"), null);
  eq(part("  Main CPU_1 "), "Main-CPU-1"); eq(part("", "b3"), "b3");
});

Deno.test("fullName uses the block names (blank falls back to the id) and keeps the separator unambiguous", () => {
  let { doc, cpu, mem, down } = sample();
  eq(fullName(doc, D.edge(doc, down), "usb"), "Host_CPU_usb");
  doc = D.setBlockField(doc, cpu, "name", "Main CPU");
  eq(fullName(doc, D.edge(doc, down), "usb"), "Host_Main-CPU_usb");
  doc = D.setBlockField(doc, mem, "name", "");
  const up = doc.edges.find((e) => e.from.block === mem);
  eq(fullName(doc, up, "log"), `${mem}_Host_log`);
});

Deno.test("syncNames rewrites each named edge from the block names and leaves unnamed edges alone", () => {
  let { doc, cpu, internal, down, mem } = sample();
  const bare = D.addEdge(doc, { block: cpu, port: D.block(doc, cpu).ports[0].id }, { block: mem, port: D.block(doc, mem).ports[1].id });
  doc = D.setBlockField(bare.doc, cpu, "name", "Core");
  const out = syncNames(doc);
  eq(D.edge(out, internal).label.text, "Core_Mem_bus"); eq(D.edge(out, down).label.text, "Host_Core_usb");
  eq(D.edge(out, bare.id).label, null);
  assert(syncNames(out) === out, "already in step: the same document comes back");
  eq(typeOf(D.edge(out, internal)), "bus");
  eq(typeOf({ label: { text: "plain" } }), "plain"); eq(typeOf({ label: null }), "");
});

Deno.test("architecture view: every block and every interface, the model untouched", () => {
  const { doc } = sample();
  assert(project(doc, { view: "architecture" }) === doc, "the same document, not a copy");
});

Deno.test("block view: the block, its neighbours and the edges between them", () => {
  const { doc, cpu, mem, host, internal, down, up } = sample();
  const v = project(doc, { view: "block", blockId: mem });
  eq(v.blocks.map((b) => b.id).sort(), [cpu, host, mem].sort()); eq(v.edges.map((e) => e.id).sort(), [internal, up].sort());
  const h = project(doc, { view: "block", blockId: host });
  eq(h.blocks.map((b) => b.id).sort(), [cpu, host, mem].sort()); eq(h.edges.map((e) => e.id).sort(), [down, up].sort());
  assert(project(doc, { view: "block", blockId: "nope" }) === doc, "an unknown block shows the architecture");
});

Deno.test("system view: one system block, the external blocks, only the edges that cross, joined to ports on the system block", () => {
  const { doc, host, down, up, internal } = sample();
  const v = project(doc, { view: "system" });
  eq(v.blocks.map((b) => b.id), ["system", host]); eq(v.blocks[0].name, "Sys");
  eq(v.edges.map((e) => e.id).sort(), [down, up].sort());
  assert(!v.edges.some((e) => e.id === internal), "an internal interface is not drawn");
  const sys = v.blocks[0];
  assert(sys.x === 100 && sys.y === 100 && sys.w >= 150, "the system block covers the blocks inside it");
  eq(sys.ports.length, 2);
  for (const e of v.edges) { const end = [e.from, e.to].find((x) => x.block === "system"); assert(end && sys.ports.some((p) => p.id === end.port), "each crossing edge ends on a system port"); D.edgePath(v, e); }
  eq(D.edge(v, down).from.block, host); eq(D.edge(v, down).to.block, "system");   // direction kept
  eq(D.edge(doc, down).to.block, doc.blocks[0].id);   // the model was not touched
});

Deno.test("system view: two edges to the same side get distinct, ordered ports", () => {
  let { doc, cpu, host } = sample();
  const p = D.addPort(D.addPort(doc, host, "e", 0.3).doc, cpu, "w", 0.3);
  doc = D.addEdge(p.doc, { block: host, port: D.block(p.doc, host).ports.at(-1).id }, { block: cpu, port: p.port }).doc;
  const v = project(doc, { view: "system" }), sides = v.blocks[0].ports.map((q) => q.side + q.t);
  eq(new Set(sides).size, sides.length, "no two ports at the same place");
});

Deno.test("abbreviated names show the type only; full names show the stored name", () => {
  const { doc, internal } = sample();
  eq(project(doc, { names: "abbreviated" }).edges.find((e) => e.id === internal).label.text, "bus");
  eq(project(doc, { names: "full" }).edges.find((e) => e.id === internal).label.text, "CPU_Mem_bus");
  eq(D.edge(doc, internal).label.text, "CPU_Mem_bus");
});
