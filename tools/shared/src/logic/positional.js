// N1.1: positional numerals in base 2 to 16, exact. No DOM. Shared by the converter's worked steps, and by fixed and floating point.
//
// A numeral is { neg, int: "2A", frac: "C", repeatStart: -1 | index into frac, truncated, base? } with upper-case digits.
// A value is an exact ratio { num, den } of BigInts (den > 0). Nothing passes through a floating-point number.
// A fraction stops when it ends or repeats; otherwise after `maxFrac` digits (Blake, 2026-12-03). A repeat is found by remembering
// each remainder, so the repeating block is exact.

import { S, fill } from "./strings.js";

export const DIGITS = "0123456789ABCDEF";
export const DEFAULT_MAX_FRAC = 16;

const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
export const ratio = (num, den) => {
  if (den < 0n) { num = -num; den = -den; }
  const g = gcd(num, den) || 1n;
  return { num: num / g, den: den / g };
};

const PREFIX = { 2: "0b", 8: "0o", 16: "0x" };

/**
 * Read text in `base` (2 to 16). A leading sign, one prefix that matches the base (0b, 0o, 0x), "_" and spaces are accepted.
 * Returns { neg, int, frac, base } with leading zeros of the whole part and trailing zeros of the fraction dropped,
 * or { empty: true }, or { error }.
 */
export function parseNumeral(text, base) {
  let s = String(text).replace(/[\s_]/g, "");
  if (s === "") return { empty: true };
  let neg = false;
  if (s[0] === "-" || s[0] === "+") { neg = s[0] === "-"; s = s.slice(1); }
  const pre = PREFIX[base];
  if (pre && s.toLowerCase().startsWith(pre) && s.length > 2) s = s.slice(2);
  if (s === "") return { empty: true };
  const parts = s.split(".");
  if (parts.length > 2) return { error: S.positional.onePoint };
  const [i, f = ""] = parts;
  if (i === "" && f === "") return { error: S.positional.noDigit };
  for (const ch of (i + f).toUpperCase()) {
    const v = DIGITS.indexOf(ch);
    if (v < 0 || v >= base) return { error: fill(S.positional.badDigit, { ch, base }) };
  }
  const int = i.toUpperCase().replace(/^0+(?=.)/, "") || "0";
  const frac = f.toUpperCase().replace(/0+$/, "");
  return { neg: neg && (/[^0]/.test(int) || frac !== ""), int, frac, base };
}

/** The exact value of a parsed numeral (no repeat): { num, den }. */
export function toRational(n, base) {
  let num = 0n;
  const b = BigInt(base);
  for (const ch of n.int + n.frac) num = num * b + BigInt(DIGITS.indexOf(ch));
  let den = 1n;
  for (let k = 0; k < n.frac.length; k++) den *= b;
  const r = ratio(num, den);
  return n.neg ? { num: -r.num, den: r.den } : r;
}

/** Divide by `base` until the quotient is 0. Rows: { dividend, quotient, remainder } (remainder is a Number; the digit is DIGITS[remainder]). */
export function divisionRows(n, base) {
  const b = BigInt(base), rows = [];
  let x = n < 0n ? -n : n;
  do {
    const q = x / b, r = x % b;
    rows.push({ dividend: x, quotient: q, remainder: Number(r) });
    x = q;
  } while (x !== 0n);
  return rows;
}

/**
 * The multiplication ladder for a fraction n/d with 0 <= n/d < 1 (a ratio). Each row: { n, d, product (n*base), digit, rem }, so
 * product/d = digit + rem/d. Stops when the fraction ends (rem 0), when a remainder was seen before, or after maxFrac rows.
 * Returns { rows, digits: [Number], ended, repeatFrom (0-based row where the repeat starts, or -1), truncated }.
 */
