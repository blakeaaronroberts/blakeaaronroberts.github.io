// N1.4: worked steps for Add and subtract: two whole numbers in any base 2 to 16, added column by column with carries.
// Subtraction is A + (B with every digit replaced by b-1 minus the digit) + 1 (in binary: invert and add 1). In base 2 the width is
// given, and the unsigned and two's-complement overflow flags are read from the carries. No DOM.
//
// addWorked({ a, b, base, width, op }) returns { mode, op, base, n, steps, answer: { lines }, check } or { error } or { empty }.
//   op is "add" or "sub". Entries are digits only (a prefix matching the base, "_" and spaces are accepted; no sign, no point).
//   base 2: both are patterns of `width` bits (n = width); other bases: n = the longer entry's digit count.
// A step is { key, params, layout, rows, result } as in worked/convert.js; layouts here: lines (rows are text lines, in mono)
// and columns (rows are the columns, the drawing's grid; `grid` names the rows). Overflow is found from the carries (the
// steps); the check recomputes the values with BigInt and compares each flag with the range test, a different path.

import { DIGITS, parseNumeral, withBase } from "../../../../shared/src/logic/positional.js";
import { rangeFor, checkWidth, MAX_WIDTH } from "../numbers.js";
import { FRAME, UI, ERRORS, TEXT, fill } from "../strings.js";

export const MAX_DIGITS = 64;
const step = (key, params, layout, rows, result, extra = {}) => ({ key, params, layout, rows, result, ...extra });
const big = (digits, base) => [...digits].reduce((v, ch) => v * BigInt(base) + BigInt(DIGITS.indexOf(ch)), 0n);

function entry(text, base, which) {
  const r = parseNumeral(text, base);
  if (r.empty) return { empty: true };
  if (r.error) return { error: r.error };
  if (r.neg || /^[\s_]*[-+]/.test(String(text))) return { error: fill(ERRORS.noSign, { which }) };
  if (r.frac !== "" || /\./.test(String(text))) return { error: fill(ERRORS.wholeOnly, { which }) };
  return { digits: r.int };
}

/** One line per column, from the right. */
function columnLines(cols, base) {
  return cols.map((c) => {
    const terms = [DIGITS[c.a], DIGITS[c.b]].concat(c.carryIn ? ["1"] : []);
    const rest = c.carryOut ? `${c.sum} = 1·${base} + ${c.digit}` : `${c.sum}`;
    return fill(TEXT.column, { i: c.i, terms: terms.join(" + "), rest, digit: DIGITS[c.digit], carry: c.carryOut });
  });
}

