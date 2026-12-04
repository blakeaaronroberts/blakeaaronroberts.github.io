// `circuit` to a SystemVerilog module, `scenario` to a testbench (C11.3).
//
//   exportModule(circuit)              { text, problems }
//   exportTestbench(circuit, scenario) { text, name, problems }
//
// Plain JavaScript, no file access. `problems` lists { where, construct,
// message }, `where` being an element, pin, net or port id; when it is not
// empty, `text` is null. What has no exact SystemVerilog form is refused, never
// approximated. Nothing is drawn back: wires, labels and layout are left out.

import { findRaces } from "../import/sv/races.mjs";
import { isInstance } from "../sim/flatten.mjs";
import { MODELS, outputPins } from "../sim/logic.mjs";
import { isWide } from "../sim/words.mjs";
import { simulate } from "../sim/simulate.mjs";

const KEYWORDS = new Set(`accept_on alias always always_comb always_ff always_latch and assert assign assume automatic before begin bind bins binsof bit
break buf bufif0 bufif1 byte case casex casez cell chandle checker class clocking cmos config const constraint context continue cover covergroup
coverpoint cross deassign default defparam design disable dist do edge else end endcase endchecker endclass endclocking endconfig endfunction
endgenerate endgroup endinterface endmodule endpackage endprimitive endprogram endproperty endspecify endsequence endtable endtask enum event
eventually expect export extends extern final first_match for force foreach forever fork forkjoin function generate genvar global highz0 highz1 if
iff ifnone ignore_bins illegal_bins implements implies import incdir include initial inout input inside instance int integer interconnect interface
intersect join join_any join_none large let liblist library local localparam logic longint macromodule matches medium modport module nand negedge
nettype new nexttime nmos nor noshowcancelled not notif0 notif1 null or output package packed parameter pmos posedge primitive priority program
property protected pull0 pull1 pulldown pullup pulsestyle_ondetect pulsestyle_onevent pure rand randc randcase randsequence rcmos real realtime ref
reg reject_on release repeat restrict return rnmos rpmos rtran rtranif0 rtranif1 s_always s_eventually s_nexttime s_until s_until_with scalared
sequence shortint shortreal showcancelled signed small soft solve specify specparam static string strong strong0 strong1 struct super supply0 supply1
sync_accept_on sync_reject_on table tagged task this throughout time timeprecision timeunit tran tranif0 tranif1 tri tri0 tri1 triand trior trireg
type typedef union unique unique0 unsigned until until_with untyped use uwire var vectored virtual void wait wait_order wand weak weak0 weak1 while
wildcard wire with within wor xnor xor`.split(/\s+/));
const ID = /^[A-Za-z][A-Za-z0-9_]*$/;

const GATES = { and_gate: "and", or_gate: "or", nand_gate: "nand", nor_gate: "nor", xor_gate: "xor" };
const ASYNC = { PREn: 1, CLRn: 1, SET: 1, RST: 1 };
/** What a flip-flop loads: an expression of its pins and its own q. */
const NEXT = {
  d_flipflop: (p) => p.D,
  d_flipflop_sr: (p) => p.D,
  t_flipflop: (p, q) => `${p.T} ^ ${q}`,
  // The last term changes nothing for known levels; it keeps J K = 1 0 at 1 when q is x.
  jk_flipflop: (p, q) => `(${p.J} & ~${q}) | (~${p.K} & ${q}) | (${p.J} & ~${p.K})`,
};

/** A set of names in one scope: fresh() gives `base`, or `base` with a number when it is taken. */
function scope() {
  const taken = new Set();
  return {
    claim(name) { if (taken.has(name)) return false; taken.add(name); return true; },
    fresh(base) {
      let name = base;
      for (let k = 2; taken.has(name) || KEYWORDS.has(name); k++) name = `${base}_${k}`;
      taken.add(name);
      return name;
    },
  };
}

/**
 * A body's ports as SystemVerilog declarations, in port order. A group whose
 * ports are name<hi> ... name<lo>, all in one direction, is a vector; every
 * other port is a single bit. Returns [{ name, dir, ids, lo }], ids most
 * significant first, lo null for a single bit.
 */
