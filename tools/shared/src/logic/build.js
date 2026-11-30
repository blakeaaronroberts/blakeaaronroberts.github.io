// Functions into one circuit (the Workbench's "Build circuit from function"). No DOM. Each output's smallest sum of
// products is made into gates by the pinned library's toCircuit; several outputs share their inputs and inverters. The
// drawing is laid out as an imported SystemVerilog gate circuit is (svlayout.js).

import { parse, toCircuit, fromTable } from "./model/logic/index.mjs";
import { layoutSvCircuit } from "../svlayout.js";

/** Every function over the same inputs (the union, in order of first appearance), so one table and one circuit hold them. */
export function shareVariables(functions) {
  const all = [...new Set(functions.flatMap((f) => f.variables))];
  return functions.map((f) => {
    if (f.variables.join(" ") === all.join(" ")) return f;
    let table = "";
    for (let row = 0; row < 1 << all.length; row++) {
      const r = f.variables.reduce((acc, v) => (acc << 1) | ((row >> (all.length - 1 - all.indexOf(v))) & 1), 0);
      table += f.table[r];
    }
    return fromTable({ id: f.id ?? f.output, output: f.output ?? f.id, variables: all, table });
  });
}

/** The circuit/0.3 object for `functions` (function/0.1 objects). Throws, with the reason, when one cannot be drawn. */
export function buildCircuit(functions, { id = "f", title } = {}) {
  const parts = shareVariables(functions).map((f) => {
    const full = fromTable({ id: f.id ?? f.output, output: f.output ?? f.id, variables: f.variables, table: f.table });
    const output = full.output ?? full.id;
    if (!full.table.includes("1") || !full.table.includes("0")) throw new Error(`${output} is constant, so it has no gates to build.`);
    return toCircuit(parse(full.minimal?.sop?.[0] ?? full.sop), { id, title: title ?? output, output, variables: full.variables });
  });
  const elements = new Map(), ports = new Map(), nets = {};
  parts.forEach((c, k) => {
    // Each output's gates get their own names; an inverter of an input is the same one for every output.
    const rename = (el) => (parts.length === 1 || el.startsWith("not_") ? el : `o${k + 1}_${el}`);
    const end = (ref) => { const [el, pin] = ref.split("."); return pin ? `${rename(el)}.${pin}` : el; };
    for (const e of c.elements) elements.set(rename(e.id), { ...e, id: rename(e.id) });
    for (const p of c.ports) ports.set(p.id, p.dir === "in" ? { ...p, side: "up" } : p);
    for (const refs of Object.values(c.nets)) {
      const [source, ...readers] = refs.map(end);
      const net = source.includes(".") ? `n_${source.split(".")[0]}` : source;
      nets[net] = [...new Set([source, ...(nets[net]?.slice(1) ?? []), ...readers])];
    }
  });
  const circuit = { schema: "circuit/0.3", id };   // 0.3: the layout writes straight legs
  if (title ?? parts[0].title) circuit.title = title ?? parts[0].title;
  Object.assign(circuit, { grid_cm: 0.25, elements: [...elements.values()], ports: [...ports.values()], wires: [], nets });
  return layoutSvCircuit(circuit);   // the SystemVerilog import's layout: input rails on top, no two nets along each other
}
