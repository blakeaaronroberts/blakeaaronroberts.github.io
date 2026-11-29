// F22.3: SystemVerilog export, and the round trip through the editor: import a .sv file, open it as the editor does, edit
// it, export it with circuit-model's exporter (pinned copy), import the exported text again, and get the same truth
// table (combinational) or the same port levels at every step of a scenario (storage). The testbench goes round too:
// the exported testbench, imported, gives the trace our simulator gives. First, the Steward's ruling (2026-11-28):
// saving an imported file keeps its SystemVerilog net names (sum0 stays sum0, not n1).
//
// Examples are our own, course style, written here; demo.sv is circuit-model's own example at the pinned tag. Modules
// with storage come back through Yosys, so the vendored engine is loaded as in svengine.test.js (slow, about 3 s).

import { importSystemVerilog, importTestbench } from "../../shared/src/sv/import/sv/index.mjs";
import { createBrowserEngines } from "../../shared/src/sv/import/sv/engines-browser.mjs";
import { simulate } from "../../shared/src/sv/sim/simulate.mjs";
import { flatten } from "../../shared/src/sv/sim/flatten.mjs";
import { installYowaspFetch } from "../../shared/src/yowasp-fetch.js";
import { checkCircuit } from "../../shared/test/model/formats.mjs";
import * as D from "../src/doc.js";
import { closeModule, openModule } from "../src/hierarchy.js";
import { exportCircuitOf, moduleFile, testbenchFile, testbenchScenario } from "../src/svexport.js";
import { assert, assertEquals, pack } from "./helpers.js";

const here = new URL("../../shared/", import.meta.url);
const read = (p) => Deno.readTextFile(new URL(p, here));
const schema = JSON.parse(await read("test/model/circuit.schema.json"));
const demoSv = await read("test/model/demo.sv");
const demoScenario = JSON.parse(await read("test/model/sv_demo.scenario.json"));
const manifest = JSON.parse(await read("src/sv/third_party/yowasp/MANIFEST.json"));

// bundle.js takes the Node branch of its own fetch when it sees `process` (Deno has one); the Worker has none.
const savedProcess = Object.getOwnPropertyDescriptor(globalThis, "process");
delete globalThis.process;
installYowaspFetch({ sizes: Object.fromEntries(manifest.files.map((f) => [f.name, f.bytes])) });
const engines = createBrowserEngines({
  slangModule: new URL("src/sv/third_party/slang/slang.mjs", here).href,
  slangWasm: new URL("src/sv/third_party/slang/slang.wasm.gz", here).href,
  yosysModule: new URL("src/sv/third_party/yowasp/bundle.js", here).href,
});

// ---- our own examples ------------------------------------------------------------------------------------------------

const SUM3 = `module sum3(input logic a, b, c, output logic y);
  logic sum0;
  xor g1(sum0, a, b);
  xor g2(y, sum0, c);
endmodule
`;
const FULL = `module half_adder(input logic a, b, output logic s, c);
  xor g1(s, a, b);
  and g2(c, a, b);
endmodule

module full_adder_h(input logic a, b, cin, output logic s, cout);
  logic s0, c0, c1;
  half_adder ha0(.a(a), .b(b), .s(s0), .c(c0));
  half_adder ha1(.a(s0), .b(cin), .s(s), .c(c1));
  or g3(cout, c0, c1);
endmodule
`;
const ADD2 = `${FULL}
module add2(input logic [1:0] a, b, input logic cin, output logic [1:0] sum, output logic cout);
  logic carry1;
  full_adder_h fa0(.a(a[0]), .b(b[0]), .cin(cin), .s(sum[0]), .cout(carry1));
  full_adder_h fa1(.a(a[1]), .b(b[1]), .cin(carry1), .s(sum[1]), .cout(cout));
endmodule
`;
const MUX = `module pick(input logic s, d0, d1, output logic y);
  assign y = s ? d1 : d0;
endmodule
`;
const ENREG = `module enreg(input logic clk, en, d, output logic q);
  always_ff @(posedge clk)
    if (en) q <= d;
endmodule
`;

// ---- helpers -----------------------------------------------------------------------------------------------------------