function declarations(body) {
  const dirs = new Map((body.ports ?? []).map((p) => [p.id, p.dir]));
  const vectors = new Map(); // port id -> declaration
  for (const [name, ids] of Object.entries(body.groups ?? {})) {
    if (ids.length < 2 || dirs.has(name) || !ID.test(name)) continue;
    const suffix = ids.map((id) => (id.startsWith(name) && /^(0|[1-9]\d*)$/.test(id.slice(name.length)) ? Number(id.slice(name.length)) : NaN));
    const lo = suffix[suffix.length - 1];
    if (suffix.some((n, i) => n !== lo + ids.length - 1 - i)) continue;
    if (ids.some((id) => dirs.get(id) !== dirs.get(ids[0]) || !dirs.has(id) || vectors.has(id))) continue;
    const d = { name, dir: dirs.get(ids[0]), ids, lo };
    for (const id of ids) vectors.set(id, d);
  }
  const out = [];
  for (const p of body.ports ?? []) {
    const d = vectors.get(p.id) ?? { name: p.id, dir: p.dir, ids: [p.id], lo: null };
    if (!out.includes(d)) out.push(d);
  }
  return out;
}
const range = (d) => (d.lo === null ? "" : `[${d.lo + d.ids.length - 1}:${d.lo}] `);
/** How a port bit is written inside the module. */
const bitRef = (d, id) => (d.lo === null ? d.name : `${d.name}[${d.lo + d.ids.length - 1 - d.ids.indexOf(id)}]`);

