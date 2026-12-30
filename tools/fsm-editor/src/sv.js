// SystemVerilog for a machine (FSM2.5) and the reader for that same text. No DOM.
// toSv(doc, options): one module, a state register (always_ff) and two always_comb blocks (next state, outputs). Flip-flop type does not
// change the text: the register is a D register holding the encoded state (JK, T and SR are shown as equations, not as SystemVerilog cells).
// options: { edge: "rising"|"falling", reset: "sync"|"async", level: "high"|"low", unused: "reset"|"dontcare" } (default: the machine's options).
// fromSv(text) reads text this file wrote (not arbitrary SystemVerilog) back into a document: ports, enum codes, the register, both blocks.
import { combinations, encode } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { analyze } from "./analysis.js";
import { defaultOptions, fromFsm, setSource, toFsm } from "./doc.js";
import { tableToDoc, transitionTable } from "./tabled.js";

const lit = (n, bits) => `${n}'b${bits}`;
const level = (v) => (v === "-" ? "1'bx" : `1'b${v}`);
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
/** The reserved words of IEEE 1800: none can be a module, port or state name. */
const KEYWORDS = new Set(`accept_on alias always always_comb always_ff always_latch and assert assign assume automatic before begin bind bins binsof bit break buf bufif0 bufif1 byte
case casex casez cell chandle checker class clocking cmos config const constraint context continue cover covergroup coverpoint cross deassign default defparam design disable dist do
edge else end endcase endchecker endclass endclocking endconfig endfunction endgenerate endgroup endinterface endmodule endpackage endprimitive endprogram endproperty endsequence endspecify endtable endtask
enum event eventually expect export extends extern final first_match for force foreach forever fork forkjoin function generate genvar global highz0 highz1
if iff ifnone ignore_bins illegal_bins implements implies import incdir include initial inout input inside instance int integer interconnect interface intersect
join join_any join_none large let liblist library local localparam logic longint macromodule matches medium modport module nand negedge nettype new nexttime nmos nor noshowcancelled not notif0 notif1 null
or output package packed parameter pmos posedge primitive priority program property protected pull0 pull1 pulldown pullup pulsestyle_ondetect pulsestyle_onevent pure
rand randc randcase randsequence rcmos real realtime ref reg reject_on release repeat restrict return rnmos rpmos rtran rtranif0 rtranif1
s_always s_eventually s_nexttime s_until s_until_with scalared sequence shortint shortreal showcancelled signed small soft solve specify specparam static string strong strong0 strong1 struct super supply0 supply1 sync_accept_on sync_reject_on
table tagged task this throughout time timeprecision timeunit tran tranif0 tranif1 tri tri0 tri1 triand trior trireg type typedef
union unique unique0 unsigned until until_with untyped use uwire var vectored virtual void wait wait_order wand weak weak0 weak1 while wildcard wire with within wor xnor xor`.split(/\s+/));

