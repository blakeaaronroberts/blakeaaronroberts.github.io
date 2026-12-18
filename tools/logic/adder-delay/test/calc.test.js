// L2.3: adder delays and the critical path, with values worked out by hand.
import { rippleDelay, claDelay, prefixDelay, compareAdders, sweep, readNumbers, criticalPath } from "../src/calc.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const P = { n: 32, k: 4, tFA: 300, tpg: 100, tpgBlock: 200, tAndOr: 200, tPrefix: 200, tXor: 100 };

Deno.test("ripple: 8 bits x 300 = 2400, 32 bits = 9600", () => {
  eq(rippleDelay({ n: 8, tFA: 300 }), 2400);
  eq(rippleDelay(P), 9600);
});

Deno.test("block lookahead: 100 + 200 + (8 - 1) x 200 + 4 x 300 = 2900", () => {
  eq(claDelay(P), 2900);
  eq(claDelay({ ...P, n: 30 }), 100 + 200 + 7 * 200 + 1200, "30 bits need 8 blocks of 4");
});

Deno.test("prefix: 100 + log2(32) x 200 + 100 = 1200; 33 bits round up to 6 levels", () => {
  eq(prefixDelay(P), 1200);
  eq(prefixDelay({ ...P, n: 33 }), 1400);
});

Deno.test("compare picks the fastest and gives steps", () => {
  const r = compareAdders(P);
  eq([r.ripple, r.cla, r.prefix, r.fastest], [9600, 2900, 1200, "prefix"]);
  assert(r.steps.length === 3 && r.steps.every((s) => s.key && s.params), "steps");
  eq(compareAdders({ ...P, n: 2, tFA: 100 }).fastest, "ripple", "2 bits: ripple 200, prefix 400, cla 700");
});

Deno.test("sweep over widths", () => {
  eq(sweep(P, [4, 8]).map((r) => [r.n, r.ripple, r.cla, r.prefix]), [[4, 1200, 100 + 200 + 0 + 1200, 100 + 400 + 100], [8, 2400, 100 + 200 + 200 + 1200, 100 + 600 + 100]]);
});

Deno.test("readNumbers rejects bad input", () => {
  eq(readNumbers({ n: "8", k: "4", tFA: "300", tpg: "1", tpgBlock: "1", tAndOr: "1", tPrefix: "1", tXor: "1" }).n, 8);
  assert(readNumbers({ n: "1", k: "4", tFA: "3", tpg: "1", tpgBlock: "1", tAndOr: "1", tPrefix: "1", tXor: "1" }).error, "n >= 2");
  assert(readNumbers({ n: "8", k: "9", tFA: "3", tpg: "1", tpgBlock: "1", tAndOr: "1", tPrefix: "1", tXor: "1" }).error, "k <= n");
  assert(readNumbers({ n: "8", k: "4", tFA: "x", tpg: "1", tpgBlock: "1", tAndOr: "1", tPrefix: "1", tXor: "1" }).error, "text");
  assert(readNumbers({ n: "8", k: "4", tFA: "-3", tpg: "1", tpgBlock: "1", tAndOr: "1", tPrefix: "1", tXor: "1" }).error, "negative");
});

const NET = "g1 20: a b\ng2 30: a b\ng3 20: g2 c\ng4 25: g1 g3";

Deno.test("critical path: longest g2, g3, g4 = 75; shortest 45", () => {
  const r = criticalPath(NET);
  eq(r.longest, 75);
  eq(r.path, ["g2", "g3", "g4"]);
  eq(r.shortest, 45);
  eq(r.output, "g4");
  eq(r.nodes.find((x) => x.name === "g3").late, 50);
  eq(r.nodes.find((x) => x.name === "g3").early, 20);
  eq(r.inputs, ["a", "b", "c"]);
});

Deno.test("critical path: errors", () => {
  assert(criticalPath("g1 20: g2\ng2 10: g1").error.includes("cycle"), "cycle");
  assert(criticalPath("g1 x: a").error, "bad delay");
  assert(criticalPath("g1 20: a\ng1 5: b").error.includes("g1"), "duplicate");
  assert(criticalPath("nonsense").error, "bad line");
  eq(criticalPath("  \n").empty, true);
});