/** Export one body (the circuit, or one of its modules). `helpers` collects shared storage modules. */
function exportBody(name, body, modules, helper, report) {
  const at = (id) => (body === modules.top ? id : `${name}/${id}`);
  const decls = declarations(body);
  const names = scope();
  for (const d of decls) {
    if (KEYWORDS.has(d.name)) report(at(d.name), "name", `"${d.name}" is a SystemVerilog keyword; rename the port`);
    names.claim(d.name);
  }
  const portRef = new Map(decls.flatMap((d) => d.ids.map((id) => [id, bitRef(d, id)])));
  const declOf = new Map(decls.flatMap((d) => d.ids.map((id) => [id, d])));
  const elements = body.elements ?? [];
  const hasInstances = elements.some(isInstance);

  // ---- which pins are there, and who drives each net ------------------------------
  const netOf = new Map();
  for (const [n, refs] of Object.entries(body.nets ?? {})) for (const r of refs) netOf.set(r, n);
  const pinsOf = (e) => {
    if (isInstance(e)) {
      const m = modules.all[e.params.module];
      const ports = m?.ports ?? [];
      return { inputs: ports.filter((p) => p.dir === "in").map((p) => p.id), outputs: ports.filter((p) => p.dir === "out").map((p) => p.id), optional: {} };
    }
    const m = MODELS[e.type];
    return { inputs: typeof m.inputs === "function" ? m.inputs(e) : m.inputs, outputs: outputPins(m, e), optional: m.optional ?? {} };
  };
  const drivers = new Map();
  const readers = new Map();
  const push = (map, key, v) => (map.get(key) ?? map.set(key, []).get(key)).push(v);
  for (const p of body.ports ?? []) {
    const n = netOf.get(p.id);
    if (p.dir === "in") { if (n !== undefined) push(drivers, n, { port: p.id }); }
    else if (p.dir === "out") { if (n !== undefined) push(readers, n, p.id); else report(at(p.id), "undriven output", `output ${p.id} is not connected`); }
    else report(at(p.id), "port direction", `port ${p.id} is neither input nor output`);
  }
  const exported = [];
  for (const e of elements) {
    if (isInstance(e)) {
      if (!modules.all[e.params.module]) { report(at(e.id), "element block", `module "${e.params.module}" is not in the circuit`); continue; }
    } else if (!MODELS[e.type] || e.type === "switch" || e.type === "sr_latch" || MODELS[e.type].noExport) {
      const why = e.type === "sr_latch" ? "an SR latch's unknown state after S and R are released together has no SystemVerilog form; draw it with gates"
        : e.type === "block" ? "this block is not an instance of a module, so it has no logic" : `${e.type} has no SystemVerilog form here`;
      report(at(e.id), `element ${e.type}`, why);
      continue;
    } else if (isWide(MODELS[e.type], e)) {
      report(at(e.id), `element ${e.type}`, `${e.id} has word pins (wider than 1 bit), which have no SystemVerilog export yet`);
      continue;
    } else {
      if (e.params?.delay !== undefined) report(at(e.id), "delay", `${e.id} has a delay; exported logic has none`);
      if (e.params?.edge === "falling") report(at(e.id), "falling edge", `${e.id} is clocked on the falling edge, which is not exported yet`);
      const controls = Object.keys(ASYNC).filter((pin) => MODELS[e.type].sequential && netOf.has(`${e.id}.${pin}`));
      if (controls.length) report(at(e.id), "asynchronous control", `${e.id} uses ${controls.join(", ")}; asynchronous set and reset are not exported yet`);
    }
    exported.push(e);
    const { inputs, outputs, optional } = pinsOf(e);
    for (const pin of inputs) {
      const n = netOf.get(`${e.id}.${pin}`);
      if (n !== undefined) push(readers, n, `${e.id}.${pin}`);
      else if (!(pin in optional)) report(at(`${e.id}.${pin}`), "floating input", `input ${e.id}.${pin} is not connected`);
    }
    for (const pin of outputs) {
      const n = netOf.get(`${e.id}.${pin}`);
      if (n !== undefined) push(drivers, n, { element: e, pin });
    }
  }
  for (const n of Object.keys(body.nets ?? {})) {
    const d = drivers.get(n) ?? [];
    if (d.length > 1) report(at(n), "multiple drivers", `${d.map((x) => x.port ?? `${x.element.id}.${x.pin}`).join(" and ")} drive net ${n}`);
    for (const r of d.length === 0 ? readers.get(n) ?? [] : []) {
      if (!r.includes(".")) report(at(r), "undriven output", `nothing drives output ${r}`);
      else report(at(n), "undriven net", `nothing drives net ${n}, which ${r} reads`);
    }
  }

  // ---- names for nets -----------------------------------------------------------------
  const instName = new Map();
  for (const e of exported) instName.set(e.id, null);
  const stored = (d) => d?.element && MODELS[d.element.type]?.sequential && d.pin === "Q" && !hasInstances;
  const driverOf = (n) => (drivers.get(n) ?? [])[0];
  const outPorts = (n) => (readers.get(n) ?? []).filter((r) => !r.includes("."));
  // An output vector is a variable when always blocks drive every bit of it; otherwise it is a net.
  const home = new Map(); // net -> the output port that stands for it
  for (const n of Object.keys(body.nets ?? {})) {
    if (driverOf(n)?.port) continue;
    const outs = outPorts(n);
    if (outs.length) home.set(n, outs.includes(n) ? n : outs[0]);
  }
  const variable = new Set(decls.filter((d) => d.dir === "out" && d.ids.every((id) => home.get(netOf.get(id)) === id && stored(driverOf(netOf.get(id))))));
  const wires = [];
  const logics = [];
  const assigns = [];
  const expr = new Map();
  for (const n of Object.keys(body.nets ?? {})) {
    const d = driverOf(n);
    if (!d && !(readers.get(n) ?? []).length) continue;
    if (d?.port) expr.set(n, portRef.get(d.port));
    else if (home.has(n) && (!stored(d) || variable.has(declOf.get(home.get(n))))) expr.set(n, portRef.get(home.get(n)));
    else { const x = names.fresh(n); expr.set(n, x); (stored(d) ? logics : wires).push(x); }
    for (const id of outPorts(n)) if (portRef.get(id) !== expr.get(n)) assigns.push(`assign ${portRef.get(id)} = ${expr.get(n)};`);
  }
  for (const e of exported) instName.set(e.id, names.fresh(e.id));
  const pin = (e, p) => expr.get(netOf.get(`${e.id}.${p}`));
  const spare = (e, p, list = wires) => { const x = names.fresh(`${e.id}_${p}`); list.push(x); return x; };

  // ---- elements -------------------------------------------------------------------------
  const lines = [];
  const registers = new Map(); // clock -> [statement]
  const latches = [];
  for (const e of exported) {
    const id = instName.get(e.id);
    const out = (p) => pin(e, p);
    if (isInstance(e)) {
      const m = modules.all[e.params.module];
      const args = declarations(m).map((d) => {
        const bits = d.ids.map((b) => out(b) ?? (d.dir === "out" ? spare(e, b) : "1'bx"));
        if (d.dir === "out" && d.ids.every((b) => out(b) === undefined)) { wires.splice(-bits.length); return `.${d.name}()`; }
        return `.${d.name}(${bits.length === 1 ? bits[0] : join(bits, decls)})`;
      });
      lines.push(`${e.params.module} ${id}(${args.join(", ")});`);
    } else if (GATES[e.type]) {
      lines.push(`${GATES[e.type]} ${id}(${[out("Y") ?? spare(e, "Y"), ...pinsOf(e).inputs.map(out)].join(", ")});`);
    } else if (e.type === "not_gate" || e.type === "buffer") {
      lines.push(`${e.type === "buffer" ? "buf" : "not"} ${id}(${out("Y") ?? spare(e, "Y")}, ${out("A")});`);
    } else if (e.type === "vdd" || e.type === "ground") {
      if (out("1")) assigns.push(`assign ${out("1")} = 1'b${e.type === "vdd" ? 1 : 0};`);
    } else if (e.type === "mux2") {
      if (out("Y")) assigns.push(`assign ${out("Y")} = ${out("S")} ? ${out("I1")} : ${out("I0")};`);
    } else if (e.type === "decoder2to4") {
      for (let k = 0; k < 4; k++) if (out(`Y${k}`)) assigns.push(`assign ${out(`Y${k}`)} = ${k >> 1 ? "" : "~"}${out("A1")} & ${k & 1 ? "" : "~"}${out("A0")};`);
    } else if (e.type === "full_adder") {
      const [a, b, c] = [out("A"), out("B"), out("Cin")];
      if (out("S")) assigns.push(`assign ${out("S")} = ${a} ^ ${b} ^ ${c};`);
      if (out("Cout")) assigns.push(`assign ${out("Cout")} = (${a} & ${b}) | (${a} & ${c}) | (${b} & ${c});`);
    } else if (MODELS[e.type].sequential) {
      const pins = Object.fromEntries(MODELS[e.type].inputs.map((p) => [p, out(p)]));
      const latch = e.type === "d_latch";
      const q = out("Q") ?? spare(e, "Q", hasInstances ? wires : logics);
      const next = latch ? pins.D : pins.CE ? `${pins.CE} ? ${NEXT[e.type](pins, q)} : ${q}` : NEXT[e.type](pins, q);
      if (hasInstances) {
        // The importer takes a module with instances or with always blocks, not both.
        let d = next;
        if (!latch && next !== pins.D) { d = spare(e, "next"); assigns.push(`assign ${d} = ${next};`); }
        lines.push(`${helper(latch ? "storage_latch" : "storage_flipflop")} ${id}(.clk(${pins.CLK}), .d(${d}), .q(${q}));`);
      } else if (latch) latches.push(`always_latch\n    if (${pins.CLK}) ${q} <= ${pins.D};`);
      else push(registers, pins.CLK, `${q} <= ${next};`);
      if (out("Qn")) assigns.push(`assign ${out("Qn")} = ~${q};`);
    }
  }

  // ---- text --------------------------------------------------------------------------------
  const ports = decls.map((d) => `  ${d.dir === "in" ? "input  logic" : variable.has(d) ? "output logic" : "output wire "} ${range(d)}${d.name}`);
  const always = [...registers].map(([clk, list]) => (list.length === 1 ? `always_ff @(posedge ${clk})\n    ${list[0]}`
    : `always_ff @(posedge ${clk}) begin\n${list.map((x) => `    ${x}`).join("\n")}\n  end`));
  const text = [
    ...wires.map((w) => `wire  ${w};`), ...logics.map((w) => `logic ${w};`), ...assigns, ...lines, ...latches, ...always,
  ].map((l) => `  ${l}\n`).join("");
  return `module ${name}${ports.length ? `(\n${ports.join(",\n")}\n)` : ""};\n${text}endmodule\n`;
}

