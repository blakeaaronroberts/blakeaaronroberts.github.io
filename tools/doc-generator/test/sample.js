// Test fixture: a three-block diagram (CPU, Mem inside; Host external) and a requirements document.
import * as D from "../../block-diagram/src/index.js";

export function sampleDiagram({ props = true } = {}) {
  let doc = D.newDoc("Sys"), cpu, mem, host;
  ({ doc, id: cpu } = D.addBlock(doc, "square", [100, 100])); ({ doc, id: mem } = D.addBlock(doc, "square", [250, 100])); ({ doc, id: host } = D.addBlock(doc, "square", [100, 400]));
  for (const [id, name, tag] of [[cpu, "CPU", ""], [mem, "Mem", ""], [host, "Host", "external"]]) { doc = D.setBlockField(doc, id, "name", name); if (tag) doc = D.setBlockField(doc, id, "tag", tag); }
  const port = (side, id) => { const r = D.addPort(doc, id, side, 0.5); doc = r.doc; return r.port; };
  const c1 = port("e", cpu), m1 = port("w", mem), c2 = port("s", cpu), h1 = port("n", host), m2 = port("s", mem), h2 = port("e", host);
  const edge = (a, pa, b, pb, type) => { const r = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb }); doc = r.doc; if (type) doc = D.setEdgeLabel(doc, r.id, { text: type }); return r.id; };
  const internal = edge(cpu, c1, mem, m1, "CPU_Mem_bus");
  const down = edge(host, h1, cpu, c2, "Host_CPU_usb");
  const up = edge(mem, m2, host, h2, "Mem_Host_log");
  if (props) { doc = D.setEdgeProps(doc, down, { voltage: "5 V", "max current": "500 mA", "data rate": "12 Mb/s" }); doc = D.setEdgeProps(doc, up, { rate: "1 kB/s" }); }
  return { doc: JSON.parse(D.serialize(doc)), cpu, mem, host, internal, down, up };
}

export const sampleRequirements = () => ({ version: 1, title: "Reqs", requirements: [
  { id: "R1", kind: "functional", categories: [], fields: {}, statement: "The system shall log data to the host.", statementEdited: true, source: {}, verification: {}, status: "draft", notes: "", traits: {} },
  { id: "R2", kind: "functional", categories: [], fields: {}, statement: "The system shall draw less than 5 W.", statementEdited: true, source: {}, verification: {}, status: "draft", notes: "", traits: {} },
] });
