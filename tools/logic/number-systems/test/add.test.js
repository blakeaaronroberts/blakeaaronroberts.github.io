// N1.4: Add and subtract. Overflow flags (found from the carries) are compared with the range test over all 4- and 6-bit pairs,
// in both operations; other bases are compared with Number.toString; the plan's examples are worked by hand (comments).
import { addWorked } from "../src/worked/add.js";
import { stepsNode, addAnswerNode } from "../src/view/steps.js";
import { toHtml, textOf } from "../src/view/vnode.js";
import { readParams } from "../src/params.js";
import { STEP_KEYS } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m}\nexpected ${b}\n     got ${a}`);
const bin = (v, n) => v.toString(2).padStart(n, "0");
const run = (a, b, base, width, op = "add") => addWorked({ a, b, base, width, op });
const keys = (r) => r.steps.map((s) => s.key).join(",");

for (const n of [4, 6]) {
  Deno.test(`all ${n}-bit pairs: add and subtract, digits, carry out and both overflow flags equal the range test`, () => {
    const N = 1 << n, half = N >> 1;
    const sgn = (v) => (v >= half ? v - N : v);
    for (const op of ["add", "sub"]) {
      for (let a = 0; a < N; a++) {
        for (let b = 0; b < N; b++) {
          const r = run(bin(a, n), bin(b, n), 2, n, op);
          const ures = op === "add" ? a + b : a - b, sres = op === "add" ? sgn(a) + sgn(b) : sgn(a) - sgn(b);
          const tag = `${op} ${bin(a, n)} ${bin(b, n)}`;
          eq(r.digits, bin(((ures % N) + N) % N, n), tag);
          eq(r.flags.unsigned, ures < 0 || ures >= N, `unsigned ${tag}`);
          eq(r.flags.twos, sres < -half || sres >= half, `twos ${tag}`);
          eq(r.carryOut, op === "add" ? (ures >= N ? 1 : 0) : (ures >= 0 ? 1 : 0), `carry ${tag}`);
          assert(r.check.ok, `check ${tag}`);
          eq(r.values.unsigned, ures); eq(r.values.twos, sres);
          for (const s of r.steps) assert(STEP_KEYS.includes(s.key), `no string for ${s.key}`);
        }
      }
    }
  });
}

Deno.test("hand-worked, binary: 0110 + 0101 (plan row 7)", () => {
  // carries into columns 3..0 are 1 0 0 0; sum 1011, carry out 0; unsigned 11 fits; two's: carry in 1, out 0, so overflow (6 + 5 > 7)
  const r = run("0110", "0101", 2, 4);
  eq(r.digits, "1011"); eq(r.carryOut, 0);
  eq(r.steps[1].rows.map((c) => c.carryIn).reverse().join(""), "1000", "grid: carry into each column, left to right");
  eq(r.flags.unsigned, false); eq(r.flags.twos, true);
  eq(keys(r), "addColumns,columnGrid,unsignedOverflow,twosFlag,checkValue");
  assert(r.answer.lines[2].flag && !r.answer.lines[1].flag);
});

Deno.test("hand-worked, binary: 1001 + 1100 overflows both ways (plan row 8)", () => {
  const r = run("1001", "1100", 2, 4);   // 9 + 12 = 21 > 15; -7 + -4 = -11 < -8; sum 0101 carry out 1; carry into sign 0, out 1
  eq(r.digits, "0101"); eq(r.carryOut, 1);
  eq(r.flags.unsigned, true); eq(r.flags.twos, true);
  has(r.steps.at(-2).rows.join("|"), "carry into the sign column: 0");
  has(r.answer.lines[2].text, "-7 + -4 = -11");
});

Deno.test("hand-worked, base 16: 3A + 2F = 69 (plan row 9)", () => {
  const r = run("3A", "2F", 16, 8);
  eq(r.sumText, "69");
  eq(r.steps[0].rows[0], "column 0: A + F = 25 = 1·16 + 9: write 9, carry 1");
  eq(r.steps[0].rows[1], "column 1: 3 + 2 + 1 = 6: write 6, carry 0");
  eq(r.check.text, "58 + 47 = 105"); eq(r.mode, "columns");
  eq(r.answer.lines[0].text, "69₁₆");
});

Deno.test("hand-worked, base 7: 245 + 316 = 564, with a carry out of the top column: 666 + 1 = 1000", () => {
  eq(run("245", "316", 7, 8).sumText, "564");
  const r = run("666", "1", 7, 8);
  eq(r.sumText, "1000"); eq(r.carryOut, 1); eq(r.n, 3);
});

Deno.test("hand-worked, subtract: 0011 - 0101 = 0011 + 1010 + 1 = 1110 (plan row 10)", () => {
  const r = run("0011", "0101", 2, 4, "sub");
  eq(r.steps[0].rows[0], "B = 0101  →  1010");
  eq(r.digits, "1110"); eq(r.carryOut, 0);
  eq(r.flags.twos, false);   // carry into the sign column 0, out 0
  eq(r.flags.unsigned, true);   // carry out 0 is a borrow: 3 - 5 does not fit
  eq(keys(r), "invertB,addInverted,columnGrid,borrow,twosFlag,checkValue");
  has(r.steps[3].result, "borrow");
  has(r.answer.lines[1].text, "3 − 5 = -2: ! overflow");
  has(r.answer.lines[2].text, "3 − 5 = -2: fits");   // -2 fits in -8 to 7
});

Deno.test("subtract in other bases: 5C - 2F = 2D, and a negative answer shows the complement digits", () => {
  const r = run("5C", "2F", 16, 8, "sub");
  eq(r.digits, "2D"); eq(r.carryOut, 1); eq(r.steps[0].key, "complementB");
  eq(r.steps[0].rows[0], "B = 2F  →  D0");
  has(r.steps[3].result, "no borrow");
  const n = run("12", "30", 10, 8, "sub");   // 12 - 30 = -18; the digits are 100 - 18 = 82
  eq(n.digits, "82"); eq(n.carryOut, 0); assert(n.check.ok);
  has(n.check.text, "= -18"); has(n.check.text, "82");
});

Deno.test("every pair 0 to 60 in every base 2 to 16 agrees with Number.toString, add and subtract", () => {
  for (let base = 2; base <= 16; base++) {
    for (let a = 0; a <= 60; a++) {
      for (let b = 0; b <= 60; b++) {
        const A = a.toString(base).toUpperCase(), B = b.toString(base).toUpperCase();
        const r = run(A, B, base, 8);   // base 2 reads 8 bits; the others take the longer entry's length
        eq(r.sumText.replace(/^0+(?=.)/, ""), (a + b).toString(base).toUpperCase(), `${A}+${B}`);
        assert(r.check.ok, `check ${A}+${B} base ${base}`);
        const d = run(A, B, base, 8, "sub");
        const n = r.mode === "binary" ? 8 : Math.max(A.length, B.length);
        eq(d.digits, (((a - b) % base ** n) + base ** n) % base ** n === 0 ? "0".repeat(n) : (((a - b) % base ** n) + base ** n) % base ** n === 0 ? "" : ((((a - b) % base ** n) + base ** n) % base ** n).toString(base).toUpperCase().padStart(n, "0"), `${A}-${B} base ${base}`);
        eq(d.carryOut, a >= b ? 1 : 0); assert(d.check.ok);
      }
    }
  }
});

Deno.test("entries: padding, prefixes, errors, wide widths", () => {
  eq(run("0b101", "0b11", 2, 4).digits, "1000");
  eq(run("0xff", "1", 16, 8).sumText, "100");
  eq(run("", "1", 2, 4).empty, true);
  has(run("12", "1", 2, 4).error, "not a digit");
  has(run("10000", "1", 2, 4).error, "needs 5 bits");
  has(run("-1", "1", 10, 4).error, "sign");
  has(run("1.5", "1", 10, 4).error, "whole");
  has(run("1", "1", 2, 0).error, "width");
  has(run("1", "1", 17, 4).error, "base");
  const w = run("F".repeat(8), "1", 2, 32);   // not a binary digit, so an error, not a crash
  assert(w.error);
  const big = run("1".repeat(32), "1", 2, 32);
  eq(big.digits, "0".repeat(32)); eq(big.carryOut, 1); eq(big.flags.unsigned, true); eq(big.flags.twos, false);   // -1 + 1 = 0
});

Deno.test("drawing: the grid has the carry row, the numbers, the sum and a carry-out cell; the answer strip flags overflow", () => {
  const r = run("1001", "1100", 2, 4);
  const html = toHtml(stepsNode(r.steps));
  has(html, 'class="ns-work ns-columns"'); has(html, "Carry"); has(html, "Out"); has(html, "Sum");
  eq((html.match(/<tr/g) || []).length >= 5, true);
  const strip = textOf(addAnswerNode(r));
  has(strip, "! overflow"); has(strip, "Checked by value");
  has(toHtml(addAnswerNode(r)), 'data-tone="no"');
  has(toHtml(addAnswerNode(run("0001", "0010", 2, 4))), 'data-tone="yes"');
  has(toHtml(stepsNode(run("0011", "0101", 2, 4, "sub").steps)), "Inverted B");
  has(toHtml(stepsNode(run("5C", "2F", 16, 8, "sub").steps)), "F − B digits");
});

Deno.test("addresses: task=add with a, b, radix, w, op; old addresses unchanged", () => {
  const p = readParams(new URLSearchParams("task=add&a=3A&b=2F&radix=16&op=sub&w=8"));
  eq(p.task, "add"); eq(p.add.a, "3A"); eq(p.add.base, 16); eq(p.add.op, "sub"); eq(p.add.w, "8");
  eq(readParams(new URLSearchParams("task=add&radix=99")).add.base, 2);
  eq(readParams(new URLSearchParams("w=8&n=5")).task, "signed");
  eq(readParams(new URLSearchParams("")).task, "convert");
});

function has(s, t) { assert(String(s).includes(t), `missing ${t} in ${s}`); }
