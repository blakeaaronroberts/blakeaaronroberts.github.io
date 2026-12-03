// B1: the steps from the canonical form to the minimal form, hand-worked. Run: quarto run tools/logic/kmap/test/run.js
import { stepsOf } from "../../../shared/src/logic/steps.js";
import { mapOf } from "../src/kmap.js";
import { fromExpressions, setCell } from "../../../shared/src/logic/table.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const entries = (col) => col.groups.flatMap((g) => g.entries);
const V3 = ["A", "B", "C"];
// A table from the rows that are 1 and the rows that are X.
const tableOf = (n, ones, xs = []) => [...Array(1 << n)].map((_, r) => (ones.includes(r) ? "1" : xs.includes(r) ? "-" : "0")).join("");

// Hand-worked: F(A,B,C) = Σm(1,3,5) + d(7).
//   pass 1 (adjacent rows): 1,3 = 0-1   1,5 = -01   3,7 = -11   5,7 = 1-1
//   pass 2: (0-1, 1-1) and (-01, -11) both give --1 over 1,3,5,7. Every earlier entry is used, so the one prime is C.
//   Row 7 is a don't care: listed in the first column, not a row the chart has to cover. C is essential (it alone covers 1). F = C.
Deno.test("3 variables with a don't care: Σm(1,3,5) + d(7) combines to the single prime C", () => {
  const s = stepsOf(V3, tableOf(3, [1, 3, 5], [7]), "sop");
  assertEquals([s.rows, s.dontCares], [[1, 3, 5], [7]]);
  assertEquals(s.canonical.text, "A'B'C + A'BC + AB'C");
  assertEquals(s.columns.length, 3);
  assertEquals(entries(s.columns[0]).map((e) => [e.cube, e.dontCare, e.used]), [["001", false, true], ["011", false, true], ["101", false, true], ["111", true, true]]);
  assertEquals(entries(s.columns[1]).map((e) => e.cube).sort(), ["-01", "-11", "0-1", "1-1"]);
  assertEquals(entries(s.columns[2]).map((e) => [e.cube, e.minterms, e.used]), [["--1", [1, 3, 5, 7], false]]);
  assertEquals(s.primes.map((p) => [p.cube, p.term, p.minterms, p.status]), [["--1", "C", [1, 3, 5, 7], "essential"]]);
  assertEquals(s.chart.rows, [1, 3, 5]);   // the X row is not in the chart
  assertEquals(s.primes[0].only, [1, 3, 5]);
  assertEquals([s.expression, s.covers, s.primes[0].group], ["C", 1, 1]);
});

// The same function, grouping the zeros: 0,2,4,6 are 0 and 7 is X.  0,2 = 0-0   0,4 = -00   2,6 = -10   4,6 = 1-0   6,7 = 11-
//   pass 2: --0 (all four). 11- stays alone. Primes --0 and 11-. Row 0 is covered by --0 only, so --0 is essential and covers all
//   four zeros; 11- is not needed. F = C (the sum term (C) over the zeros' complement).
Deno.test("the same function by its zeros (POS): primes C and A' + B', only C is needed", () => {
  const s = stepsOf(V3, tableOf(3, [1, 3, 5], [7]), "pos");
  assertEquals([s.rows, s.dontCares], [[0, 2, 4, 6], [7]]);
  assertEquals(s.canonical.text, "(A + B + C)(A + B' + C)(A' + B + C)(A' + B' + C)");
  assertEquals(s.primes.map((p) => [p.cube, p.term, p.status]), [["11-", "A' + B'", "not used"], ["--0", "C", "essential"]]);
  assertEquals(s.expression, "C");
  assertEquals(s.chosen.length, 0);
});

