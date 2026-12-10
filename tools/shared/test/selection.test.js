// The shared selection (EC1.4): pure operations over declared kinds.
import { defineSelection } from "../src/editor/selection.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const S = defineSelection(["elements", "wires", "labels"]);

Deno.test("none and total", () => {
  eq(S.none(), { elements: [], wires: [], labels: [] });
  assert(S.total(S.none()) === 0);
  assert(S.total({ elements: ["a", "b"], wires: ["w"], labels: [0] }) === 4);
  assert(S.none().elements !== S.none().elements, "fresh arrays each time");
});

Deno.test("only replaces everything with one item; unknown kinds throw", () => {
  eq(S.only("wires", "w2"), { elements: [], wires: ["w2"], labels: [] });
  let threw = false; try { S.only("pins", 1); } catch { threw = true; }
  assert(threw);
});

Deno.test("toggle (Shift) adds, then removes, and leaves the input alone", () => {
  const a = { elements: ["x"], wires: [], labels: [] };
  const b = S.toggle(a, "elements", "y");
  eq(b.elements, ["x", "y"]); eq(a.elements, ["x"]);
  eq(S.toggle(b, "elements", "x").elements, ["y"]);
  eq(S.toggle(a, "labels", 0).labels, [0], "id 0 is a real id");
  assert(S.has(S.toggle(a, "labels", 0), "labels", 0));
});

Deno.test("union (box add) keeps order and drops repeats", () => {
  const u = S.union({ elements: ["a", "b"], wires: [], labels: [] }, { elements: ["b", "c"], wires: ["w"], labels: [] });
  eq(u, { elements: ["a", "b", "c"], wires: ["w"], labels: [] });
});

Deno.test("prune keeps only what still exists", () => {
  const live = { elements: (id) => id !== "gone", labels: (i) => i < 2 };
  eq(S.prune({ elements: ["a", "gone"], wires: ["w"], labels: [0, 5] }, live), { elements: ["a"], wires: ["w"], labels: [0] });
});

Deno.test("equal compares by kind", () => {
  assert(S.equal({ elements: ["a"], wires: [], labels: [] }, S.only("elements", "a")));
  assert(!S.equal(S.none(), S.only("elements", "a")));
});