/** Bits, most significant first, as an expression: a whole vector of `decls` by its name, else a concatenation. */
function join(bits, decls) {
  const whole = decls.find((d) => d.lo !== null && d.ids.length === bits.length && d.ids.every((id, i) => bits[i] === bitRef(d, id)));
  return whole ? whole.name : `{${bits.join(", ")}}`;
}

const STORAGE = {
  storage_flipflop: (name) => `module ${name}(\n  input  logic clk,\n  input  logic d,\n  output logic q\n);\n  always_ff @(posedge clk)\n    q <= d;\nendmodule\n`,
  storage_latch: (name) => `module ${name}(\n  input  logic clk,\n  input  logic d,\n  output logic q\n);\n  always_latch\n    if (clk) q <= d;\nendmodule\n`,
};

/** The circuit as SystemVerilog: its modules first, then the top module, named after the circuit's id. */
export function exportModule(circuit) {
  const problems = [];
  const report = (where, construct, message) => {
    if (!problems.some((p) => p.where === where && p.construct === construct)) problems.push({ where, construct, message });
  };
  const all = circuit.modules ?? {};
  const names = scope();
  for (const name of [...Object.keys(all), circuit.id]) {
    if (KEYWORDS.has(name)) report(name, "name", `"${name}" is a SystemVerilog keyword; rename the module`);
    if (!names.claim(name)) report(name, "name", `the circuit and one of its modules are both called "${name}"`);
  }
  const helpers = new Map();
  const helper = (kind) => helpers.get(kind) ?? helpers.set(kind, names.fresh(kind)).get(kind);
  const modules = { all, top: circuit };
  const parts = [];
  for (const [name, m] of Object.entries(all)) parts.push(exportBody(name, m, modules, helper, report));
  parts.push(exportBody(circuit.id, circuit, modules, helper, report));
  if (problems.length) return { text: null, problems };
  return { text: [...[...helpers].map(([kind, name]) => STORAGE[kind](name)), ...parts].join("\n"), problems };
}

