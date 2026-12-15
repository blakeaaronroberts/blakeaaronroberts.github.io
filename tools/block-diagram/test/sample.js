// Test fixture: a three-block model.
import * as D from "../../block-diagram/src/index.js";

/** cpu and mem inside, host (tag external) outside. cpu-mem is internal; host-cpu and mem-host cross the boundary. */
export function sample() {
  let doc = D.newDoc("Sys"), cpu, mem, host;
  ({ doc, id: cpu } = D.addBlock(doc, "square", [100, 100])); ({ doc, id: mem } = D.addBlock(doc, "square", [250, 100])); ({ doc, id: host } = D.addBlock(doc, "square", [100, 400]));
  for (const [id, name, tag] of [[cpu, "CPU", ""], [mem, "Mem", ""], [host, "Host", "external"]]) { doc = D.setBlockField(doc, id, "name", name); if (tag) doc = D.setBlockField(doc, id, "tag", tag); }
  const port = (side, id) => { const r = D.addPort(doc, id, side, 0.5); doc = r.doc; return r.port; };
  const c1 = port("e", cpu), m1 = port("w", mem), c2 = port("s", cpu), h1 = port("n", host), m2 = port("s", mem), h2 = port("e", host);
  const edge = (a, pa, b, pb, type) => { const r = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb }); doc = r.doc; if (type) doc = D.setEdgeLabel(doc, r.id, { text: type }); return r.id; };
  const internal = edge(cpu, c1, mem, m1, "CPU_Mem_bus");
  const down = edge(host, h1, cpu, c2, "Host_CPU_usb");
  const up = edge(mem, m2, host, h2, "Mem_Host_log");
  return { doc, cpu, mem, host, internal, down, up };
}