// Hand-worked, the 6-cycle: F(W,A,B,C) = Σm(0,1,2,5,6,7) (W is the top bit). Neighbours: 0-1 0-2 1-5 2-6 5-7 6-7 give six pairs
// 000- 00-0 0-01 0-10 01-1 011-; no two pairs combine again. Each row is covered by exactly two primes, so none is essential, and two
// covers of three terms each (nine literals) are equally small: {000-, 0-10, 01-1} and {00-0, 0-01, 011-}.
Deno.test("4 variables, two equally small covers: no essential prime, both covers listed, the shown one chosen", () => {
  const t = tableOf(4, [0, 1, 2, 5, 6, 7]);
  const s0 = stepsOf(["W", "A", "B", "C"], t, "sop", 0), s1 = stepsOf(["W", "A", "B", "C"], t, "sop", 1);
  assertEquals(s0.columns.length, 2);
  assertEquals(s0.primes.map((p) => p.cube).sort(), ["000-", "00-0", "011-", "01-1", "0-01", "0-10"].sort());
  assertEquals(s0.primes.filter((p) => p.status === "essential").length, 0);
  assertEquals([s0.covers, s1.covers], [2, 2]);
  const chosen = (s) => s.primes.filter((p) => p.status === "chosen").map((p) => p.cube).sort();
  const a = chosen(s0), b = chosen(s1);
  assertEquals(a.length, 3); assertEquals(b.length, 3);
  assertEquals([...a, ...b].sort(), ["000-", "00-0", "011-", "01-1", "0-01", "0-10"].sort());   // the two covers share nothing and use all six primes
  assertEquals(s0.chart.rows, [0, 1, 2, 5, 6, 7]);
  assertEquals(s0.chart.rows.map((r) => s0.chart.cover[r].length), [2, 2, 2, 2, 2, 2]);
  assert(s0.expression !== s1.expression, "the two covers are different expressions");
  assertEquals([s0.literals, s1.literals], [9, 9]);
});

Deno.test("a function that is 1 on every row reduces to 1; one that is 0 on every row to 0, in both forms", () => {
  const one = stepsOf(["A"], "11", "sop"), zero = stepsOf(["A"], "00", "sop");
  assertEquals([one.expression, one.constant, one.primes.map((p) => [p.cube, p.status])], ["1", "one", [["-", "essential"]]]);
  assertEquals([zero.expression, zero.constant, zero.primes.length, zero.columns.length], ["0", "zero", 0, 0]);
  const onePos = stepsOf(["A"], "11", "pos"), zeroPos = stepsOf(["A"], "00", "pos");
  assertEquals([onePos.expression, onePos.constant, onePos.primes.length], ["1", "one", 0]);
  assertEquals([zeroPos.expression, zeroPos.constant, zeroPos.primes[0].cube], ["0", "zero", "-"]);
});

Deno.test("an all-X table is 0 as SOP and 1 as POS (nothing is required)", () => {
  const s = stepsOf(["A", "B"], "----", "sop"), p = stepsOf(["A", "B"], "----", "pos");
  assertEquals([s.expression, s.constant, p.expression, p.constant], ["0", "zero", "1", "one"]);
});

Deno.test("the steps are the library's: the chosen primes are exactly the drawn groups, in the same order, with the same numbers", () => {
  for (const [text, kind, cover] of [["M = AB + AC + BC", "sop", 0], ["F = A'B' + BC' + AC", "sop", 1], ["F = AB + CD", "pos", 0], ["F = B'D'", "sop", 0]]) {
    const state = fromExpressions(text, { variables: text.includes("D") ? ["A", "B", "C", "D"] : undefined }).state;
    const m = mapOf(state, 0, kind, cover);
    const used = m.steps.primes.filter((p) => p.group).sort((a, b) => a.group - b.group);
    assertEquals(used.map((p) => p.cube), m.groups.map((g) => g.cube), text);
    if (kind === "sop") assertEquals(m.steps.expression, m.groups.map((g) => g.term).join(" + "), text);
  }
});

Deno.test("a prime that covers only don't cares is listed but never chosen; the majority function's primes are all essential", () => {
  const m = stepsOf(V3, tableOf(3, [3, 5, 6, 7]), "sop");
  assertEquals(m.primes.map((p) => [p.cube, p.status]), [["11-", "essential"], ["1-1", "essential"], ["-11", "essential"]]);
  assertEquals(m.chosen.length, 0);
  const d = stepsOf(V3, tableOf(3, [0], [1, 2, 3]), "sop");   // 1 is X, 2 is X, 3 is X: 0 combines with them
  assertEquals(d.expression, "A'");
});

Deno.test("an edited cell changes the steps (the map redraws from the table, so the steps follow it)", () => {
  let state = fromExpressions("F = AB", { variables: V3 }).state;
  const before = mapOf(state, 0, "sop", 0).steps.expression;
  state = setCell(state, 0, 7, "0");
  assert(before !== mapOf(state, 0, "sop", 0).steps.expression);
});
