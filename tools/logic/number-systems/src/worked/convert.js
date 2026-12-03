// N1.1: worked steps for converting a number between bases 2 and 16. No DOM.
//
// convertWorked(text, from, to) returns { answer: { numeral, text, overline }, neg, steps, check } or { error } or { empty }.
// A step is { key, params, layout, rows, result }: `key` names a string in ../strings.js, `params` fill its slots, `rows` are the
// working as data, `result` is a short text (numbers only, with the base as a subscript). Every number in a row or result comes
// from the arithmetic in shared/logic/positional.js; nothing is typed in. Steps work on the size of the number; the sign is on
// the answer. The check reads the answer's digits back as an exact value by a different path from the steps.
//
//   both bases powers of 2  ->  groups of bits: split each digit, pad, group
//   otherwise               ->  digits times place values to decimal (skipped from base 10), then the division ladder for the
//                               whole part and the multiplication ladder for the fraction (skipped to base 10)

import { DIGITS, DEFAULT_MAX_FRAC, parseNumeral, toRational, divisionRows, fractionRows, fromRational, numeralText, evalNumeral, showRational, withBase, ratio } from "../../../../shared/src/logic/positional.js";

const POW2 = { 2: 1, 4: 2, 8: 3, 16: 4 };
const bpow = (b, e) => { let p = 1n; for (let i = 0; i < e; i++) p *= BigInt(b); return p; };
const ratText = (num, den) => showRational({ num, den });
const trimBin = (int, frac) => ({ int: int.replace(/^0+(?=.)/, "") || "0", frac: frac.replace(/0+$/, "") });

function answerOf(numeral, base) {
  return { numeral, text: numeralText(numeral, base), overline: numeralText(numeral, base, "overline") };
}

function checkOf(numeral, base, source) {
  const back = evalNumeral({ ...numeral, neg: false }, base);
  const s = { num: source.num < 0n ? -source.num : source.num, den: source.den };
  const diff = ratio(s.num * back.den - back.num * s.den, s.den * back.den);   // source - answer, in magnitude
  const exact = !numeral.truncated;
  const unit = ratio(1n, bpow(base, numeral.frac.length));
  const ok = exact ? diff.num === 0n : diff.num >= 0n && diff.num * unit.den < unit.num * diff.den;
  return { ok, exact, text: (numeral.neg ? "-" : "") + showRational(back), value: back };
}

// ---- decimal route ----

function expansionSteps(parsed, from, endsHere) {
  const terms = [];
  const L = parsed.int.length;
  [...parsed.int].forEach((c, i) => terms.push({ c, exp: L - 1 - i }));
  [...parsed.frac].forEach((c, i) => terms.push({ c, exp: -(i + 1) }));
  const rows = terms.map(({ c, exp }) => {
    const value = DIGITS.indexOf(c);
    const num = exp >= 0 ? BigInt(value) * bpow(from, exp) : BigInt(value), den = exp >= 0 ? 1n : bpow(from, -exp);
    return { digit: c, value, base: from, exp, term: ratText(num, den), n: num, d: den };
  });
  const total = toRational({ ...parsed, neg: false }, from);
  const dec = fromRational(total, 10, DEFAULT_MAX_FRAC);
  const decText = numeralText(dec, 10);
  const fracText = showRational(total);
  const sumText = fracText === decText ? decText : `${fracText} = ${decText}`;
  const out = [
    { key: "expand", params: { base: from }, layout: "expansion", rows, result: rows.map((r) => r.term).join(" + ") },
    { key: "sum", params: { base: from }, layout: "expansion", rows: rows.map((r) => ({ term: r.term })), result: withBase(sumText, 10) },
  ];
  // When decimal is the answer, a decimal that repeats or is cut is marked like any other fraction.
  if (endsHere && dec.repeatStart >= 0) out.push({ key: "repeats", params: { k: dec.repeatStart + 1 }, layout: "expansion", rows: [], result: withBase(decText, 10) });
  else if (endsHere && dec.truncated) out.push({ key: "stopped", params: { k: dec.frac.length }, layout: "expansion", rows: [], result: withBase(decText, 10) });
  return out;
}

function ladderSteps(whole, to) {
  const rows = divisionRows(whole, to).map((r) => ({ ...r, divisor: to, digit: DIGITS[r.remainder] }));
  const digits = rows.map((r) => r.digit).reverse().join("");
  return [
    { key: "divide", params: { b: to }, layout: "ladder", rows, result: rows.map((r) => r.digit).join(", ") },
    { key: "readUp", params: { b: to }, layout: "ladder", rows: [], result: withBase(digits, to) },
  ];
}

