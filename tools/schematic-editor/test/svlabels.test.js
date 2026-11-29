// Port labels for imported SystemVerilog (tools/shared/src/svlabels.js): the label made from a name, and proof that
// names are not touched. The circuit goes through runImport, as the editor panel and the analyser get it.

import { loadCombinational } from "../../shared/src/svinput.js";
import { labelSvPorts, namingLabel, svPortLabel } from "../../shared/src/svlabels.js";
import { nodesOf } from "../../timing/src/nodes.js";
import * as D from "../src/doc.js";
import { closeModule, openModule } from "../src/hierarchy.js";
import { labelItems, texOf } from "../src/labels.js";
import { framesFromSignals, targetsOf } from "../src/levelframes.js";
import { moduleFile, testbenchFile } from "../src/svexport.js";
import { assert, assertEquals, pack } from "./helpers.js";
import { imported } from "./svimported.js";

Deno.test("a name becomes TeX: upper case before the first underscore, a lower-case subscript after it", () => {
  for (const [name, label] of [
    ["c_out", "$C_{out}$"], ["c_in", "$C_{in}$"], ["a", "$A$"], ["sum", "$SUM$"], ["C_OUT", "$C_{out}$"],
    ["data_in", "$DATA_{in}$"], ["a_b_c", "$A_{b,c}$"],
    ["a0", "$A0$"], ["c_in2", "$C_{in2}$"], ["x_0", "$X_{0}$"],
    ["_rst", "$RST$"], ["q_", "$Q$"], ["__q__n__", "$Q_{n}$"],
    ["\\sum ", "$SUM$"],
  ]) {
    assertEquals(svPortLabel(name), label, name);
    assert(!/_\{[^}]*_/.test(label), `${name}: no subscript inside the subscript`);
    assertEquals(`$${texOf(label)}$`, label, `${name}: the editor reads it as one piece of maths`);
  }
  for (const name of ["", "_", "___", "\\a+b ", "a$b", "x{y}", "a b", null, undefined]) assertEquals(svPortLabel(name), null, String(name));
});

/** A circuit with every port label taken out, top level and modules. */
function unlabelled(circuit) {
  const body = (b) => ({ ...b, ...(b.ports ? { ports: b.ports.map(({ label: _, ...p }) => p) } : {}) });
  return { ...body(circuit), ...(circuit.modules ? { modules: Object.fromEntries(Object.entries(circuit.modules).map(([k, m]) => [k, body(m)])) } : {}) };
}

Deno.test("labelSvPorts fills ports in the top level and in modules, keeps a label a port has, and changes nothing else", () => {
  const circuit = { id: "t", ports: [{ id: "c_in", dir: "in" }, { id: "b", dir: "in", label: "$X$" }], nets: { c_in: ["c_in"] },
    modules: { m: { ports: [{ id: "c_out", dir: "out" }] } } };
  const before = JSON.stringify(circuit), out = labelSvPorts(circuit);
  assertEquals(JSON.stringify(circuit), before, "not mutated");
  assertEquals(out.ports.map((p) => p.label), ["$C_{in}$", "$X$"]);
  assertEquals(out.modules.m.ports[0].label, "$C_{out}$");
  assertEquals(unlabelled(out).modules, unlabelled(circuit).modules);
  assertEquals(out.nets, circuit.nets);
  assertEquals(labelSvPorts(null), null);
  assertEquals(labelSvPorts({ x: 1 }), { x: 1 });
});

const HIER = `module half_adder(input logic a, b, output logic s_out, c_out);
  xor g1(s_out, a, b);
  and g2(c_out, a, b);
endmodule

module full_adder(input logic a, b, c_in, output logic sum, c_out);
  logic s0, c0, c1;
  half_adder ha0(.a(a), .b(b), .s_out(s0), .c_out(c0));
  half_adder ha1(.a(s0), .b(c_in), .s_out(sum), .c_out(c1));
  or g3(c_out, c0, c1);
endmodule
`;
const REG = `module en_reg(input logic clk, en, d_in, output logic q_out);
  always_ff @(posedge clk)
    if (en) q_out <= d_in;
endmodule
`;
const VEC = `module vec(input logic [1:0] a_in, b_in, output logic [1:0] y_out);
  assign y_out = a_in & b_in;
endmodule
`;
const COMB = `module carry(input logic a, b, c_in, output logic c_out);
  always_comb c_out = (a & b) | (c_in & (a ^ b));
endmodule
`;

const saved = (doc) => JSON.parse(D.serialize(doc, pack));
const opened = (circuit) => D.parse(JSON.stringify(circuit)).doc;
/** What a file says besides where things are drawn: ports (without labels), parts and nets. */
const netlist = (c) => ({
  ports: c.ports.map((p) => `${p.dir} ${p.id}`),
  elements: c.elements.map((e) => `${e.id} ${e.type}`),
  nets: Object.entries(c.nets).map(([k, refs]) => `${k}: ${[...refs].sort()}`).sort(),
  modules: Object.fromEntries(Object.entries(c.modules ?? {}).map(([k, m]) => [k, netlist(m)])),
});

