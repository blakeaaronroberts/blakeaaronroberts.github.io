// N1.5: worked steps for BCD (binary-coded decimal): each decimal digit is written as 4 bits. Three modes, no DOM:
//   encode  decimal digits -> BCD (and the plain binary of the same number, to show they differ)
//   decode  BCD bits -> decimal; a group of 4 bits from 1010 to 1111 is not a BCD digit and is refused
//   add     two decimal numbers, digit by digit as 4-bit binary with the carry; a sum above 1001 (9) is corrected by adding 0110
//
// bcdWorked({ mode, a, b }) returns { mode, steps, answer: { lines }, check } or { error } or { empty }, plus mode fields:
//   encode: { bcd, plain }   decode: { value }   add: { sum, bcd }   (bcd is written without leading 0 digits)
// A step is { key, params, layout, rows, result } as in worked/convert.js. Layouts here: nibbles (rows { digit, bits }),
// bcdcols (rows, from the right: { i, a, b, carryIn, raw, fix, fixed, digit, carryOut }, all bits as text) and lines.
// The check does not reuse the steps: encode and decode read the groups back with parseInt in base 2; add compares the digits
// with BigInt addition.

import { UI, ERRORS, TEXT, fill } from "../strings.js";

export const MAX_DIGITS = 32;
const step = (key, params, layout, rows, result) => ({ key, params, layout, rows, result });
const nib = (d) => d.toString(2).padStart(4, "0");
const bits5 = (v) => v.toString(2).padStart(5, "0");
const spaced = (digits) => [...digits].map((c) => nib(Number(c))).join(" ");
const strip = (d) => d.replace(/^0+(?=.)/, "");

function decimal(text, which) {
  const t = String(text ?? "").replace(/[\s_]/g, "");
  if (t === "") return { empty: true };
  if (!/^\d+$/.test(t)) return { error: fill(ERRORS.decimalOnly, { which }) };
  if (t.length > MAX_DIGITS) return { error: fill(ERRORS.maxDigits, { max: MAX_DIGITS }) };
  return { digits: t };
}

const nibbleRows = (digits) => [...digits].map((c) => ({ digit: c, bits: nib(Number(c)) }));

function encode(a) {
  const A = decimal(a, UI.bcdNumber);
  if (A.empty) return { empty: true };
  if (A.error) return { error: A.error };
  const d = A.digits, bcd = spaced(d), plain = BigInt(d).toString(2);
  const rows = nibbleRows(d);
  const back = rows.map((r) => parseInt(r.bits, 2)).join("");
  const ok = back === d && rows.every((r) => parseInt(r.bits, 2) <= 9);
  const steps = [
    step("bcdEncode", { name: TEXT.theNumber }, "nibbles", rows, bcd),
    step("bcdPlain", {}, "lines", [fill(TEXT.plainBinary, { d: strip(d), plain: plain.replace(/(?=(\d{4})+$)/g, " ").trim() })], fill(TEXT.bcdBits, { bcd: rows.length * 4, plain: plain.length })),
    step("checkValue", {}, "lines", [fill(TEXT.readGroups, { back })], ok ? TEXT.digitsAgree : TEXT.digitsDisagree),
  ];
  const lines = [{ label: TEXT.bcd, text: `${d} = ${bcd}` }, { label: TEXT.plainBinaryLabel, text: `${strip(d)} = ${plain.replace(/(?=(\d{4})+$)/g, " ").trim()}` }];
  return { mode: "encode", steps, bcd, plain, answer: { lines }, check: { ok, text: fill(TEXT.readsBack, { bcd, back }) } };
}