/** The SystemVerilog text of a machine, or throws a plain sentence when it cannot be written. */
export function toSv(doc, options = {}) {
  const m = doc.machine, o = m.options ?? defaultOptions();
  const edge = options.edge ?? o.clockEdge, style = options.reset ?? o.resetStyle, lvl = options.level ?? o.resetLevel, unused = options.unused ?? o.unused;
  const a = analyze(doc);
  if (!a.readable) throw new Error(a.problems[0] ?? "A condition cannot be read.");
  const fsm = toFsm(doc), enc = encode(fsm), t = transitionTable(doc), k = m.inputs.length, w = enc.width;
  const rst = m.reset_input ?? (lvl === "low" ? "rst_n" : "rst");
  const names = [m.id, "clk", rst, ...m.inputs, ...m.outputs, "state", "next_state", ...doc.states.map((s) => s.id)];
  if (names.some((n) => !IDENT.test(n))) throw new Error(`"${names.find((n) => !IDENT.test(n))}" is not a SystemVerilog identifier.`);
  const word = names.find((n) => KEYWORDS.has(n));
  if (word) throw new Error(`"${word}" is a SystemVerilog keyword; rename it to get SystemVerilog.`);
  if (new Set(names.slice(1)).size !== names.length - 1) throw new Error(`A name is used twice (the machine uses clk, ${rst}, state and next_state too).`);
  const active = lvl === "low" ? `!${rst}` : rst, clkEdge = `${edge === "falling" ? "negedge" : "posedge"} clk`;
  const sens = style === "async" ? `${clkEdge} or ${lvl === "low" ? "negedge" : "posedge"} ${rst}` : clkEdge;
  const concat = m.inputs.join(", ");
  const L = [];
  L.push(`module ${m.id} (`, "  input  logic clk,", `  input  logic ${rst}${m.inputs.length || m.outputs.length ? "," : ""}`);
  m.inputs.forEach((n, i) => L.push(`  input  logic ${n}${i < m.inputs.length - 1 || m.outputs.length ? "," : ""}`));
  m.outputs.forEach((n, i) => L.push(`  output logic ${n}${i < m.outputs.length - 1 ? "," : ""}`));
  L.push(");", `  typedef enum logic [${w - 1}:0] {`);
  doc.states.forEach((s, i) => L.push(`    ${s.id} = ${lit(w, enc.codes[s.id])}${i < doc.states.length - 1 ? "," : ""}`));
  L.push("  } state_t;", "  state_t state, next_state;", "", `  // ${style === "async" ? "asynchronous" : "synchronous"} reset, active ${lvl}, ${edge} clock edge`,
    `  always_ff @(${sens}) begin`, `    if (${active}) state <= ${m.reset};`, "    else state <= next_state;", "  end", "", "  // next state", "  always_comb begin", "    next_state = state;", "    case (state)");
  const unusedCodes = combinations(w).filter((c) => enc.stateOf[c] === undefined);
  for (const s of doc.states) {
    L.push(`      ${s.id}: begin`);
    const rows = t.rows.filter((r) => r.state === s.id);
    if (!k) L.push(`        next_state = ${rows[0].next === "-" ? "'x" : rows[0].next};`);
    else {
      L.push(`        case ({${concat}})`);
      for (const r of rows) if (r.next !== "-") L.push(`          ${lit(k, r.inputs)}: next_state = ${r.next};`); else if (r.status === "dontcare") L.push(`          ${lit(k, r.inputs)}: next_state = 'x;`);
      L.push("          default: ;", "        endcase");
    }
    L.push("      end");
  }
  if (unusedCodes.length) L.push(`      default: next_state = ${unused === "reset" ? m.reset : "'x"};`);
  L.push("    endcase", "  end", "", "  // outputs", "  always_comb begin");
  if (!m.outputs.length) L.push("    // no outputs");
  else {
    L.push(...m.outputs.map((n) => `    ${n} = 1'bx;`), "    case (state)");
    for (const s of doc.states) {
      L.push(`      ${s.id}: begin`);
      if (m.kind === "moore" || !k) L.push(...m.outputs.map((n) => `        ${n} = ${level(m.kind === "moore" ? s.outputs[n] : t.rows.find((r) => r.state === s.id).outputs[n])};`));
      else {
        L.push(`        case ({${concat}})`);
        for (const r of t.rows.filter((r) => r.state === s.id && r.status !== "unspecified" && r.status !== "dontcare")) L.push(`          ${lit(k, r.inputs)}: begin ${m.outputs.map((n) => `${n} = ${level(r.outputs[n])};`).join(" ")} end`);
        L.push("          default: ;", "        endcase");
      }
      L.push("      end");
    }
    L.push("      default: ;", "    endcase");
  }
  L.push("  end", "endmodule");
  return `${L.join("\n")}\n`;
}

