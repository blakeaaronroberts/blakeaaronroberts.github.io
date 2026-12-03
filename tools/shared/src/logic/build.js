// Functions into one circuit (the Workbench's "Build circuit from function"). No DOM. Each output's smallest sum of
// products (or product of sums) is made into 2-input gates: AND-OR and OR-AND by the pinned library's toCircuit,
// NAND-only here. Several outputs share their inputs and inverters. The drawing is laid out as an imported
// SystemVerilog gate circuit is (svlayout.js).

import { parse, toCircuit, fromTable } from "./model/logic/index.mjs";
import { layoutSvCircuit } from "../svlayout.js";

/** The gate styles a function can be built in: AND-OR from the sum of products, OR-AND from the product of sums, NAND only. */
export const STYLES = ["sop", "pos", "nand"];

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

/**
 * An expression of NOT, AND and OR (a minimal sum of products) as 2-input NAND gates, in the shape toCircuit returns.
 * Each node can be read true (T) or complemented (F): an AND is NAND then an inverter, an OR is a NAND of its
 * complemented halves, and an inverter is a NAND with both inputs on one net (one per signal, shared).
 */
function nandCircuit(tree, { output, variables }) {
  const elements = [], readers = new Map(), inverse = new Map(), memo = new Map();
  let count = 0;
  const connect = (source, reader) => { if (!readers.has(source)) readers.set(source, []); readers.get(source).push(reader); };
  const nand = (a, b, id = `g${++count}`) => {
    connect(a, `${id}.A`); connect(b, `${id}.B`);
    elements.push({ id, type: "nand_gate", at: [0, 0] });
    return `${id}.Y`;
  };
  const invert = (s) => {
    if (!inverse.has(s)) { const t = nand(s, s, variables.includes(s) ? `inv_${s}` : undefined); inverse.set(s, t); inverse.set(t, s); }
    return inverse.get(s);
  };
  const halves = (n) => {
    const mid = Math.ceil(n.args.length / 2), part = (args) => (args.length === 1 ? args[0] : { t: n.t, args });
    return [part(n.args.slice(0, mid)), part(n.args.slice(mid))];
  };
  function read(n, want) {   // a source that is n (want true) or NOT n (want false)
    const key = `${want}:${JSON.stringify(n)}`;
    if (memo.has(key)) return memo.get(key);
    let s;
    if (n.t === "var") s = want ? n.name : invert(n.name);
    else if (n.t === "not") s = read(n.a, !want);
    else if (n.t === "and") { const [l, r] = halves(n); s = want ? invert(read(n, false)) : nand(read(l, true), read(r, true)); }
    else if (n.t === "or") { const [l, r] = halves(n); s = want ? nand(read(l, false), read(r, false)) : invert(read(n, true)); }
    else throw new Error(`a NAND circuit cannot hold ${n.t === "const" ? "a constant" : `a ${n.t}`}`);
    memo.set(key, s);
    return s;
  }
  connect(read(tree, true), output);
  const nets = {};
  for (const [source, rs] of readers) nets[source.includes(".") ? `n_${source.split(".")[0]}` : source] = [source, ...rs];
  for (const name of variables) if (!(name in nets)) nets[name] = [name];
  const ports = [...variables.map((name) => ({ id: name, dir: "in", at: [0, 0] })), { id: output, dir: "out", at: [0, 0] }];
  return { elements, ports, nets };
}

/**
 * The circuit/0.3 object for `functions` (function/0.1 objects), in a gate `style` (STYLES; "sop" when not given).
 * Throws, with the reason, when one cannot be drawn.
 */
export function buildCircuit(functions, { id = "f", title, style = "sop" } = {}) {
  if (!STYLES.includes(style)) throw new Error(`There is no gate style called ${style}.`);
  const parts = shareVariables(functions).map((f) => {
    const full = fromTable({ id: f.id ?? f.output, output: f.output ?? f.id, variables: f.variables, table: f.table });
    const output = full.output ?? full.id;
    if (!full.table.includes("1") || !full.table.includes("0")) throw new Error(`${output} is constant, so it has no gates to build.`);
    const options = { id, title: title ?? output, output, variables: full.variables };
    if (style === "pos") return toCircuit(parse(full.minimal?.pos?.[0] ?? full.pos), options);
    const sop = parse(full.minimal?.sop?.[0] ?? full.sop);
    return style === "nand" ? { title: options.title, ...nandCircuit(sop, options) } : toCircuit(sop, options);
  });
  const elements = new Map(), ports = new Map(), nets = {};
  parts.forEach((c, k) => {
    // Each output's gates get their own names; an inverter of an input is the same one for every output.
    const rename = (el) => (parts.length === 1 || el.startsWith("not_") || el.startsWith("inv_") ? el : `o${k + 1}_${el}`);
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
