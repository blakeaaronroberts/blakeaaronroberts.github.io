// HF5.2: SystemVerilog input (tools/shared/src/svinput.js) with the real engines (slang, and Yosys for always blocks),
// loaded as the import Worker loads them. SystemVerilog versions of the analyser's hand-drawn sample circuits give the same
// truth tables; sequential, looping and broken modules are refused with a file and line.

import { importSystemVerilog } from "../src/sv/import/sv/index.mjs";
import { createBrowserEngines } from "../src/sv/import/sv/engines-browser.mjs";
import { installYowaspFetch } from "../src/yowasp-fetch.js";
import { lineRange, loadCombinational, scanModules } from "../src/svinput.js";
import { analyseText } from "../../logic/analyze/src/analyze.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const equal = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m ?? "not equal"}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);

const here = new URL(".", import.meta.url);
const source = async (name) => ({ name, text: await Deno.readTextFile(new URL(`sv/${name}`, here)) });
const drawn = async (name) => analyseText(await Deno.readTextFile(new URL(`../../logic/analyze/model/examples/${name}.json`, here)));

// bundle.js takes the Node branch of its own fetch when it sees `process` (Deno has one); the Worker has none.
const savedProcess = Object.getOwnPropertyDescriptor(globalThis, "process");
delete globalThis.process;
installYowaspFetch({});
const engines = createBrowserEngines({
  slangModule: new URL("../src/sv/third_party/slang/slang.mjs", here).href,
  slangWasm: new URL("../src/sv/third_party/slang/slang.wasm.gz", here).href,
  yosysModule: new URL("../src/sv/third_party/yowasp/bundle.js", here).href,
});
/** What the Worker does, in this process. */
const run = (files, { top }) => importSystemVerilog(files, { top, engines });
const load = async (name, top) => loadCombinational([await source(name)], { top }, { run });

/** The output tables, in port order, of an analysed result (inputs most significant first in both). */
const tables = (r) => r.groups.flatMap((g) => g.functions.map((f) => f.table));
/** What the analyser page shows for a loaded module: it gets the flat circuit as text. */
const shown = (r) => analyseText(JSON.stringify(r.circuit));

for (const [file, circuit, rows] of [
  ["full_adder_assign.sv", "full_adder_gates", 8],
  ["full_adder_hier.sv", "full_adder_gates", 8],
  ["comparator_2bit.sv", "comparator_2bit", 16],
  ["bcd_to_7seg.sv", "bcd_to_7seg", 10],
]) {
  Deno.test(`${file} gives the truth table of the hand-drawn ${circuit}`, async () => {
    const r = await load(file);
    assert(r.ok, JSON.stringify(r.problems));
    assert(r.circuit.schema === "circuit/0.3" && !r.circuit.elements.some((e) => e.params?.module), "the circuit handed on is flat");
    const mine = shown(r), theirs = await drawn(circuit);
    assert(mine.verdict.combinational && theirs.verdict.combinational, JSON.stringify(mine.verdict));
    equal(tables(mine).map((t) => t.slice(0, rows)), tables(theirs).map((t) => t.slice(0, rows)));
    equal(r.functions.map((f) => f.table), tables(mine), "the module's own check agrees with the analyser");
  });
}

const where = (p) => [p.file, p.line, p.construct];

Deno.test("a flip-flop module is refused at its always_ff line, with the signals", async () => {
  const r = await load("counter.sv");
  assert(!r.ok && r.kind === "refused" && r.sequential, JSON.stringify(r));
  equal(r.problems.map(where), [["counter.sv", 3, "sequential"]]);
  assert(/module counter stores (q0, q1|q1, q0) /.test(r.problems[0].message), r.problems[0].message);
});

Deno.test("an always_comb that misses a path is refused as sequential at its line", async () => {
  const r = await load("latch_comb.sv");
  assert(!r.ok && r.sequential, JSON.stringify(r));
  equal(r.problems.map(where), [["latch_comb.sv", 3, "sequential"]]);
  assert(/module hold feeds q back to itself/.test(r.problems[0].message), r.problems[0].message);
});

Deno.test("an always_latch is refused as sequential at its line", async () => {
  const r = await loadCombinational([{ name: "l.sv", text: "module l(input logic en, d, output logic q);\n  always_latch\n    if (en) q <= d;\nendmodule\n" }], {}, { run });
  assert(!r.ok && r.sequential, JSON.stringify(r.problems));
  equal(r.problems.map(where), [["l.sv", 2, "sequential"]]);
});

// A constant case table with its default inside the case was synthesised as a ROM and refused until circuit-model C19
// (model-v0.15.2); it now loads as logic.
Deno.test("a constant case table with its default inside the case loads as logic, each code giving its value (C19)", async () => {
  const value = (i) => (i < 10 ? (i * 37) % 128 : 0);
  const rows = Array.from({ length: 10 }, (_, i) => `      4'd${i}: y = 7'd${value(i)};`).join("\n");
  const text = `module t(input logic [3:0] n, output logic [6:0] y);\n  always_comb\n    case (n)\n${rows}\n      default: y = 7'd0;\n    endcase\nendmodule\n`;
  const r = await loadCombinational([{ name: "t.sv", text }], {}, { run });
  assert(r.ok, JSON.stringify(r.problems));
  const t = tables(shown(r));   // y6 ... y0, rows n = 0 to 15
  equal(t.length, 7);
  for (let n = 0; n < 16; n++) equal(t.map((col) => col[n]).join(""), value(n).toString(2).padStart(7, "0"), `n = ${n}`);
});

