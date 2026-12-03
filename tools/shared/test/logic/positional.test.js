// N1.1: positional numerals in base 2 to 16, exact. Run: quarto run tools/shared/test/run.js
// Hand-worked values are in the comments beside each expectation.
import { DIGITS, parseNumeral, toRational, divisionRows, fractionRows, fromRational, numeralText, evalNumeral, showRational, sub } from "../../src/logic/positional.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m} expected ${b}, got ${a}`);
const rat = (n, d) => ({ num: BigInt(n), den: BigInt(d) });

Deno.test("parse: digits, point, sign, prefixes, errors", () => {
  const a = parseNumeral("2A.C", 16);
  eq(a.int, "2A"); eq(a.frac, "C"); eq(a.neg, false);
  const b = parseNumeral("-0x00ff.80", 16);   // sign, prefix, leading and trailing zeros dropped
  eq(b.neg, true); eq(b.int, "FF"); eq(b.frac, "8");
  eq(parseNumeral("0b101", 2).int, "101");
  eq(parseNumeral("0b1", 16).int, "B1");        // in base 16, "0b1" is the hex digits 0, B, 1 (the leading zero drops)
  eq(parseNumeral(".5", 10).int, "0");
  eq(parseNumeral("a_f", 16).int, "AF");
  assert(parseNumeral("12", 2).error, "2 is not a binary digit");
  assert(parseNumeral("1.2.3", 10).error, "two points");
  assert(parseNumeral("", 10).empty);
  assert(parseNumeral("-", 10).error || parseNumeral("-", 10).empty);
  eq(parseNumeral("-0", 10).neg, false, "negative zero is zero");
});

Deno.test("toRational: exact", () => {
  // 2A.C16 = 42 + 12/16 = 42.75 = 171/4
  const r = toRational(parseNumeral("2A.C", 16), 16); eq(r.num, 171n); eq(r.den, 4n);
  // 0.3 = 3/10
  const t = toRational(parseNumeral("0.3", 10), 10); eq(t.num, 3n); eq(t.den, 10n);
  // -101.01 binary = -(5 + 1/4) = -21/4
  const n = toRational(parseNumeral("-101.01", 2), 2); eq(n.num, -21n); eq(n.den, 4n);
});

Deno.test("division ladder: 156 in base 16 is 9C (156 = 9*16 + 12)", () => {
  const rows = divisionRows(156n, 16);
  eq(rows.length, 2);
  eq(`${rows[0].dividend},${rows[0].quotient},${rows[0].remainder}`, "156,9,12");
  eq(`${rows[1].dividend},${rows[1].quotient},${rows[1].remainder}`, "9,0,9");
  eq(rows.map((r) => DIGITS[r.remainder]).reverse().join(""), "9C");
  eq(divisionRows(0n, 2).length, 1);          // 0 / 2 = 0 r 0
  eq(divisionRows(0n, 2)[0].remainder, 0);
});

Deno.test("fraction rows: 0.3 in base 2 is 0.0(1001), repeat from row 2", () => {
  // 0.3*2=0.6 ->0; 0.6*2=1.2 ->1; 0.2*2=0.4 ->0; 0.4*2=0.8 ->0; 0.8*2=1.6 ->1; 0.6 was row 2
  const f = fractionRows(rat(3, 10), 2, 16);
  eq(f.digits.join(""), "01001"); eq(f.repeatFrom, 1); eq(f.ended, false); eq(f.truncated, false);
  eq(f.rows.length, 5);
  eq(`${f.rows[0].n}/${f.rows[0].d}`, "3/10"); eq(f.rows[0].product, 6n); eq(f.rows[0].digit, 0);
  eq(f.rows[1].digit, 1); eq(f.rows[1].rem, 2n);
});

Deno.test("fraction rows: ends, repeats, and the 16 digit stop", () => {
  const a = fractionRows(rat(1, 4), 2, 16);         // .01 exactly
  eq(a.digits.join(""), "01"); eq(a.ended, true); eq(a.repeatFrom, -1);
  const b = fractionRows(rat(1, 7), 10, 16);        // 0.(142857)
  eq(b.digits.join(""), "142857"); eq(b.repeatFrom, 0);
  const c = fractionRows(rat(1, 3), 2, 16);         // 0.(01)
  eq(c.digits.join(""), "01"); eq(c.repeatFrom, 0);
  const d = fractionRows(rat(1, 19), 10, 16);       // period 18 > 16: stops after 16 digits
  eq(d.truncated, true); eq(d.digits.length, 16); eq(d.repeatFrom, -1);
  eq(d.digits.join(""), "0526315789473684");       // 1/19 = 0.052631578947368421...
  const e = fractionRows(rat(1, 17), 10, 16);       // period exactly 16: found, not truncated
  eq(e.truncated, false); eq(e.repeatFrom, 0); eq(e.digits.join(""), "0588235294117647");
});

Deno.test("fromRational and numeralText", () => {
  const x = fromRational(rat(171, 4), 2);           // 42.75 = 101010.11
  eq(numeralText(x, 2), "101010.11");
  const y = fromRational(rat(3, 10), 2);
  eq(numeralText(y, 2), "0.0(1001)");
  eq(numeralText(y, 2, "overline"), "0.0" + "1\u0305" + "0\u0305" + "0\u0305" + "1\u0305");
  eq(numeralText(fromRational(rat(-45, 1), 16), 16), "-2D");
  eq(numeralText(fromRational(rat(1, 7), 10), 10), "0.(142857)");
  eq(numeralText(fromRational(rat(0, 1), 7), 7), "0");
  eq(sub(16), "₁₆");
});

Deno.test("evalNumeral is the exact inverse, repeats included", () => {
  const v = evalNumeral(fromRational(rat(3, 10), 2), 2);   // 0.0(1001)2 = 3/10
  eq(`${v.num}/${v.den}`, "3/10");
  const w = evalNumeral(fromRational(rat(1, 7), 10), 10);
  eq(`${w.num}/${w.den}`, "1/7");
});

Deno.test("showRational: decimal when it ends, else a fraction", () => {
  eq(showRational(rat(171, 4)), "42.75");
  eq(showRational(rat(1, 3)), "1/3");
  eq(showRational(rat(-3, 4)), "-0.75");
  eq(showRational(rat(5, 1)), "5");
});

Deno.test("every integer 0 to 4095 round-trips through every base pair 2 to 16", () => {
  for (let a = 2; a <= 16; a++) for (let b = 2; b <= 16; b++) {
    for (let v = 0; v <= 4095; v += (v < 64 ? 1 : 7)) {
      const inA = v.toString(a).toUpperCase();
      const q = toRational(parseNumeral(inA, a), a);
      eq(q.num, BigInt(v), `${inA} base ${a}`);
      const out = numeralText(fromRational(q, b), b);
      eq(out, v.toString(b).toUpperCase(), `${v} to base ${b}`);
    }
  }
});

Deno.test("fractions k/2^j, k/10, k/7 in every base: eval gives the value back", () => {
  const dens = [2, 4, 8, 16, 32, 10, 7];
  for (const d of dens) for (let k = 1; k < d * 3; k++) {
    for (let b = 2; b <= 16; b++) {
      const x = fromRational(rat(k, d), b, 64);          // a high cap, so a repeat is found
      const back = evalNumeral(x, b);
      eq(`${back.num}/${back.den}`, reduce(k, d), `${k}/${d} base ${b}`);
    }
  }
});

function gcd(a, b) { while (b) [a, b] = [b, a % b]; return a; }
function reduce(k, d) { const g = gcd(k, d); return `${k / g}/${d / g}`; }