/**
 * A scenario as a testbench around the module exportModule() gives. Refused:
 * `initial` and `force`, data that changes with a clock edge, a clock that is
 * 1 at time 0 or rises from x (languages and simulators differ), loops that do
 * not settle, and anything the simulator itself refuses.
 */
export function exportTestbench(circuit, scenario) {
  const problems = [];
  const report = (where, construct, message) => {
    if (!problems.some((p) => p.where === where && p.construct === construct)) problems.push({ where, construct, message });
  };
  const names = scope();
  for (const n of [...Object.keys(circuit.modules ?? {}), circuit.id, "storage_flipflop", "storage_latch"]) names.claim(n);
  const name = names.fresh(scenario.id);
  const refuse = () => ({ text: null, name, problems });
  if (scenario.initial && Object.keys(scenario.initial).length) report(Object.keys(scenario.initial)[0], "initial", "a starting state cannot be set from a testbench; start with a reset or a load");
  if (scenario.force?.length) report(scenario.force[0].net, "force", "forced nets are not exported");
  if (problems.length) return refuse();
  let trace;
  try {
    trace = simulate(circuit, scenario);
  } catch (err) {
    report(scenario.id, "scenario", err.message);
    return refuse();
  }
  const { races, notes } = findRaces(circuit, scenario, trace);
  for (const r of races) report(r.element, "race", `${r.data.join(", ")} and ${r.clock.join(", ")} change together at step ${r.step}, a clock edge of ${r.element}; SystemVerilog does not fix which comes first`);
  for (const n of notes) {
    if (n.kind === "start") report(n.element, "clock high at the start", `${n.clock} is already 1 at step 0; SystemVerilog may or may not count an edge there`);
    else report(n.element, "edge from an unknown clock", `${n.clock} rises from x or z at step ${n.step}; SystemVerilog counts an edge there and the simulator does not count a certain one`);
  }
  for (const w of trace.warnings ?? []) if (w.kind === "loop") report(w.signals[0], "unsettled loop", w.message);
  if (problems.length) return refuse();

  const decls = declarations(circuit);
  const level = Object.fromEntries((circuit.ports ?? []).filter((p) => p.dir === "in").map((p) => [p.id, "Z"])); // an input the scenario leaves out floats
  const inner = scope();
  for (const d of decls) inner.claim(d.name);
  const dut = inner.fresh("dut");
  const lines = [];
  scenario.steps.forEach((step, k) => {
    if (step.label) lines.push(`// ${step.label.replace(/[^\x20-\x7e]+/g, " ").trim()}`.trimEnd());
    for (const [id, v] of Object.entries(step.values)) level[id] = v;
    for (const d of decls) {
      if (d.dir !== "in" || !(k === 0 || d.ids.some((id) => id in step.values))) continue;
      lines.push(`${d.name} = ${d.ids.length}'b${d.ids.map((id) => level[id].toLowerCase()).join("")};`);
    }
    lines.push(`#${step.duration};`);
  });
  const vars = decls.map((d) => `  ${d.dir === "in" ? "logic" : "wire "} ${range(d)}${d.name};`);
  const text = `module ${name};\n${vars.join("\n")}\n\n  ${circuit.id} ${dut}(${decls.map((d) => `.${d.name}(${d.name})`).join(", ")});\n\n  initial begin\n${
    lines.map((l) => `    ${l}\n`).join("")}    $finish;\n  end\nendmodule\n`;
  return { text, name, problems };
}
