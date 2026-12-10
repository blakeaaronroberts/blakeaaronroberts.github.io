// The shared hit ranking (EC1.5): provider rank first, then distance; stable on ties.
import { dist, hitAt, inBoxOf, within } from "../src/editor/hit.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("helpers", () => {
  assert(dist([0, 0], [3, 4]) === 5);
  assert(within([1, 1], { min: [0, 0], max: [1, 1] }), "edges count");
  assert(!within([1.1, 0], { min: [0, 0], max: [1, 1] }));
});

Deno.test("provider rank beats distance; distance orders within a provider", () => {
  const near = { hits: () => [{ kind: "a", id: 1, d: 0.5 }, { kind: "a", id: 2, d: 0.1 }] };
  const far = { hits: () => [{ kind: "b", id: 3, d: 0 }] };
  eq(hitAt([near, far], {}, [0, 0]).map((h) => h.id), [2, 1, 3]);
  eq(hitAt([far, near], {}, [0, 0]).map((h) => h.id), [3, 2, 1]);
});

Deno.test("ties and distance-less hits keep their order", () => {
  const a = { hits: () => [{ id: 1, d: 1 }, { id: 2, d: 1 }, { id: 3, d: 0.5 }] };
  const b = { hits: () => [{ id: 4 }, { id: 5 }, { id: 6 }] };
  eq(hitAt([a, b], {}, [0, 0]).map((h) => h.id), [3, 1, 2, 4, 5, 6]);
});

Deno.test("providers get doc, p and ctx; a provider with no hits is skipped", () => {
  let seen;
  hitAt([{ hits: (doc, p, ctx) => (seen = [doc, p, ctx], []) }, { inBox: () => ({}) }], "D", [1, 2], "C");
  eq(seen, ["D", [1, 2], "C"]);
});

Deno.test("inBoxOf merges groups", () => {
  const r = inBoxOf([{ inBox: () => ({ x: [1] }) }, { hits: () => [] }, { inBox: () => ({ y: [2], x: [3] }) }], {}, {}, {});
  eq(r, { x: [1, 3], y: [2] });
});
