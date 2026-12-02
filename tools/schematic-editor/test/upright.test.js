// SE3: the letters and digits drawn inside a symbol (the pack carries them as glyph runs) stay upright and
// unmirrored when the element is rotated or mirrored; each run turns about its own centre.

import { uprightSymbol } from "../src/upright.js";
import { attr } from "../src/xml.js";
import { assert, assertClose, assertEquals, pack } from "./helpers.js";

const runsOf = (node, out = []) => {
  if (node.tag === "use") return out;
  if (node.tag !== "defs" && (node.children ?? []).some((c) => c.tag === "use")) out.push(node);
  for (const c of node.children ?? []) runsOf(c, out);
  return out;
};
const matrixOf = (node) => {
  const t = attr(node, "transform");
  if (!t) return [1, 0, 0, 1, 0, 0];
  const m = /^matrix\(([^)]*)\)$/.exec(t.trim());
  assert(m, `a matrix, got ${t}`);
  return m[1].split(/[\s,]+/).map(Number);
};
// the element's own transform, as svgTransform writes it (rotate(-r), then scale(-1 1) first), as a matrix
const elementMatrix = (rotation, mirror) => {
  const r = (rotation * Math.PI) / 180, a = Math.round(Math.cos(r)), s = Math.round(Math.sin(r));
  const rot = [a, -s, s, a];   // SVG rotate(-rotation) as [a b c d]
  return mirror ? [-rot[0], -rot[1], rot[2], rot[3]] : rot;
};
const apply = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];

Deno.test("an unturned, unmirrored symbol needs no change", () => {
  assertEquals(uprightSymbol(pack.svgs.get("d_flipflop"), 0, false), null);
});

Deno.test("a symbol with no letters is left as it is, whatever its pose", () => {
  assertEquals(uprightSymbol(pack.svgs.get("resistor"), 90, true), null);
});

Deno.test("a turned flip-flop carries counter-turned glyph runs; the element's turn cancels on each run's centre", () => {
  const root = pack.svgs.get("d_flipflop");
  for (const rotation of [90, 180, 270]) for (const mirror of [false, true]) {
    const out = uprightSymbol(root, rotation, mirror);
    assert(out, `rotation ${rotation} mirror ${mirror}: changed`);
    const before = runsOf(root), after = runsOf(out);
    assertEquals(after.length, before.length);
    assert(before.length >= 3, "the flip-flop has D, Q and CLK text");
    const A = elementMatrix(rotation, mirror);
    for (let i = 0; i < before.length; i++) {
      const T = matrixOf(after[i]);
      // a point and the run's own centre (both in the run's parent frame): after the counter-turn and the element's
      // transform, the offset between them is as it was with no turn at all
      const probe = [[3, 5], [-7, 2], [10, -4]];
      const linear = (M, p) => [M[0] * p[0] + M[2] * p[1], M[1] * p[0] + M[3] * p[1]];
      for (const p of probe) {
        const turned = linear(A, linear(T, p));
        assertClose(turned[0], p[0], 1e-9, `run ${i} x, rotation ${rotation} mirror ${mirror}`);
        assertClose(turned[1], p[1], 1e-9, `run ${i} y, rotation ${rotation} mirror ${mirror}`);
      }
    }
  }
});

Deno.test("each run turns about its own centre: the centre does not move under the counter-turn", () => {
  const out = uprightSymbol(pack.svgs.get("d_flipflop"), 90, false);
  for (const run of runsOf(out)) {
    const T = matrixOf(run);
    // the fixed point of T: (I - T) c = t
    const det = (1 - T[0]) * (1 - T[3]) - T[2] * T[1] * 1;
    assert(Math.abs(det) > 1e-9, "a half turn or quarter turn has a fixed point");
    const cx = (T[4] * (1 - T[3]) + T[2] * T[5]) / det, cy = ((1 - T[0]) * T[5] + T[1] * T[4]) / det;
    const [px, py] = apply(T, [cx, cy]);
    assertClose(px, cx, 1e-9); assertClose(py, cy, 1e-9);
    const uses = run.children.filter((c) => c.tag === "use").map((u) => [+attr(u, "x"), +attr(u, "y")]);
    assert(cx > Math.min(...uses.map((u) => u[0])) - 1 && cx < Math.max(...uses.map((u) => u[0])) + 12, "the centre is on the text");
  }
});

Deno.test("the pack draws a turned element from the counter-turned copy, and keeps the file's symbol for an upright one", () => {
  assertEquals(pack.drawStem({ type: "d_flipflop", at: [0, 0] }), "d_flipflop");
  const stem = pack.drawStem({ type: "d_flipflop", at: [0, 0], rotation: 90 });
  assert(stem !== "d_flipflop" && pack.svgs.has(stem), "a derived symbol");
  assertEquals(pack.drawStem({ type: "d_flipflop", at: [0, 0], rotation: 90 }), stem, "the same one again");
  assertEquals(pack.drawStem({ type: "resistor", at: [0, 0], rotation: 90 }), "resistor");
  assertEquals(pack.drawStem({ type: "mux", params: { n: 4 }, mirror: true }), "mux--n4--mirrored");
});

// Labels drawn by the editor (the element's label, a block's title and pin labels) are separate typeset paths; they
// are placed by the symbol's transform but never turned or mirrored with it.
import { drawing } from "../src/export.js";
import { addElement, newDoc } from "../src/doc.js";
import { elementSvgBox } from "../src/geometry.js";

const fake = new Proxy(new Map(), {
  get(target, key) {
    if (key === "get") return (tex) => ({ ok: true, width: 0.6 * String(tex).length, left: 0, height: 0.7, depth: 0.2, nodes: [] });
    const v = Reflect.get(target, key); return typeof v === "function" ? v.bind(target) : v;
  },
});


Deno.test("labels stay upright and clear of the symbol in every rotation and mirror, in the drawing the export uses", () => {
  for (const rotation of [0, 90, 180, 270]) for (const mirror of [false, true]) {
    let doc = addElement(newDoc(), pack, "d_flipflop", [0, 0], rotation).doc;
    doc.elements[0].label = "$Q_1$";
    if (mirror) doc.elements[0].mirror = true;
    doc = addElement(doc, pack, "block", [40, 0], rotation, { shape: "rect", w: 6, h: 6, label: "$Adder$", pins: { left: [{ name: "a", label: "$A$" }], right: [{ name: "s", label: "$S$" }] } }).doc;
    if (mirror) doc.elements[1].mirror = true;
    const d = drawing(doc, pack, { typeset: fake });
    assert(d.labels.length >= 4, "the element label, the block title and two pin labels");
    for (const l of d.labels) {
      assert(/^translate\([^()]*\) scale\([0-9.e]+\)$/.test(l.transform), `${l.key} (rotation ${rotation}, mirror ${mirror}) has no turn or flip: ${l.transform}`);
    }
    const own = d.labels.find((l) => l.key === "element:dff1");
    const box = elementSvgBox(doc.elements[0], pack.defFor(doc.elements[0]));
    const inside = own.box.min[0] >= box.min[0] && own.box.max[0] <= box.max[0] && own.box.min[1] >= box.min[1] && own.box.max[1] <= box.max[1];
    assert(!inside, `the element label is not wholly inside its symbol (rotation ${rotation}, mirror ${mirror})`);
  }
});