for (const [kind, text, top, labels] of [
  ["netlist with modules", HIER, "full_adder", ["$A$", "$B$", "$C_{in}$", "$SUM$", "$C_{out}$"]],
  ["behavioural storage", REG, "en_reg", ["$CLK$", "$EN$", "$D_{in}$", "$Q_{out}$"]],
  ["behavioural combinational", COMB, "carry", ["$A$", "$B$", "$C_{in}$", "$C_{out}$"]],
  ["vector bits", VEC, "vec", ["$A_{in1}$", "$A_{in0}$", "$B_{in1}$", "$B_{in0}$", "$Y_{out1}$", "$Y_{out0}$"]],
]) {
  Deno.test(`import, ${kind}: every port is labelled; names, connections and the SystemVerilog export do not change`, async () => {
    const { circuit, raw } = await imported(text, top);
    assert(raw.ports.every((p) => !p.label), "the importer itself gives no label");
    assertEquals(circuit.ports.map((p) => p.label), labels);
    assertEquals(netlist(circuit), netlist(raw), "ids, nets and elements are the importer's");
    assertEquals(circuit.groups, raw.groups);
    const doc = opened(circuit), plain = opened(raw);
    assertEquals(labelItems(doc, pack).filter((i) => i.kind === "port").map((i) => i.error), labels.map(() => null), "every label can be drawn");
    assertEquals(saved(doc).ports.map((p) => p.label), labels, "Save keeps the labels");
    assertEquals(netlist(saved(doc)), netlist(saved(plain)), "Save keeps the SystemVerilog names");
    assertEquals(saved(opened(saved(doc))), saved(doc), "reopening gives the same file");
    const out = moduleFile(doc, pack);
    assert(out.text, JSON.stringify(out.problems));
    assertEquals(out.text, moduleFile(plain, pack).text, "the same .sv");
    assertEquals(testbenchFile(doc, pack), testbenchFile(plain, pack), "the same testbench or refusal");
    assert(!out.text.includes("_{"), "no TeX in the SystemVerilog");
    const back = (await imported(out.text, doc.id)).circuit;
    const names = (c) => c.ports.map((p) => `${p.dir} ${p.id} ${p.label}`).sort();
    assertEquals(names(back), names(circuit), "round trip: the same ports and labels");
  });
}

Deno.test("module ports are labelled, and stay so after the module is opened and closed", async () => {
  const { circuit } = await imported(HIER, "full_adder");
  const wanted = circuit.modules.half_adder.ports.map((p) => `${p.id} ${p.label}`);
  assertEquals(wanted, ["a $A$", "b $B$", "s_out $S_{out}$", "c_out $C_{out}$"]);
  const top = opened(circuit), inside = openModule(top, "half_adder");
  assertEquals(inside.ports.map((p) => `${p.id} ${p.label}`), wanted);
  const moved = D.clone(inside);
  moved.elements[0].at = [moved.elements[0].at[0] + 4, moved.elements[0].at[1]];
  const folded = saved(closeModule(top, moved, "half_adder", pack).doc);
  assertEquals(folded.modules.half_adder.ports.map((p) => `${p.id} ${p.label}`), wanted);
});

Deno.test("signals keep the SystemVerilog names: timing nodes, signal matching and frames", async () => {
  const { circuit, raw } = await imported(HIER, "full_adder");
  const doc = opened(circuit), plain = opened(raw), nets = D.deriveNets(doc, pack);
  for (const options of [{}, { mergeConnected: true }, { mergeConnected: true, allowTexNames: true }]) {
    assertEquals(nodesOf(D.serialize(doc, pack), options), nodesOf(D.serialize(plain, pack), options), JSON.stringify(options));
  }
  assert(nodesOf(D.serialize(doc, pack), { allowTexNames: true }).nodes.some((n) => n.name === "c_in"));
  assertEquals(targetsOf(doc, nets, "c_in", pack), targetsOf(plain, D.deriveNets(plain, pack), "c_in", pack));
  assertEquals(framesFromSignals(doc, nets, [{ name: "c_in", levels: ["1"] }], pack).matched, ["c_in"]);
});

Deno.test("a label typed by hand still names its signal; a made one does not", () => {
  assertEquals(namingLabel({ id: "c_in", label: "$C_{in}$" }), undefined);
  assertEquals(namingLabel({ id: "in1", label: "$A_3$" }), "$A_3$");
  assertEquals(namingLabel({ id: "A", label: "$A$" }), "$A$", "as in the example figures");
  assertEquals(namingLabel({ id: "in1" }), undefined);
});

Deno.test("the analyser's variables are the SystemVerilog names", async () => {
  const { circuit, raw } = await imported(COMB, "carry");
  const load = (c) => loadCombinational([{ name: "carry.sv", text: COMB }], { top: "carry" }, { run: () => ({ circuit: structuredClone(c), problems: [] }) });
  const labelled = await load(circuit), plain = await load(raw);
  assert(labelled.ok, JSON.stringify(labelled.problems));
  assertEquals([labelled.functions, labelled.names], [plain.functions, plain.names]);
  assert(JSON.stringify([labelled.functions, labelled.names]).includes("c_in"));
});

Deno.test("a saved file with no port labels is opened and saved without any", async () => {
  const { raw } = await imported(COMB, "carry");
  assert(saved(opened(raw)).ports.every((p) => !p.label));
});
