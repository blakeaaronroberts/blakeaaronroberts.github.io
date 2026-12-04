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
import { FRAME, fill } from "../strings.js";

export const MAX_DIGITS = 64;
const step = (key, params, layout, rows, result, extra = {}) => ({ key, params, layout, rows, result, ...extra });
const big = (digits, base) => [...digits].reduce((v, ch) => v * BigInt(base) + BigInt(DIGITS.indexOf(ch)), 0n);

function entry(text, base, which) {
  const r = parseNumeral(text, base);
  if (r.empty) return { empty: true };
  if (r.error) return { error: r.error };
  if (r.neg || /^[\s_]*[-+]/.test(String(text))) return { error: `${which}: a sign is not used here. Type the digits only.` };
  if (r.frac !== "" || /\./.test(String(text))) return { error: `${which}: only whole numbers are added here.` };
  return { digits: r.int };
}

/** One line per column, from the right. */
function columnLines(cols, base) {
  return cols.map((c) => {
    const terms = [DIGITS[c.a], DIGITS[c.b]].concat(c.carryIn ? ["1"] : []);
    const rest = c.carryOut ? `${c.sum} = 1·${base} + ${c.digit}` : `${c.sum}`;
    return `column ${c.i}: ${terms.join(" + ")} = ${rest}: write ${DIGITS[c.digit]}, carry ${c.carryOut}`;
  });
}

/** See the header. */
export function addWorked({ a, b, base, width, op = "add" }) {
  if (!Number.isInteger(base) || base < 2 || base > 16) return { error: "A base must be a whole number from 2 to 16." };
  const A = entry(a, base, "First number"), B = entry(b, base, "Second number");
  if (A.empty || B.empty) return { empty: true };
  if (A.error) return { error: A.error };
  if (B.error) return { error: B.error };
  const sub = op === "sub", bin = base === 2;
  let n;
  if (bin) {
    const bad = checkWidth(width);
    if (bad) return { error: bad };
    n = width;
    for (const [d, w] of [[A.digits, "First"], [B.digits, "Second"]]) {
      const len = d === "0" ? 1 : d.length;
      if (len > n) return { error: `${w} number needs ${len} bits, but the width is ${n}.` };
    }
  } else {
    n = Math.max(A.digits.length, B.digits.length);
    if (n > MAX_DIGITS) return { error: `Use at most ${MAX_DIGITS} digits.` };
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
  steps.push(step(sub ? "addInverted" : "addColumns", { b: base }, "lines", columnLines(cols, base), `carry out ${carryOut}`));
  const sumText = bin ? digits : carryOut ? "1" + digits : digits.replace(/^0+(?=.)/, "");
  const opSign = sub ? "−" : "+";
  steps.push(step("columnGrid", {}, "columns", cols, bin ? `${ad} ${opSign} ${bd} = ${digits}, carry out ${carryOut}` : (sub ? `${ad} ${opSign} ${bd} = ${digits}, carry out ${carryOut}` : `${A.digits} + ${B.digits} = ${sumText}`),
    { grid: { sub, bin, base, aText: ad, bText: bd, bRow: sub ? (bin ? "Inverted B" : `${m} − B digits`) : "B" } }));

  // values by BigInt (the check path)
  const av = big(ad, base), bv = big(bd, base), pn = bn ** BigInt(n);
  const wantDigits = ((sub ? av - bv : av + bv) % pn + pn) % pn;
  const digitsOk = big(digits, base) === wantDigits;
  const lines = [];
  let ok = digitsOk, checkText;

  if (sub) {
    const fitsU = av >= bv;
    steps.push(step("borrow", { c: carryOut }, "lines", [], carryOut === 1 ? "A is not less than B, so there is no borrow and the answer is not negative" : "A is less than B: there is a borrow, so the answer is negative"));
    ok = ok && (carryOut === 1) === fitsU;
    if (!bin) lines.push({ label: "Difference", text: withBase(digits, base) });
    if (!bin) {
      checkText = `${av} − ${bv} = ${av - bv}` + (fitsU ? "" : ` (the digits are ${base}^${n} − ${bv - av} = ${wantDigits})`);
      lines.push({ label: "Borrow", text: fitsU ? `no, ${av} − ${bv} = ${av - bv}` : `yes, ${av} − ${bv} is negative`, flag: !fitsU });
    }
  } else if (!bin) {
    const total = av + bv;
    ok = ok && big(sumText, base) === total;
    checkText = `${av} + ${bv} = ${total}`;
    lines.push({ label: "Sum", text: withBase(sumText, base) });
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
      steps.push(step("unsignedOverflow", { n }, "lines", [], uOut ? "carry out 1: the sum does not fit, so unsigned overflow" : "carry out 0: the sum fits, so no unsigned overflow"));
    }
    steps.push(step("twosFlag", {}, "lines", [`carry into the sign column: ${into}`, `carry out of the sign column: ${out}`], tOut ? "different, so two's-complement overflow" : "the same, so no two's-complement overflow"));
    const sg = sub ? "−" : "+";
    const uLine = `${av} ${sg} ${bv} = ${ures}`, tLine = `${sa} ${sg} ${sb} = ${sres}`;
    steps.push(step("checkValue", {}, "lines", [`unsigned: ${uLine}, range ${u.min} to ${u.max}: ${uFits ? "fits" : "does not fit"}`, `two's complement: ${tLine}, range ${r.min} to ${r.max}: ${tFits ? "fits" : "does not fit"}`], `the flags agree with the range test: ${ok ? "yes" : "no"}`));
    lines.push({ label: sub ? "Difference" : "Sum", text: `${digits}, carry out ${carryOut}` });
    lines.push({ label: "Unsigned", text: `${uLine}: ${uFits ? "fits" : fill(FRAME.addOverflow, { n })}`, flag: !uFits });
    lines.push({ label: "Two's complement", text: `${tLine}: ${tFits ? "fits" : fill(FRAME.addOverflow, { n })}`, flag: !tFits });
    checkText = `${uLine}; ${tLine}`;
    return { mode: "binary", op, base, n, steps, digits, sumText, carryOut, flags: { unsigned: uOut, twos: tOut }, values: { unsigned: ures, twos: sres }, answer: { lines }, check: { ok, text: checkText } };
  }
  steps.push(step("checkValue", {}, "lines", [checkText], ok ? "the digits agree" : "the digits do not agree"));
  return { mode: "columns", op, base, n, steps, digits, sumText, carryOut, answer: { lines }, check: { ok, text: checkText } };
}