function decode(a) {
  const raw = String(a ?? "").replace(/[\s_]/g, "");
  if (raw === "") return { empty: true };
  if (!/^[01]+$/.test(raw)) return { error: ERRORS.bitsOnly };
  if (raw.length > MAX_DIGITS * 4) return { error: fill(ERRORS.maxDigitsBits, { max: MAX_DIGITS, bits: MAX_DIGITS * 4 }) };
  const padded = raw.padStart(Math.ceil(raw.length / 4) * 4, "0");
  const groups = padded.match(/.{4}/g);
  for (const g of groups) {
    const v = parseInt(g, 2);
    if (v > 9) return { error: fill(ERRORS.notBcd, { g, v }) };
  }
  const digits = groups.map((g) => String(parseInt(g, 2))).join("");
  const value = strip(digits), steps = [];
  if (padded.length !== raw.length) steps.push(step("bcdPad", { k: padded.length - raw.length }, "lines", [`${raw} → ${padded}`], fill(TEXT.bitCount, { n: padded.length })));
  steps.push(step("bcdGroup", {}, "lines", [groups.join(" ")], fill(TEXT.groupCount[groups.length === 1 ? "one" : "other"], { n: groups.length })));
  steps.push(step("bcdRead", {}, "nibbles", groups.map((g) => ({ digit: String(parseInt(g, 2)), bits: g })), value));
  const again = spaced(digits), ok = again === groups.join(" ");
  steps.push(step("checkValue", {}, "lines", [fill(TEXT.writeDigits, { value, bits: spaced(value) })], ok ? TEXT.groupsAgree : TEXT.groupsDisagree));
  return { mode: "decode", steps, value, answer: { lines: [{ label: TEXT.decimal, text: `${groups.join(" ")} = ${value}` }] }, check: { ok, text: `${value} = ${spaced(value)}` } };
}

function add(a, b) {
  const A = decimal(a, UI.firstNumber), B = decimal(b, UI.secondNumber);
  if (A.empty || B.empty) return { empty: true };
  if (A.error) return { error: A.error };
  if (B.error) return { error: B.error };
  const n = Math.max(A.digits.length, B.digits.length);
  const ad = A.digits.padStart(n, "0"), bd = B.digits.padStart(n, "0");
  const cols = [];
  let carry = 0;
  for (let i = 0; i < n; i++) {
    const da = Number(ad[n - 1 - i]), db = Number(bd[n - 1 - i]);
    const raw = da + db + carry, fix = raw > 9, fixed = fix ? raw + 6 : raw;
    cols.push({ i, a: nib(da), b: nib(db), carryIn: carry, raw: bits5(raw), fix, fixed: bits5(fixed), digit: nib(fixed & 15), carryOut: fixed >> 4 });
    carry = fixed >> 4;
  }
  const digitList = cols.map((c) => parseInt(c.digit, 2)).reverse();
  const all = (carry ? [1] : []).concat(digitList).join("");
  const bcdFull = (carry ? ["0001"] : []).concat(cols.map((c) => c.digit).reverse()).join(" ");
  const sum = strip(all), bcd = spaced(sum);
  const fixes = cols.filter((c) => c.fix).length;
  const steps = [
    step("bcdEncode", { name: "A" }, "nibbles", nibbleRows(ad), spaced(ad)),
    step("bcdEncode", { name: "B" }, "nibbles", nibbleRows(bd), spaced(bd)),
    step("bcdAdd", {}, "bcdcols", cols, fixes ? fill(TEXT.corrected[fixes === 1 ? "one" : "other"], { n: fixes }) : TEXT.noneCorrected),
    step("bcdJoin", {}, "lines", [bcdFull], `${bcdFull} = ${sum}`),
  ];
  const total = BigInt(ad) + BigInt(bd);
  const digitsOk = digitList.every((d) => d <= 9);
  const ok = digitsOk && BigInt(all) === total && strip(all) === total.toString();
  steps.push(step("checkValue", {}, "lines", [`${BigInt(ad)} + ${BigInt(bd)} = ${total}`], ok ? TEXT.digitsAgree : TEXT.digitsDisagree));
  const lines = [{ label: TEXT.sum, text: `${strip(ad)} + ${strip(bd)} = ${sum}` }, { label: TEXT.bcd, text: `${spaced(ad)} + ${spaced(bd)} = ${bcdFull}` }];
  return { mode: "add", steps, sum, bcd, answer: { lines }, check: { ok, text: `${BigInt(ad)} + ${BigInt(bd)} = ${total}` } };
}

/** See the header. */
export function bcdWorked({ mode = "encode", a, b } = {}) {
  if (mode === "decode") return decode(a);
  if (mode === "add") return add(a, b);
  return encode(a);
}