export function fractionRows(frac, base, maxFrac = DEFAULT_MAX_FRAC) {
  const b = BigInt(base), d = frac.den;
  let n = frac.num < 0n ? -frac.num : frac.num;
  n %= d;
  const rows = [], seen = new Map();
  let ended = false, repeatFrom = -1, truncated = false;
  for (;;) {
    if (n === 0n) { ended = true; break; }
    if (seen.has(n)) { repeatFrom = seen.get(n); break; }
    if (rows.length >= maxFrac) { truncated = true; break; }
    seen.set(n, rows.length);
    const product = n * b, digit = product / d, rem = product % d;
    rows.push({ n, d, product, digit: Number(digit), rem });
    n = rem;
  }
  return { rows, digits: rows.map((r) => r.digit), ended, repeatFrom, truncated };
}

/** A ratio to a numeral in `base`: { neg, int, frac, repeatStart, truncated, base }. */
export function fromRational(r, base, maxFrac = DEFAULT_MAX_FRAC) {
  const neg = r.num < 0n, abs = neg ? -r.num : r.num;
  const whole = abs / r.den, fr = { num: abs % r.den, den: r.den };
  const int = divisionRows(whole, base).map((x) => DIGITS[x.remainder]).reverse().join("");
  const f = fractionRows(fr, base, maxFrac);
  return { neg, int, frac: f.digits.map((x) => DIGITS[x]).join(""), repeatStart: f.repeatFrom, truncated: f.truncated, base };
}

/** Text of a numeral. style "paren": 0.0(1001). style "overline": each digit of the repeating block followed by U+0305. */
export function numeralText(n, base, style = "paren") {
  let frac = n.frac;
  if (n.repeatStart >= 0) {
    const head = frac.slice(0, n.repeatStart), block = frac.slice(n.repeatStart);
    frac = style === "overline" ? head + [...block].map((c) => c + "̅").join("") : `${head}(${block})`;
  }
  return `${n.neg ? "-" : ""}${n.int}${frac ? "." + frac : ""}`;
}

/** The exact value of a numeral, with a repeating block summed as a geometric series. For a truncated numeral, the value of the digits shown. */
export function evalNumeral(n, base) {
  const b = BigInt(base);
  let num = 0n;
  for (const ch of n.int) num = num * b + BigInt(DIGITS.indexOf(ch));
  const pow = (k) => { let p = 1n; for (let i = 0; i < k; i++) p *= b; return p; };
  const head = n.repeatStart >= 0 ? n.frac.slice(0, n.repeatStart) : n.frac;
  let h = 0n;
  for (const ch of head) h = h * b + BigInt(DIGITS.indexOf(ch));
  let r = ratio(num * pow(head.length) + h, pow(head.length));
  if (n.repeatStart >= 0) {
    const block = n.frac.slice(n.repeatStart);
    let v = 0n;
    for (const ch of block) v = v * b + BigInt(DIGITS.indexOf(ch));
    // block / (b^L - 1) shifted past the head
    const tail = ratio(v, (pow(block.length) - 1n) * pow(head.length));
    r = ratio(r.num * tail.den + tail.num * r.den, r.den * tail.den);
  }
  return n.neg ? { num: -r.num, den: r.den } : r;
}

/** A ratio as plain decimal text when it ends ("42.75"), else as a reduced fraction ("1/3"). */
export function showRational(r) {
  const { num, den } = ratio(r.num, r.den);
  let d = den;
  while (d % 2n === 0n) d /= 2n;
  while (d % 5n === 0n) d /= 5n;
  if (d !== 1n) return `${num}/${den}`;
  return numeralText(fromRational({ num, den }, 10, 400), 10);
}

/** Base as subscript digits: 16 -> "₁₆". */
export const sub = (base) => String(base).replace(/\d/g, (c) => String.fromCharCode(0x2080 + Number(c)));
/** Text with its base as a subscript: "2D" and 16 -> "2D₁₆". */
export const withBase = (text, base) => `${text}${sub(base)}`;