/** { doc, options } from text toSv wrote. Throws a plain sentence when the text is not that. Unspecified combinations stay unspecified. */
export function fromSv(text) {
  const lines = String(text).split(/\r?\n/);
  const fail = (what) => { throw new Error(`This is not SystemVerilog this tool wrote (${what}).`); };
  const mod = (lines.map((l) => /^module (\w+) \($/.exec(l)).find(Boolean) ?? fail("no module"))[1];
  const ports = lines.map((l) => /^  (input|output) {1,2}logic (\w+),?$/.exec(l)).filter(Boolean).map((x) => [x[1], x[2]]);
  if (ports.length < 2 || ports[0][1] !== "clk") fail("no clock port");
  const rst = ports[1][1], inputs = ports.slice(2).filter(([d]) => d === "input").map(([, n]) => n), outputs = ports.filter(([d]) => d === "output").map(([, n]) => n);
  const codes = {}, order = [];
  let i = lines.findIndex((l) => /typedef enum/.test(l));
  if (i < 0) fail("no state enum");
  for (i++; i < lines.length && !/^  } state_t;/.test(lines[i]); i++) { const e = /^    (\w+) = \d+'b([01]+),?$/.exec(lines[i]); if (!e) fail("a state line"); codes[e[1]] = e[2]; order.push(e[1]); }
  const ff = lines.map((l) => /^  always_ff @\((negedge|posedge) clk( or (negedge|posedge) \w+)?\) begin$/.exec(l)).find(Boolean) ?? fail("no register");
  const options = { ...defaultOptions(), clockEdge: ff[1] === "negedge" ? "falling" : "rising", resetStyle: ff[2] ? "async" : "sync", resetLevel: rst.endsWith("_n") || lines.some((l) => l.includes(`if (!${rst})`)) ? "low" : "high" };
  const reset = lines.map((l) => /^    if \(.*\) state <= (\w+);$/.exec(l)).find(Boolean)?.[1] ?? fail("no reset state");
  const k = inputs.length, rows = [], moore = { };
  let kind = "moore", block = "", cur = "";
  const states = {};
  for (const l of lines) {
    if (/^  \/\/ next state$/.test(l)) { block = "next"; continue; }
    if (/^  \/\/ outputs$/.test(l)) { block = "out"; continue; }
    const st = /^      (\w+): begin$/.exec(l);
    if (st) { cur = st[1]; continue; }
    if (block === "next" && cur) {
      const r = k ? /^          \d+'b([01]+): next_state = (\w+|'x);$/.exec(l) : /^        next_state = (\w+|'x);$/.exec(l);
      if (r) rows.push(k ? { state: cur, inputs: r[1], next: r[2] === "'x" ? "-" : r[2], status: r[2] === "'x" ? "dontcare" : "ok" } : { state: cur, inputs: "", next: r[1] === "'x" ? "-" : r[1] });
    } else if (block === "out" && cur) {
      const mealy = /^          \d+'b([01]+): begin (.*) end$/.exec(l);
      const flat = /^        (\w+) = 1'b([01x]);$/.exec(l);
      if (mealy) { kind = "mealy"; const row = rows.find((x) => x.state === cur && x.inputs === mealy[1]) ?? (() => { const n = { state: cur, inputs: mealy[1], outputsOnly: true }; return n; })(); row.outputs = Object.fromEntries([...mealy[2].matchAll(/(\w+) = 1'b([01x]);/g)].map((x) => [x[1], x[2] === "x" ? "-" : x[2]])); if (row.outputsOnly) rows.push(row); }
      else if (flat) (states[cur] ??= {})[flat[1]] = flat[2] === "x" ? "-" : flat[2];
    }
  }
  if (!order.includes(reset)) fail("the reset state is not a state");
  if (k === 0 && kind === "moore" && !outputs.length) kind = "moore";
  // zero inputs and outputs in a single row per state (Moore) are read from the flat lines; a Mealy machine with no inputs reads as Moore
  const fsm = { schema: "fsm/0.1", id: mod, kind, inputs, outputs, reset, ...(["rst", "rst_n"].includes(rst) ? {} : { reset_input: rst }), states: order.map((id) => ({ id, ...(kind === "moore" ? { outputs: Object.fromEntries(outputs.map((n) => [n, states[id]?.[n] ?? "0"])) } : {}) })), transitions: [], encoding: { type: "user", codes } };
  let doc = fromFsm(fsm);
  doc = { ...doc, machine: { ...doc.machine, options } };
  const nextRows = rows.filter((r) => !r.outputsOnly).map((r) => ({ ...r, outputs: r.outputs ?? {} }));
  doc = tableToDoc(doc, nextRows);
  return { doc: setSource(doc, "table", true), options };
}