async function imported(text, top) {
  const r = await importSystemVerilog({ [`${top}.sv`]: text }, { top, engines });
  assert(r.circuit, `${top}: ${JSON.stringify(r.problems)}`);
  return r.circuit;
}
/** The file as the editor opens it (Open, or the Import panel: both go through parse). */
const opened = (circuit) => D.parse(JSON.stringify(circuit)).doc;
/** The file Save writes, read back. */
const saved = (doc) => JSON.parse(D.serialize(doc, pack));
const inputsOf = (c) => c.ports.filter((p) => p.dir === "in").map((p) => p.id);
const rows = (c) => {
  const inputs = inputsOf(c);
  return { schema: "scenario/0.1", id: "rows", circuit: "x.json", inputs,
    steps: [...Array(1 << inputs.length)].map((_, r) => ({ duration: 1, values: Object.fromEntries(inputs.map((id, k) => [id, String((r >> (inputs.length - 1 - k)) & 1)])) })) };
};
/** { port id: its level at every time unit } (as circuit-model's own tests compare). */
function portWaves(circuit, trace) {
  const nets = flatten(circuit).nets;
  const netOf = (id) => Object.keys(nets).find((n) => nets[n].includes(id));
  return Object.fromEntries(circuit.ports.map((p) => p.id).sort().map((id) => [id, trace.steps.map((s) => (s.values[netOf(id)] ?? "Z").repeat(s.end - s.start)).join("")]));
}
const waves = (circuit, scenario) => portWaves(circuit, simulate(circuit, scenario));
/** Export the editor document, import the text again, and check the two behave alike under `scenario`. */
async function roundTrip(doc, scenario) {
  const out = moduleFile(doc, pack);
  assert(out.text, JSON.stringify(out.problems));
  const back = await imported(out.text, doc.id);
  const before = exportCircuitOf(doc, pack);
  assertEquals(back.ports.map((p) => `${p.dir} ${p.id}`).sort(), before.ports.map((p) => `${p.dir} ${p.id}`).sort(), "ports");
  const r = checkCircuit(schema, back);
  assertEquals(Array.isArray(r) ? r : r?.errors ?? [], [], "the re-imported file is a valid circuit");
  assertEquals(waves(back, scenario), waves(before, scenario), out.text);
  return { text: out.text, back, before };
}

// ---- the Steward's ruling: net names survive a save -------------------------------------------------------------------

Deno.test("saving an imported file keeps its SystemVerilog net names: sum0 stays sum0", async () => {
  const c = await imported(SUM3, "sum3");
  assert("sum0" in c.nets, `the importer names the net: ${Object.keys(c.nets)}`);
  const doc = opened(c);
  assertEquals(Object.keys(saved(doc).nets).sort(), Object.keys(c.nets).sort());
  assertEquals(saved(doc).nets.sum0.slice().sort(), c.nets.sum0.slice().sort());
  // after an edit (an element moved) and a second open, the name is still there
  const moved = D.clone(doc);
  moved.elements[0].at = [moved.elements[0].at[0] + 4, moved.elements[0].at[1]];
  const again = opened(saved(moved));
  assert("sum0" in saved(again).nets, Object.keys(saved(again).nets).join(","));
  assert(!Object.keys(saved(again).nets).some((n) => /^n\d+$/.test(n)), "no net renamed to n1, n2 ...");
});

Deno.test("a net drawn in the editor still gets n1, and a split net keeps its name on one part only", () => {
  const doc = D.parse(JSON.stringify({ schema: "circuit/0.3", id: "t", grid_cm: 0.25,
    elements: [{ id: "g1", type: "and_gate", at: [0, 0] }, { id: "g2", type: "not_gate", at: [10, 0] }], ports: [], wires: [{ id: "w1", from: "g1.Y", to: "g2.A" }], nets: {} })).doc;
  assertEquals(doc.netNames, undefined);
  const drawn = doc;
  assertEquals(Object.keys(saved(drawn).nets), ["n1"]);
  // keepNetNames: a name goes to one net only, even if two nets now hold members of it
  assertEquals(D.keepNetNames({ n1: ["g1.Y"], n2: ["g2.A"] }, { sum0: ["g1.Y", "g2.A"] }), { sum0: ["g1.Y"], n2: ["g2.A"] });
});

