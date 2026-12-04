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

export const MAX_DIGITS = 32;
const step = (key, params, layout, rows, result) => ({ key, params, layout, rows, result });
const nib = (d) => d.toString(2).padStart(4, "0");
const bits5 = (v) => v.toString(2).padStart(5, "0");
const spaced = (digits) => [...digits].map((c) => nib(Number(c))).join(" ");
const strip = (d) => d.replace(/^0+(?=.)/, "");

function decimal(text, which) {
  const t = String(text ?? "").replace(/[\s_]/g, "");
  if (t === "") return { empty: true };
  if (!/^\d+$/.test(t)) return { error: `${which}: type decimal digits only (0 to 9).` };
  if (t.length > MAX_DIGITS) return { error: `Use at most ${MAX_DIGITS} digits.` };
  return { digits: t };
}

const nibbleRows = (digits) => [...digits].map((c) => ({ digit: c, bits: nib(Number(c)) }));

function encode(a) {
  const A = decimal(a, "Number");
  if (A.empty) return { empty: true };
  if (A.error) return { error: A.error };
  const d = A.digits, bcd = spaced(d), plain = BigInt(d).toString(2);
  const rows = nibbleRows(d);
  const back = rows.map((r) => parseInt(r.bits, 2)).join("");
  const ok = back === d && rows.every((r) => parseInt(r.bits, 2) <= 9);
  const steps = [
    step("bcdEncode", { name: "the number" }, "nibbles", rows, bcd),
    step("bcdPlain", {}, "lines", [`${strip(d)} in plain binary = ${plain.replace(/(?=(\d{4})+$)/g, " ").trim()}`], `BCD has ${rows.length * 4} bits; plain binary has ${plain.length}`),
    step("checkValue", {}, "lines", [`read each group as a digit: ${back}`], ok ? "the digits agree" : "the digits do not agree"),
  ];
  const lines = [{ label: "BCD", text: `${d} = ${bcd}` }, { label: "Plain binary", text: `${strip(d)} = ${plain.replace(/(?=(\d{4})+$)/g, " ").trim()}` }];
  return { mode: "encode", steps, bcd, plain, answer: { lines }, check: { ok, text: `${bcd} reads back as ${back}` } };
}

function decode(a) {
  const raw = String(a ?? "").replace(/[\s_]/g, "");
  if (raw === "") return { empty: true };
  if (!/^[01]+$/.test(raw)) return { error: "Type bits only (0 and 1)." };
  if (raw.length > MAX_DIGITS * 4) return { error: `Use at most ${MAX_DIGITS} digits (${MAX_DIGITS * 4} bits).` };
  const padded = raw.padStart(Math.ceil(raw.length / 4) * 4, "0");
  const groups = padded.match(/.{4}/g);
  for (const g of groups) {
    const v = parseInt(g, 2);
    if (v > 9) return { error: `${g} is not a BCD digit: it is ${v} in decimal. A BCD digit is 0000 to 1001.` };
  }
  const digits = groups.map((g) => String(parseInt(g, 2))).join("");
  const value = strip(digits), steps = [];
  if (padded.length !== raw.length) steps.push(step("bcdPad", { k: padded.length - raw.length }, "lines", [`${raw} → ${padded}`], `${padded.length} bits`));
  steps.push(step("bcdGroup", {}, "lines", [groups.join(" ")], `${groups.length} group${groups.length === 1 ? "" : "s"} of 4 bits`));
  steps.push(step("bcdRead", {}, "nibbles", groups.map((g) => ({ digit: String(parseInt(g, 2)), bits: g })), value));
  const again = spaced(digits), ok = again === groups.join(" ");
  steps.push(step("checkValue", {}, "lines", [`write each digit of ${value} as 4 bits: ${spaced(value)}`], ok ? "the groups agree (leading zero groups aside)" : "the groups do not agree"));
  return { mode: "decode", steps, value, answer: { lines: [{ label: "Decimal", text: `${groups.join(" ")} = ${value}` }] }, check: { ok, text: `${value} = ${spaced(value)}` } };
}

function add(a, b) {
  const A = decimal(a, "First number"), B = decimal(b, "Second number");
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
    step("bcdAdd", {}, "bcdcols", cols, fixes ? `${fixes} digit${fixes === 1 ? "" : "s"} corrected` : "no digit needed correcting"),
    step("bcdJoin", {}, "lines", [bcdFull], `${bcdFull} = ${sum}`),
  ];
  const total = BigInt(ad) + BigInt(bd);
  const digitsOk = digitList.every((d) => d <= 9);
  const ok = digitsOk && BigInt(all) === total && strip(all) === total.toString();
  steps.push(step("checkValue", {}, "lines", [`${BigInt(ad)} + ${BigInt(bd)} = ${total}`], ok ? "the digits agree" : "the digits do not agree"));
  const lines = [{ label: "Sum", text: `${strip(ad)} + ${strip(bd)} = ${sum}` }, { label: "BCD", text: `${spaced(ad)} + ${spaced(bd)} = ${bcdFull}` }];
  return { mode: "add", steps, sum, bcd, answer: { lines }, check: { ok, text: `${BigInt(ad)} + ${BigInt(bd)} = ${total}` } };
}

/** See the header. */
export function bcdWorked({ mode = "encode", a, b } = {}) {
  if (mode === "decode") return decode(a);
  if (mode === "add") return add(a, b);
  return encode(a);
}
