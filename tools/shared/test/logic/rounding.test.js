// HF4.1: exact rounding of a ratio of integers, and exact decimal text. Run: quarto run tools/shared/test/run.js
// Every expected value below was worked out by hand; the working is in the comment beside it.
import { MODES, roundDiv, parseRational, ratToDecimal } from "../../src/logic/rounding.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m} expected ${b}, got ${a}`);

const r = (num, den, mode) => roundDiv(BigInt(num), BigInt(den), mode).value;

Deno.test("the five modes on 5/2 = 2.5 (a tie between 2 and 3)", () => {
  eq(r(5, 2, "nearest-even"), 2, "2 is even");
  eq(r(5, 2, "nearest-away"), 3);
  eq(r(5, 2, "toward-zero"), 2);
  eq(r(5, 2, "up"), 3);
  eq(r(5, 2, "down"), 2);
});

Deno.test("the five modes on 7/2 = 3.5 (a tie between 3 and 4)", () => {
  eq(r(7, 2, "nearest-even"), 4, "4 is even");
  eq(r(7, 2, "nearest-away"), 4);
  eq(r(7, 2, "toward-zero"), 3);
  eq(r(7, 2, "up"), 4);
  eq(r(7, 2, "down"), 3);
});

Deno.test("negative values: -5/2 = -2.5 and -7/2 = -3.5", () => {
  eq(r(-5, 2, "nearest-even"), -2);
  eq(r(-5, 2, "nearest-away"), -3, "away from zero");
  eq(r(-5, 2, "toward-zero"), -2);
  eq(r(-5, 2, "up"), -2, "toward +infinity");
  eq(r(-5, 2, "down"), -3, "toward -infinity");
  eq(r(-7, 2, "nearest-even"), -4);
  eq(r(-7, 2, "toward-zero"), -3);
});

Deno.test("not a tie: 8/3 = 2.667 and 10/3 = 3.333 and -8/3 = -2.667", () => {
  eq(r(8, 3, "nearest-even"), 3);
  eq(r(10, 3, "nearest-even"), 3);
  eq(r(-8, 3, "nearest-even"), -3);
  eq(r(8, 3, "toward-zero"), 2);
  eq(r(-8, 3, "toward-zero"), -2);
  eq(r(8, 3, "down"), 2);
  eq(r(-8, 3, "down"), -3);
  eq(r(10, 3, "up"), 4);
});

Deno.test("an exact division is never rounded, in any mode", () => {
  for (const mode of MODES) {
    const x = roundDiv(12n, 4n, mode), y = roundDiv(-12n, 4n, mode);
    eq(x.value, 3, mode); eq(y.value, -3, mode);
    assert(x.exact && y.exact, `${mode} exact`);
  }
});

Deno.test("the record of a rounding: remainder, which side of the half, tie", () => {
  const x = roundDiv(25n, 16n, "nearest-even");      // 25 = 1*16 + 9, and 9 > 8, so above the half
  eq(x.floor, 1); eq(x.rem, 9); eq(x.cmpHalf, 1); eq(x.value, 2); assert(!x.exact && !x.tie && x.up, "25/16");
  const t = roundDiv(8n, 16n, "nearest-even");        // 8 = 0*16 + 8: exactly the half
  eq(t.floor, 0); eq(t.rem, 8); eq(t.cmpHalf, 0); eq(t.value, 0); assert(t.tie && !t.up, "8/16");
  const n = roundDiv(-25n, 16n, "nearest-even");      // -25 = -2*16 + 7, and 7 < 8, so below the half: stay at the floor
  eq(n.floor, -2); eq(n.rem, 7); eq(n.cmpHalf, -1); eq(n.value, -2); assert(!n.up, "-25/16");
});

Deno.test("parseRational: decimals, exponents, fractions, signs", () => {
  const p = (t) => { const x = parseRational(t); return x.error ? `error` : x.empty ? "empty" : `${x.num}/${x.den}`; };
  const v = (t) => { const x = parseRational(t); return Number(x.num) / Number(x.den); };
  eq(v("0.5"), 0.5); eq(v("-2.25"), -2.25); eq(v("1e3"), 1000); eq(v("25e-2"), 0.25); eq(v("+7"), 7);
  eq(v("3/4"), 0.75); eq(v("-1/8"), -0.125); eq(v(" 1_000 "), 1000);
  eq(p(""), "empty"); eq(p("abc"), "error"); eq(p("1/0"), "error"); eq(p("1.2.3"), "error"); eq(p("--1"), "error"); eq(p("1e"), "error");
  assert(parseRational("-0").negativeZero === true, "-0 is remembered, because IEEE 754 has two zeros");
  assert(parseRational("0").negativeZero === false, "0 is not negative");
});

Deno.test("ratToDecimal: terminating fractions are written exactly, others to a stated number of places", () => {
  eq(ratToDecimal(11n, 2n).text, "5.5");
  eq(ratToDecimal(-76n, 16n).text, "-4.75");
  eq(ratToDecimal(1n, 32768n).text, "0.000030517578125");   // 2^-15
  eq(ratToDecimal(1n, 16777216n).text, "0.000000059604644775390625");   // 2^-24
  eq(ratToDecimal(100n, 4n).text, "25");
  eq(ratToDecimal(0n, 5n).text, "0");
  eq(ratToDecimal(3n, 5n).text, "0.6");                    // denominators of 5 terminate too
  assert(ratToDecimal(3n, 5n).exact, "exact");
  const third = ratToDecimal(1n, 3n);
  eq(third.text, "≈0.333333333333"); assert(!third.exact, "1/3 does not terminate");
  eq(ratToDecimal(-1n, 3n).text, "≈-0.333333333333");
  eq(ratToDecimal(2n, 3n).text, "≈0.666666666667", "rounded, not cut");
});
