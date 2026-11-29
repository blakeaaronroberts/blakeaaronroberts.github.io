// Junction dots (Blake, 2026-11-29): a dot only where three or more wire directions meet, every such tee (from
// overlapping or collinear wires too), never at a two-way corner or a crossing. His case: the SystemVerilog full adder
// (3-input XOR, three ANDs, a 3-input OR) put dots at the corners at the foot of two input trunks and none on the tees.

import * as D from "../src/doc.js";
import { dots } from "../src/junctions.js";
import { assert, pack } from "./helpers.js";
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

/** The directions that meet at a point, worked out here from the drawn polylines and pin leads (independently of dots()). */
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

Deno.test("the SystemVerilog full adder: a dot on every tee, none on a two-way corner", async () => {
  const { circuit } = await imported(FULL_ADDER, "full_adder");
  const { doc } = D.parse(JSON.stringify(circuit));
  const got = dots(doc, pack);
  const at = new Set(got.map((d) => `${d.at[0]},${d.at[1]}`));
  const points = new Map();
  for (const w of doc.wires) for (const p of D.wireCorners(doc, pack, w)) points.set(`${p[0]},${p[1]}`, p);
  let tees = 0, corners = 0;
  for (const [k, p] of points) {
    const n = directionsAt(doc, p);
    if (n >= 3) { tees++; assert(at.has(k), `a tee at ${k} (${n} directions) has no dot`); }
    if (n === 2 && !at.has(k)) corners++;
    if (n <= 2) assert(!at.has(k), `a dot at ${k}, where only ${n} directions meet`);
  }
  assert(tees >= 6, `the input trunks and the carry nets make tees (${tees})`);
  assert(corners > 0, "the drawing has two-way corners, and none of them has a dot");
  for (const j of doc.junctions) {   // every junction the layout made in the middle of a trunk is a tee, so it has a dot
    const c = D.wireCorners(doc, pack, doc.wires.find((w) => w.id === j.on));
    const inside = !(c[0][0] === j.at[0] && c[0][1] === j.at[1]) && !(c.at(-1)[0] === j.at[0] && c.at(-1)[1] === j.at[1]);
    if (inside) assert(at.has(`${j.at[0]},${j.at[1]}`), `junction ${j.id} at ${j.at} is a tee without a dot`);
  }
});