function multiplySteps(frac, to, maxFrac) {
  const f = fractionRows(frac, to, maxFrac);
  const rows = f.rows.map((r) => ({ ...r, before: ratText(r.n, r.d), product: ratText(r.product, r.d), factor: to }));
  const text = "0." + numeralFrac(f);
  const steps = [
    { key: "multiply", params: { b: to }, layout: "multiply", rows, result: f.digits.map((d) => DIGITS[d]).join(", ") },
    { key: "readDown", params: { b: to }, layout: "multiply", rows: [], result: withBase(text, to) },
  ];
  if (f.repeatFrom >= 0) steps.push({ key: "repeats", params: { k: f.repeatFrom + 1 }, layout: "multiply", rows: [], result: withBase(text, to) });
  else if (f.truncated) steps.push({ key: "stopped", params: { k: f.digits.length }, layout: "multiply", rows: [], result: withBase(text, to) });
  return steps;
}

function numeralFrac(f) {
  const s = f.digits.map((d) => DIGITS[d]).join("");
  return f.repeatFrom >= 0 ? `${s.slice(0, f.repeatFrom)}(${s.slice(f.repeatFrom)})` : s;
}

// ---- groups route ----

function splitSteps(parsed, from) {
  const k = POW2[from];
  const bitsOf = (c) => DIGITS.indexOf(c).toString(2).padStart(k, "0");
  const rows = [...[...parsed.int].map((c) => ({ part: "int", digit: c, bits: bitsOf(c) })), ...[...parsed.frac].map((c) => ({ part: "frac", digit: c, bits: bitsOf(c) }))];
  const int = rows.filter((r) => r.part === "int").map((r) => r.bits).join(""), frac = rows.filter((r) => r.part === "frac").map((r) => r.bits).join("");
  const t = trimBin(int, frac);
  return { steps: [{ key: "split", params: { k }, layout: "groups", rows, result: withBase(t.frac ? `${t.int}.${t.frac}` : t.int, 2) }], int: t.int, frac: t.frac };
}

function groupSteps(int, frac, to) {
  const k = POW2[to];
  const intPad = (k - (int.length % k)) % k, fracPad = (k - (frac.length % k)) % k;
  const pi = "0".repeat(intPad) + int, pf = frac + "0".repeat(fracPad);
  const steps = [];
  if (intPad + fracPad > 0) steps.push({ key: "pad", params: { intPad, fracPad }, layout: "groups", rows: [], result: withBase(pf ? `${pi}.${pf}` : pi, 2) });
  const rows = [];
  for (let i = 0; i < pi.length; i += k) rows.push({ part: "int", bits: pi.slice(i, i + k), digit: DIGITS[parseInt(pi.slice(i, i + k), 2)] });
  for (let i = 0; i < pf.length; i += k) rows.push({ part: "frac", bits: pf.slice(i, i + k), digit: DIGITS[parseInt(pf.slice(i, i + k), 2)] });
  const di = rows.filter((r) => r.part === "int").map((r) => r.digit).join("").replace(/^0+(?=.)/, "") || "0";
  const df = rows.filter((r) => r.part === "frac").map((r) => r.digit).join("").replace(/0+$/, "");
  steps.push({ key: "group", params: { k }, layout: "groups", rows, result: withBase(df ? `${di}.${df}` : di, to) });
  return { steps, int: di, frac: df };
}

// ---- entry ----

/** Convert `text` written in base `from` to base `to` (2 to 16), with the worked steps. `maxFrac` is the digit stop for a fraction. */
export function convertWorked(text, from, to, maxFrac = DEFAULT_MAX_FRAC) {
  for (const b of [from, to]) if (!Number.isInteger(b) || b < 2 || b > 16) return { error: "A base must be a whole number from 2 to 16." };
  const parsed = parseNumeral(text, from);
  if (parsed.empty || parsed.error) return parsed;
  const value = toRational(parsed, from), neg = parsed.neg;
  const mag = { num: neg ? -value.num : value.num, den: value.den };
  let steps = [], numeral;

  if (from === to) {
    numeral = { neg, int: parsed.int, frac: parsed.frac, repeatStart: -1, truncated: false, base: to };
  } else if (POW2[from] && POW2[to]) {
    let int = parsed.int, frac = parsed.frac;
    if (from !== 2) { const s = splitSteps(parsed, from); steps.push(...s.steps); int = s.int; frac = s.frac; }
    if (to === 2) { const t = trimBin(int, frac); int = t.int; frac = t.frac; numeral = { neg, int, frac, repeatStart: -1, truncated: false, base: 2 }; }
    else { const g = groupSteps(int, frac, to); steps.push(...g.steps); numeral = { neg, int: g.int, frac: g.frac, repeatStart: -1, truncated: false, base: to }; }
  } else {
    if (from !== 10) steps.push(...expansionSteps(parsed, from, to === 10));
    if (to !== 10) {
      const whole = mag.num / mag.den, fr = { num: mag.num % mag.den, den: mag.den };
      if (whole > 0n || fr.num === 0n) steps.push(...ladderSteps(whole, to));
      if (fr.num !== 0n) steps.push(...multiplySteps(fr, to, maxFrac));
    }
    numeral = { ...fromRational(value, to, maxFrac), base: to };
  }
  return { neg, from, to, answer: answerOf(numeral, to), steps, check: checkOf(numeral, to, value) };
}