Deno.test("inside a module, and back at the top, the top level's names are kept as well", async () => {
  const c = await imported(ADD2, "add2");
  assert("carry1" in c.nets, Object.keys(c.nets).join(","));
  const top = opened(c);
  const inside = openModule(top, "full_adder_h");
  const back = closeModule(top, inside, "full_adder_h", pack).doc;
  assert("carry1" in saved(back).nets, Object.keys(saved(back).nets).join(","));
  for (const n of ["s0", "c0", "c1"]) assert(n in saved(back).modules.full_adder_h.nets, `${n} in ${Object.keys(saved(back).modules.full_adder_h.nets)}`);
});

// ---- round trips -----------------------------------------------------------------------------------------------------

Deno.test("round trip, combinational: sum3, the hierarchical full adder, the 2-bit adder with vectors, a mux", async () => {
  for (const [text, top] of [[SUM3, "sum3"], [FULL, "full_adder_h"], [ADD2, "add2"], [MUX, "pick"]]) {
    const doc = opened(await imported(text, top));
    const { text: sv, back } = await roundTrip(doc, rows(exportCircuitOf(doc, pack)));
    if (top === "sum3") assert(/\bsum0\b/.test(sv), `the exported module keeps sum0:\n${sv}`);
    if (top === "add2") {
      assert(/input\s+logic \[1:0\] a\b/.test(sv) && /output wire\s+\[1:0\] sum\b/.test(sv), `vectors stay vectors:\n${sv}`);
      assertEquals(Object.keys(back.modules ?? {}).sort(), ["full_adder_h", "half_adder"]);
    }
  }
});