Deno.test("the seven-segment decoder with its default inside the case gives the hand-drawn bcd_to_7seg's table (C19)", async () => {
  const before = (await source("bcd_to_7seg.sv")).text;
  const text = before.replace(/^[ \t]*seg = 7'b0000000;[^\n]*\n/m, "").replace("default: ;", "default: seg = 7'b0000000;");
  assert(text !== before && /default: seg = 7'b0000000;/.test(text) && !/^\s*seg = 7'b0000000;/m.test(text), "the default is inside the case, and nothing before it");
  const r = await loadCombinational([{ name: "seg7.sv", text }], {}, { run });
  assert(r.ok, JSON.stringify(r.problems));
  const mine = shown(r), theirs = await drawn("bcd_to_7seg");
  assert(mine.verdict.combinational, JSON.stringify(mine.verdict));
  equal(tables(mine).map((t) => t.slice(0, 10)), tables(theirs).map((t) => t.slice(0, 10)));
  for (const t of tables(mine)) equal(t.slice(10), "000000", "codes 10 to 15 are blank");
});

Deno.test("a sequential module below the top is found in its own module and file", async () => {
  const top = { name: "top.sv", text: "module top(input logic clk, d, output logic y);\n  logic q;\n  store s(.clk(clk), .d(d), .q(q));\n  assign y = ~q;\nendmodule\n" };
  const sub = { name: "store.sv", text: "// a flip-flop\nmodule store(input logic clk, d, output logic q);\n\n  always_ff @(posedge clk) q <= d;\nendmodule\n" };
  const r = await loadCombinational([top, sub], {}, { run });
  assert(!r.ok && r.sequential, JSON.stringify(r.problems));
  equal(r.problems.map(where), [["store.sv", 4, "sequential"]]);
});

Deno.test("an asynchronous reset is refused by the importer with its line", async () => {
  const text = "module r(input logic clk, rst, d, output logic q);\n  always_ff @(posedge clk or posedge rst) if (rst) q <= 1'b0; else q <= d;\nendmodule\n";
  const r = await loadCombinational([{ name: "r.sv", text }], {}, { run });
  assert(!r.ok, "refused");
  equal([r.problems[0].file, r.problems[0].line], ["r.sv", 2]);
});

Deno.test("cross-coupled gates are refused as a loop with a line", async () => {
  const r = await load("loop.sv");
  assert(!r.ok && r.kind === "refused" && !r.sequential, JSON.stringify(r));
  assert(r.problems.some((p) => p.construct === "loop" && p.file === "loop.sv" && p.line === 3), JSON.stringify(r.problems));
});

Deno.test("a broken module names its file and line", async () => {
  const r = await load("broken.sv");
  assert(!r.ok && r.kind === "import", JSON.stringify(r));
  equal([r.problems[0].file, r.problems[0].line], ["broken.sv", 3]);
});

Deno.test("several possible tops are listed, and choosing one loads it", async () => {
  const text = "module one(input logic a, output logic y);\n  assign y = ~a;\nendmodule\nmodule two(input logic a, b, output logic y);\n  assign y = a & b;\nendmodule\n";
  const first = await loadCombinational([{ name: "two.sv", text }], {}, { run });
  assert(!first.ok && first.kind === "top", JSON.stringify(first));
  equal(first.tops, ["one", "two"]);
  const second = await loadCombinational([{ name: "two.sv", text }], { top: "two" }, { run });
  assert(second.ok, JSON.stringify(second.problems));
  equal(second.functions.map((f) => f.table), ["0001"]);
});

Deno.test("nothing to import, a cancel and an engine failure keep their kind", async () => {
  equal((await loadCombinational([{ name: "a.sv", text: "  " }], {}, { run })).kind, "input");
  for (const [construct, kind] of [["cancel", "cancel"], ["engine", "engine"], ["time", "import"]]) {
    const r = await loadCombinational([{ name: "a.sv", text: "module a; endmodule" }], {}, { run: () => ({ circuit: null, problems: [{ file: null, line: null, column: null, construct, message: "m" }] }) });
    equal(r.kind, kind);
  }
});

Deno.test("the behavioural run asks for the synthesis engine", async () => {
  let options;
  await loadCombinational([{ name: "a.sv", text: "module a; endmodule" }], {}, { run: (_f, _t, o) => { options = o; return { circuit: null, problems: [] }; } });
  equal(options.synthesis, true);
});

Deno.test("modules are found past comments and strings, and line ranges select a line", () => {
  const m = scanModules({ "a.sv": "// module no\n/* module nor */\nmodule automatic yes;\nendmodule\n" });
  equal(m.map((x) => x.name), ["yes"]);
  equal(lineRange("ab\ncd\n", 2), [3, 5]);
});

Deno.test("(cleanup) put process back", () => {
  if (savedProcess) Object.defineProperty(globalThis, "process", savedProcess);
});
