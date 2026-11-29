// The default spacing of an imported SystemVerilog drawing (tools/shared/src/svlayout.js): the half adder as Blake drew
// it (2026-11-29), and on larger circuits the same netlist as the importer's, realised by the wires, with no two nets
// touching along a wire and no wire through a part.

import { layoutSvCircuit } from "../../shared/src/svlayout.js";
import * as D from "../src/doc.js";
import { openModule } from "../src/hierarchy.js";
import { place } from "../src/geometry.js";
import { assert, assertEquals, pack } from "./helpers.js";
import { imported } from "./svimported.js";

const HALF = `module half_adder(input logic a, b, output logic s, c_out);
  xor g1(s, a, b);
  and g2(c_out, a, b);
endmodule
`;

/** Every wire of a document as drawn: [{net, id, points}], `net` being an index in the derived nets. */
function drawnWires(doc) {
  const nets = Object.values(D.deriveNets(doc, pack)).map((refs) => D.wiresForRefs(doc, pack, refs));
  return doc.wires.map((w) => {
    const net = nets.findIndex((ids) => ids.includes(w.id));
    assert(net >= 0, `wire ${w.id} is on no net`);
    return { net, id: w.id, to: w.to, points: D.wireCorners(doc, pack, w) };
  });
}

/** A netlist as a comparable list: each net's refs, nets of one member left out. */
const partition = (nets) => Object.values(nets).filter((r) => r.length > 1).map((r) => [...r].sort().join(" ")).sort();

const between = (v, a, b) => v >= Math.min(a, b) && v <= Math.max(a, b);
const onSegment = (p, [a, b]) => (a[0] === b[0] ? p[0] === a[0] && between(p[1], a[1], b[1]) : p[1] === a[1] && between(p[0], a[0], b[0]));
const range = (a, b) => [Math.min(a, b), Math.max(a, b)];
const overlap = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0;

function check(doc, wanted, name) {
  assertEquals(partition(D.deriveNets(doc, pack)), partition(wanted), `${name}: the wires realise the importer's nets`);
  const segments = drawnWires(doc).flatMap((w) => w.points.slice(1).map((b, i) => ({ ...w, seg: [w.points[i], b] })));
  for (const s of segments) assert(s.seg[0][0] === s.seg[1][0] || s.seg[0][1] === s.seg[1][1], `${name}: ${s.id} has a slanted leg ${JSON.stringify(s.seg)}`);
  // Different nets may cross, but no end or corner of one lies on the other (which also rules out running along it).
  for (const s of segments) for (const t of segments) {
    if (s.net === t.net) continue;
    for (const p of s.seg) assert(!onSegment(p, t.seg), `${name}: ${s.id} touches ${t.id} at ${p}`);
  }
  const boxes = doc.elements.map((e) => {
    const { min, max } = pack.defFor(e).bbox;
    const [a, b] = [min, max].map((q) => place(e, q));
    return { id: e.id, x: range(a[0], b[0]), y: range(a[1], b[1]) };
  });
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => assert(!(overlap(a.x, b.x) && overlap(a.y, b.y)), `${name}: ${a.id} overlaps ${b.id}`)));
  for (const s of segments) for (const box of boxes) {
    const [p, q] = s.seg, x = range(p[0], q[0]), y = range(p[1], q[1]);
    const through = x[0] === x[1] ? x[0] > box.x[0] && x[0] < box.x[1] && overlap(y, box.y) : y[0] > box.y[0] && y[0] < box.y[1] && overlap(x, box.x);
    // a mux's select pin is under its body, inside the box its symbol states
    assert(!through || s.to === `${box.id}.S`, `${name}: ${s.id} runs through ${box.id}: ${JSON.stringify(s.seg)}`);
  }
  const points = doc.ports.map((p) => String(p.at));
  assertEquals(new Set(points).size, points.length, `${name}: ports at different points`);
}

Deno.test("the half adder is laid out as Blake drew it", async () => {
  const { circuit } = await imported(HALF, "half_adder");
  const { doc } = D.parse(JSON.stringify(circuit));
  const origin = doc.ports.find((p) => p.id === "a").at;
  const rel = ([x, y]) => [x - origin[0], y - origin[1]];
  assertEquals(doc.ports.map((p) => [p.id, rel(p.at), p.side, p.label]), [
    ["a", [0, 0], "up", "$A$"], ["b", [4, 0], "up", "$B$"], ["s", [17, -4], "right", "$S$"], ["c_out", [17, -11], "right", "$C_{out}$"],
  ]);
  assertEquals(doc.elements.map((e) => [e.type, rel(e.at), e.rotation ?? 0]), [["xor_gate", [11, -4], 0], ["and_gate", [11, -11], 0]]);
  const legs = drawnWires(doc).flatMap((w) => w.points.slice(1).map((p, i) => `${rel(w.points[i])} ${rel(p)}`)).sort();
  assertEquals(legs, [
    "0,0 0,-10", "0,-3 6,-3", "0,-10 7,-10",          // A down its rail, to the XOR and the AND
    "4,0 4,-12", "4,-5 6,-5", "4,-12 7,-12",          // B, four from A
    "16,-4 17,-4", "16,-11 17,-11",                   // each gate to its output port
  ].sort());
  check(doc, circuit.nets, "half_adder");
});