/** See the header. */
export function addWorked({ a, b, base, width, op = "add" }) {
  if (!Number.isInteger(base) || base < 2 || base > 16) return { error: ERRORS.baseRange };
  const A = entry(a, base, UI.firstNumber), B = entry(b, base, UI.secondNumber);
  if (A.empty || B.empty) return { empty: true };
  if (A.error) return { error: A.error };
  if (B.error) return { error: B.error };
  const sub = op === "sub", bin = base === 2;
  let n;
  if (bin) {
    const bad = checkWidth(width);
    if (bad) return { error: bad };
    n = width;
    for (const [d, w] of [[A.digits, ERRORS.firstTooWide], [B.digits, ERRORS.secondTooWide]]) {
      const len = d === "0" ? 1 : d.length;
      if (len > n) return { error: fill(w, { len, n }) };
    }
  } else {
    n = Math.max(A.digits.length, B.digits.length);
    if (n > MAX_DIGITS) return { error: fill(ERRORS.maxDigits, { max: MAX_DIGITS }) };
  }
  const ad = A.digits.padStart(n, "0"), bd = B.digits.padStart(n, "0");
  const bn = BigInt(base), top = base - 1;
  const steps = [];
  const m = DIGITS[top];
  // B as added: itself, or each digit replaced by (base - 1) minus the digit
  const bAdded = sub ? [...bd].map((ch) => DIGITS[top - DIGITS.indexOf(ch)]).join("") : bd;
  if (sub) {
    steps.push(step(bin ? "invertB" : "complementB", { m }, "lines", [`B = ${bd}  →  ${bAdded}`], `= ${bAdded}`));
  }
  // columns, right to left
  const cols = [];
  let c = sub ? 1 : 0;
  for (let i = 0; i < n; i++) {
    const da = DIGITS.indexOf(ad[n - 1 - i]), db = DIGITS.indexOf(bAdded[n - 1 - i]);
    const s = da + db + c, carryOut = s >= base ? 1 : 0;
    cols.push({ i, a: da, b: db, carryIn: c, sum: s, digit: s - carryOut * base, carryOut });
    c = carryOut;
  }
  const carryOut = c;
  const digits = cols.map((x) => DIGITS[x.digit]).reverse().join("");
  steps.push(step(sub ? "addInverted" : "addColumns", { b: base }, "lines", columnLines(cols, base), fill(TEXT.carryOut, { c: carryOut })));
  const sumText = bin ? digits : carryOut ? "1" + digits : digits.replace(/^0+(?=.)/, "");
  const opSign = sub ? "−" : "+";
  steps.push(step("columnGrid", {}, "columns", cols, bin || sub ? fill(TEXT.withCarry, { sum: `${ad} ${opSign} ${bd} = ${digits}`, c: carryOut }) : `${A.digits} + ${B.digits} = ${sumText}`,
    { grid: { sub, bin, base, aText: ad, bText: bd, bRow: sub ? (bin ? TEXT.invertedB : fill(TEXT.complementedB, { m })) : "B" } }));

  // values by BigInt (the check path)
  const av = big(ad, base), bv = big(bd, base), pn = bn ** BigInt(n);
  const wantDigits = ((sub ? av - bv : av + bv) % pn + pn) % pn;
  const digitsOk = big(digits, base) === wantDigits;
  const lines = [];
  let ok = digitsOk, checkText;

  if (sub) {
    const fitsU = av >= bv;
    steps.push(step("borrow", { c: carryOut }, "lines", [], carryOut === 1 ? TEXT.noBorrow : TEXT.hasBorrow));
    ok = ok && (carryOut === 1) === fitsU;
    if (!bin) lines.push({ label: TEXT.difference, text: withBase(digits, base) });
    if (!bin) {
      checkText = fitsU ? `${av} − ${bv} = ${av - bv}` : fill(TEXT.wrapped, { a: av, b: bv, d: av - bv, base, n, m: bv - av, want: wantDigits });
      lines.push({ label: TEXT.borrow, text: fitsU ? fill(TEXT.borrowNo, { a: av, b: bv, d: av - bv }) : fill(TEXT.borrowYes, { a: av, b: bv }), flag: !fitsU });
    }
  } else if (!bin) {
    const total = av + bv;
    ok = ok && big(sumText, base) === total;
    checkText = `${av} + ${bv} = ${total}`;
    lines.push({ label: TEXT.sum, text: withBase(sumText, base) });
  }

  if (bin) {
    // two's-complement reading of an n-bit pattern
    const half = 1n << BigInt(n - 1);
    const sv = (v) => (v >= half ? v - (1n << BigInt(n)) : v);
    const sa = sv(av), sb = sv(bv), sres = sub ? sa - sb : sa + sb, ures = sub ? av - bv : av + bv;
    const r = rangeFor(n, "twos"), u = rangeFor(n, "unsigned");
    const uOut = sub ? carryOut === 0 : carryOut === 1;
    const into = cols[n - 1].carryIn, out = carryOut, tOut = into !== out;
    const uFits = ures >= u.min && ures <= u.max, tFits = sres >= r.min && sres <= r.max;
    ok = ok && uOut === !uFits && tOut === !tFits;
    if (!sub) {
      steps.push(step("unsignedOverflow", { n }, "lines", [], uOut ? TEXT.unsignedOver : TEXT.unsignedFits));
    }
    steps.push(step("twosFlag", {}, "lines", [fill(TEXT.carryIn, { c: into }), fill(TEXT.carryOff, { c: out })], tOut ? TEXT.twosOver : TEXT.twosFits));
    const sg = sub ? "−" : "+";
    const uLine = `${av} ${sg} ${bv} = ${ures}`, tLine = `${sa} ${sg} ${sb} = ${sres}`;
    steps.push(step("checkValue", {}, "lines", [fill(TEXT.unsignedRange, { line: uLine, min: u.min, max: u.max, fit: uFits ? TEXT.fits : TEXT.doesNotFit }), fill(TEXT.twosRange, { line: tLine, min: r.min, max: r.max, fit: tFits ? TEXT.fits : TEXT.doesNotFit })], fill(TEXT.flagsAgree, { answer: ok ? FRAME.yes : FRAME.no })));
    lines.push({ label: sub ? TEXT.difference : TEXT.sum, text: fill(TEXT.withCarry, { sum: digits, c: carryOut }) });
    lines.push({ label: TEXT.unsigned, text: `${uLine}: ${uFits ? TEXT.fits : fill(FRAME.addOverflow, { n })}`, flag: !uFits });
    lines.push({ label: TEXT.twos, text: `${tLine}: ${tFits ? TEXT.fits : fill(FRAME.addOverflow, { n })}`, flag: !tFits });
    checkText = `${uLine}; ${tLine}`;
    return { mode: "binary", op, base, n, steps, digits, sumText, carryOut, flags: { unsigned: uOut, twos: tOut }, values: { unsigned: ures, twos: sres }, answer: { lines }, check: { ok, text: checkText } };
  }
  steps.push(step("checkValue", {}, "lines", [checkText], ok ? TEXT.digitsAgree : TEXT.digitsDisagree));
  return { mode: "columns", op, base, n, steps, digits, sumText, carryOut, answer: { lines }, check: { ok, text: checkText } };
}
