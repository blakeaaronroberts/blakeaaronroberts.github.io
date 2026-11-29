// Junction dots (the toolbox's house rule, dot_min_wires = 4 in the pack theme): a dot only where four wire directions
// meet in the drawing; a tee, a corner, wires laid along each other and a crossing get none. The case of 2026-11-29: the
// SystemVerilog full adder (3-input XOR, three ANDs, a 3-input OR) put dots at the corners at the foot of two input
// trunks, because a tap at a wire's end was counted as two wires.

import * as D from "../src/doc.js";
import { dots } from "../src/junctions.js";
import { assert, assertEquals, pack } from "./helpers.js";
import { imported } from "./svimported.js";

const FULL_ADDER = `module full_adder(input logic a, b, c_in, output logic s, c_out);
  logic n1, n2, n3;
  xor g1(s, a, b, c_in);
  and g2(n1, a, b);
  and g3(n2, a, c_in);
  and g4(n3, b, c_in);
  or g5(c_out, n1, n2, n3);
endmodule
`;

/** The directions that meet at a point, worked out here from the drawn polylines (independently of dots()). */
function directionsAt(doc, p) {
  const out = new Set();
  const add = (dx, dy) => { const n = Math.hypot(dx, dy); if (n) out.add(`${Math.round(dx / n)},${Math.round(dy / n)}`); };
  for (const w of doc.wires) {
    const c = D.wireCorners(doc, pack, w);
    for (let i = 0; i + 1 < c.length; i++) {
      const [a, b] = [c[i], c[i + 1]];
      const on = a[0] === b[0] ? p[0] === a[0] && p[1] >= Math.min(a[1], b[1]) && p[1] <= Math.max(a[1], b[1])
        : a[1] === b[1] && p[1] === a[1] && p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0]);
      if (!on) continue;
      if (!(p[0] === a[0] && p[1] === a[1])) add(a[0] - p[0], a[1] - p[1]);
      if (!(p[0] === b[0] && p[1] === b[1])) add(b[0] - p[0], b[1] - p[1]);
    }
  }
  return out.size;
}

Deno.test("the SystemVerilog full adder: no dot on any corner or tee", async () => {
  const { circuit } = await imported(FULL_ADDER, "full_adder");
  const { doc } = D.parse(JSON.stringify(circuit));
  const points = new Map();
  for (const w of doc.wires) for (const p of D.wireCorners(doc, pack, w)) points.set(`${p[0]},${p[1]}`, p);
  const count = { 2: 0, 3: 0 };
  for (const p of points.values()) { const n = directionsAt(doc, p); if (n in count) count[n]++; }
  assert(count[2] > 0 && count[3] >= 6, `the drawing has corners and tees (${JSON.stringify(count)})`);
  assertEquals(dots(doc, pack), [], "no dot");
});

Deno.test("a dot exactly where four directions meet, wherever the junction object is", () => {
  const { doc } = D.parse(JSON.stringify({
    schema: "circuit/0.2", id: "plus", grid_cm: 0.25, elements: [], nets: {},
    ports: [{ id: "L", dir: "in", at: [-4, 0] }, { id: "R", dir: "out", at: [4, 0] }, { id: "T", dir: "out", at: [0, 4] }, { id: "B", dir: "out", at: [0, -4] }],
    wires: [{ id: "w1", from: "L", to: "R" }, { id: "w2", from: "j1", to: "T" }, { id: "w3", from: "j1", to: "B" }],
    junctions: [{ id: "j1", on: "w1", at: [0, 0] }],
  }));
  assertEquals(dots(doc, pack).map((d) => d.at), [[0, 0]]);
  doc.wires.pop();   // back to a tee
  assertEquals(dots(doc, pack), []);
});