const LARGER = {
  inv: `module inv(input logic a, b, c, output logic y, z);
  logic na, nb, p, q;
  not n1(na, a);
  not n2(nb, b);
  and g1(p, na, b);
  and g2(q, a, nb);
  or g3(y, p, q);
  xor g4(z, y, c);
endmodule
`,
  chains: `module chains(input logic a_in, b_in, c_in, d_in, output logic sum_out, carry_out, p_out, copy_out, thru, one, zero, again);
  logic x1, x2, a1, a2, a3, a4;
  xor g1(x1, a_in, b_in);
  xor g2(x2, c_in, d_in);
  xor g3(sum_out, x1, x2);
  and g4(a1, a_in, b_in);
  and g5(a2, c_in, d_in);
  and g6(a3, x1, x2);
  or g7(a4, a1, a2);
  or g9(carry_out, a4, a3);
  nand g8(p_out, x1, x2);
  assign copy_out = x1;
  assign thru = a_in;
  assign one = 1'b1;
  assign zero = 1'b0;
  assign again = sum_out;
endmodule
`,
  ripple4: `module ripple4(input logic [3:0] a, b, input logic cin, output logic [3:0] s, output logic cout);
  logic [4:0] c;
  always_comb begin
    c[0] = cin;
    for (int i = 0; i < 4; i++) begin
      s[i] = a[i] ^ b[i] ^ c[i];
      c[i+1] = (a[i] & b[i]) | (c[i] & (a[i] ^ b[i]));
    end
    cout = c[4];
  end
endmodule
`,
  pick: `module pick(input logic [1:0] s, input logic [3:0] d, output logic y);
  always_comb
    case (s)
      2'd0: y = d[0];
      2'd1: y = d[1];
      2'd2: y = d[2];
      default: y = d[3];
    endcase
endmodule
`,
  seg7: await Deno.readTextFile(new URL("../../shared/test/sv/bcd_to_7seg.sv", import.meta.url)),
};

for (const [name, text] of Object.entries(LARGER)) {
  Deno.test(`layout of ${name}: the same netlist, no nets touching, no wire through a part`, async () => {
    const top = /module\s+(\w+)/.exec(text)[1];
    const { circuit, raw } = await imported(text, top);
    assertEquals([circuit.nets, circuit.elements.map((e) => `${e.id} ${e.type}`)], [raw.nets, raw.elements.map((e) => `${e.id} ${e.type}`)]);
    const { doc } = D.parse(JSON.stringify(circuit));
    assert(doc.ports.filter((p) => p.dir === "in").every((p) => p.side === "up"), "a logic array");
    check(doc, raw.nets, name);
    const xs = doc.ports.filter((p) => p.dir === "in").map((p) => p.at[0]);
    assert(xs.slice(1).every((x, i) => x - xs[i] >= 4), `inputs at least 4 apart: ${xs}`);
    assertEquals(D.parse(D.serialize(doc, pack)).doc.wires, doc.wires, "saved and reopened");
  });
}

Deno.test("modules are laid out too; a body with blocks or storage is left as the importer drew it", async () => {
  const text = `${HALF}
module two(input logic a, b, c, output logic s, c0);
  logic s0, c1, c2;
  half_adder h0(.a(a), .b(b), .s(s0), .c_out(c1));
  half_adder h1(.a(s0), .b(c), .s(s), .c_out(c2));
  or g(c0, c1, c2);
endmodule
`;
  const { circuit, raw } = await imported(text, "two");
  const placed = (b) => [b.elements.map((e) => e.at), b.ports.map((p) => p.at), b.wires, b.junctions];
  assertEquals(placed(circuit), placed(raw), "the top level has blocks");
  const { doc } = D.parse(JSON.stringify(circuit));
  check(openModule(doc, "half_adder"), raw.modules.half_adder.nets, "module half_adder");
  assertEquals(circuit.modules.half_adder.elements.map((e) => e.at), [[11, 0], [11, -7]]);
  const reg = await imported("module r(input logic clk, d, output logic q);\n  always_ff @(posedge clk) q <= d;\nendmodule\n", "r");
  assertEquals(placed(reg.circuit), placed(reg.raw));
  assertEquals(layoutSvCircuit(null), null);
});