Deno.test("the seven-segment decoder with its default inside the case opens in the editor and goes round (C19, model-v0.15.2)", async () => {
  const before = await read("test/sv/bcd_to_7seg.sv");
  const text = before.replace(/^[ \t]*seg = 7'b0000000;[^\n]*\n/m, "").replace("default: ;", "default: seg = 7'b0000000;");
  assert(text !== before && /default: seg = 7'b0000000;/.test(text), "the default is moved inside the case");
  const doc = opened(await imported(text, "bcd_to_7seg"));
  const r = checkCircuit(schema, saved(doc));
  assertEquals(Array.isArray(r) ? r : r?.errors ?? [], [], "the saved file is a valid circuit");
  const s = rows(exportCircuitOf(doc, pack));
  const { back } = await roundTrip(doc, s);
  // each row lasts one time unit: codes 0 to 9 as the source's own table (seg[6] is a ... seg[0] is g), 10 to 15 blank
  const table = [...text.matchAll(/4'd(\d+): seg = 7'b([01]{7});/g)].map((m) => m[2]);
  assertEquals(table.length, 10);
  const w = waves(back, s);
  [..."abcdefg"].forEach((p, k) => assertEquals(w[p], table.map((bits) => bits[k]).join("") + "000000", p));
});

Deno.test("round trip after an edit: the exported module is the edited circuit, not the imported one", async () => {
  const doc = opened(await imported(FULL, "full_adder_h"));
  const g3 = doc.elements.find((e) => e.id === "g3");
  assertEquals(g3.type, "or_gate");
  g3.type = "and_gate";   // cout = c0 & c1: the edit changes the logic, and the pins keep their names
  const { back, before } = await roundTrip(doc, rows(exportCircuitOf(doc, pack)));
  const s = rows(before);
  const original = opened(await imported(FULL, "full_adder_h"));
  assert(JSON.stringify(waves(back, s)) !== JSON.stringify(waves(exportCircuitOf(original, pack), s)), "the edit reaches the export");
});

Deno.test("round trip, edited inside a module block: the change is in the exported module", async () => {
  const top = opened(await imported(FULL, "full_adder_h"));
  const inside = openModule(top, "half_adder");
  inside.elements.find((e) => e.id === "g2").type = "or_gate";   // the half adder's carry becomes a | b
  const doc = closeModule(top, inside, "half_adder", pack).doc;
  const { text } = await roundTrip(doc, rows(exportCircuitOf(doc, pack)));
  assert(/module half_adder[\s\S]*\bor g2\(/.test(text), text);
});

Deno.test("round trip with storage, hierarchical: demo.sv (adder and load_register, always_ff) under its own scenario", async () => {
  const doc = opened(await imported(demoSv, "demo"));
  const { text } = await roundTrip(doc, demoScenario);
  assert(/always_ff @\(posedge/.test(text), text);
});

Deno.test("round trip with storage: an enable register, clocked", async () => {
  const doc = opened(await imported(ENREG, "enreg"));
  const steps = [];
  for (const [en, d] of [["1", "1"], ["0", "0"], ["1", "0"], ["1", "1"], ["0", "0"]]) steps.push({ duration: 2, values: { clk: "0", en, d } }, { duration: 2, values: { clk: "1" } });
  await roundTrip(doc, { schema: "scenario/0.1", id: "clocked", circuit: "x.json", inputs: ["clk", "en", "d"], steps });
});

// ---- testbenches -------------------------------------------------------------------------------------------------------

Deno.test("testbench, no frames: a combinational circuit gets every input row, and imports back to the same trace", async () => {
  const doc = opened(await imported(ADD2, "add2"));
  const tb = testbenchFile(doc, pack), dut = moduleFile(doc, pack);
  assert(tb.text, JSON.stringify(tb.problems));
  assertEquals([tb.name, tb.steps], ["add2_tb.sv", 32]);
  const back = await importTestbench({ "add2.sv": dut.text, "add2_tb.sv": tb.text }, { top: "add2_tb", circuitPath: "add2.json", engines });
  assertEquals(back.problems, []);
  const { scenario } = testbenchScenario(doc, pack);
  assertEquals(portWaves(back.circuit, back.trace), waves(exportCircuitOf(doc, pack), scenario));
});

Deno.test("testbench from frames: one step per frame, the frames' input levels, imports back to the same trace", async () => {
  const doc = opened(await imported(ENREG, "enreg"));
  const f = (name, clk, en, d) => ({ name, levels: { clk, en, d } });
  doc.groups = { ...(doc.groups ?? {}), frames: [f("Frame 0", "0", "1", "1"), f("load", "1", "1", "1"), f("Frame 2", "0", "0", "0"), f("hold", "1", "0", "0"), f("Frame 4", "0", "1", "0"), f("Frame 5", "1", "1", "0")] };
  const tb = testbenchFile(doc, pack);
  assert(tb.text, JSON.stringify(tb.problems));
  assertEquals(tb.steps, 6);
  assert(/\/\/ load\n/.test(tb.text) && /#10;/.test(tb.text), tb.text);
  const back = await importTestbench({ "enreg.sv": moduleFile(doc, pack).text, "enreg_tb.sv": tb.text }, { top: "enreg_tb", circuitPath: "enreg.json", engines });
  assertEquals(back.problems, []);
  assertEquals(portWaves(back.circuit, back.trace), waves(exportCircuitOf(doc, pack), testbenchScenario(doc, pack).scenario));
  assertEquals(portWaves(back.circuit, back.trace).q.slice(10, 20), "1".repeat(10));   // loaded at the first edge
});

Deno.test("refusals come back as problems with a reason, and nothing is downloaded", async () => {
  const doc = opened(await imported(ENREG, "enreg"));
  const tb = testbenchFile(doc, pack);   // storage and no frames
  assertEquals(tb.text, undefined);
  assert(/capture frames first/.test(tb.problems[0].message), tb.problems[0].message);
  const loose = D.parse(JSON.stringify({ schema: "circuit/0.3", id: "loose", grid_cm: 0.25,
    elements: [{ id: "g1", type: "and_gate", at: [0, 0] }], ports: [{ id: "y", dir: "out", at: [8, 0] }], wires: [{ id: "w1", from: "g1.Y", to: "y" }], nets: {} })).doc;
  const m = moduleFile(loose, pack);
  assertEquals(m.text, undefined);
  assert(m.problems.some((p) => p.construct === "floating input" && p.where === "g1.A"), JSON.stringify(m.problems));
});

Deno.test("(cleanup) put process back", () => {
  if (savedProcess) Object.defineProperty(globalThis, "process", savedProcess);
});
