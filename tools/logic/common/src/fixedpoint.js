// HF4.1: fixed-point (Qm.n) numbers: encode, decode, add, subtract, multiply, with the working shown. No DOM.
// Qm.n has m integer bits and n fraction bits, m + n bits in all. In a signed format (two's complement) the sign bit is one of
// the m integer bits, so Q1.15 is 16 bits and Q4.4 is 8 bits. An unsigned format is written UQm.n.
// Values are BigInt bit patterns; the stored integer ("raw") means raw / 2^n. All arithmetic is on raw integers, so it is exact.

import { MODE_NAMES, roundDiv, parseRational, ratToDecimal } from "./rounding.js";

export const MAX_WIDTH = 64;
const pow2 = (k) => 1n << BigInt(k);
const maskOf = (w) => pow2(w) - 1n;
const text = (raw, n) => ratToDecimal(raw, pow2(n)).text;

/** A format, or { error }. `signed`: two's complement with the sign bit counted in m. */
export function makeFormat(m, n, signed = true) {
  if (![m, n].every((x) => Number.isInteger(x) && x >= 0)) return { error: "The integer and fraction bit counts must be whole numbers, 0 or more." };
  if (signed && m < 1) return { error: "A signed format needs at least 1 integer bit, because the sign bit is counted in it." };
  const width = m + n;
  if (width < 1) return { error: "The format needs at least 1 bit." };
  if (width > MAX_WIDTH) return { error: `${width} bits is too many: this tool takes at most ${MAX_WIDTH}.` };
  return { m, n, signed: !!signed, width, name: `${signed ? "" : "U"}Q${m}.${n}` };
}

/** The raw integer range, as numbers and as decimal text, and the size of one step. */
export function fxRange(fmt) {
  const minRaw = fmt.signed ? -pow2(fmt.width - 1) : 0n;
  const maxRaw = fmt.signed ? pow2(fmt.width - 1) - 1n : maskOf(fmt.width);
  return { minRaw, maxRaw, min: text(minRaw, fmt.n), max: text(maxRaw, fmt.n), resolution: text(1n, fmt.n) };
}

/** The raw integer a bit pattern stands for. */
export const rawOf = (fmt, pattern) => {
  const p = BigInt(pattern) & maskOf(fmt.width);
  return fmt.signed && p >= pow2(fmt.width - 1) ? p - pow2(fmt.width) : p;
};
/** The bit pattern of a raw integer (wraps if it does not fit). */
export const patternOf = (fmt, raw) => BigInt(raw) & maskOf(fmt.width);
const bitsOf = (fmt, pattern) => pattern.toString(2).padStart(fmt.width, "0");

const weightText = (exp) => (exp >= 0 ? pow2(exp).toString() : ratToDecimal(1n, pow2(-exp)).text);

/** Bit pattern to value. `terms` gives each bit's weight, for the "add up the weights" display. */
export function fxDecode(fmt, pattern) {
  const p = BigInt(pattern) & maskOf(fmt.width), bits = bitsOf(fmt, p), raw = rawOf(fmt, p);
  const terms = [...bits].map((b, i) => {
    const pos = fmt.width - 1 - i, negative = fmt.signed && i === 0;
    return { pos, bit: Number(b), weight: (negative ? "-" : "") + weightText(pos - fmt.n) };
  });
  const value = text(raw, fmt.n);
  const steps = [
    { label: `Split the ${fmt.width} bits at the binary point`, detail: `${bits.slice(0, fmt.m) || "(none)"} . ${bits.slice(fmt.m) || "(none)"}  (${fmt.m} integer, ${fmt.n} fraction)` },
    { label: fmt.signed ? "Read the bits as a two's complement integer" : "Read the bits as an unsigned integer", detail: `raw = ${raw}` },
    { label: `Divide by 2^${fmt.n}`, detail: `${raw} / ${pow2(fmt.n)} = ${value}` },
  ];
  return { bits, intBits: bits.slice(0, fmt.m), fracBits: bits.slice(fmt.m), raw, value, terms, steps };
}

const outOfRange = (fmt, shown, afterRounding) => {
  const r = fxRange(fmt);
  return { overflow: true, range: r, message: `${shown} does not fit in ${fmt.name}${afterRounding ? " once it is rounded" : ""}. The range is ${r.min} to ${r.max}.` };
};

/** Text (decimal, or a fraction such as 1/3) to the nearest value of the format. */
export function fxEncode(fmt, input, { rounding = "nearest-even" } = {}) {
  const p = parseRational(input);
  if (p.empty) return { empty: true };
  if (p.error) return { error: p.error };
  const shown = String(input).trim();
  const scaledNum = p.num << BigInt(fmt.n);
  const rd = roundDiv(scaledNum, p.den, rounding);
  const range = fxRange(fmt);
  const steps = [
    { label: `Multiply by 2^${fmt.n} (the format has ${fmt.n} fraction ${fmt.n === 1 ? "bit" : "bits"})`, detail: `${shown} x ${pow2(fmt.n)} = ${ratToDecimal(scaledNum, p.den).text}` },
    rd.exact
      ? { label: "The product is a whole number, so nothing is rounded", detail: `raw = ${rd.value}` }
      : { label: `Round to a whole number: ${MODE_NAMES[rounding].toLowerCase()}`, detail: `between ${rd.floor} and ${rd.floor + 1n}; ${rd.cmpHalf < 0 ? "below the halfway point" : rd.cmpHalf > 0 ? "above the halfway point" : "exactly halfway"}; raw = ${rd.value}` },
  ];
  if (rd.value < range.minRaw || rd.value > range.maxRaw) {
    return { ...outOfRange(fmt, shown, !rd.exact), steps: [...steps, { label: "Check the range", detail: `${rd.value} is outside ${range.minRaw} to ${range.maxRaw}` }] };
  }
  const pattern = patternOf(fmt, rd.value), bits = bitsOf(fmt, pattern);
  const value = text(rd.value, fmt.n);
  const error = ratToDecimal(rd.value * p.den - scaledNum, pow2(fmt.n) * p.den).text;
  steps.push({ label: "Check the range", detail: `${rd.value} is inside ${range.minRaw} to ${range.maxRaw}` });
  steps.push({ label: fmt.signed && rd.value < 0n ? "Write the raw integer in two's complement" : "Write the raw integer in binary", detail: `${bits.slice(0, fmt.m) || "(none)"} . ${bits.slice(fmt.m) || "(none)"}` });
  return { ok: true, format: fmt, pattern, bits, raw: rd.value, value, error, inexact: !rd.exact, rounding: rd, steps };
}

/** Wrap or clamp a raw result into the range; reports whether it was out of range. */
function settle(fmt, raw, overflowMode) {
  const { minRaw, maxRaw } = fxRange(fmt);
  const overflow = raw < minRaw || raw > maxRaw;
  const kept = !overflow ? raw : overflowMode === "saturate" ? (raw < minRaw ? minRaw : maxRaw) : rawOf(fmt, patternOf(fmt, raw));
  return { overflow, raw: kept, pattern: patternOf(fmt, kept) };
}

function describeOverflow(fmt, exactRaw, exactText, s, overflowMode) {
  const { min, max } = fxRange(fmt);
  return s.overflow
    ? { label: "The result does not fit: overflow", detail: `${exactText} is outside ${min} to ${max}; ${overflowMode === "saturate" ? `saturate to ${text(s.raw, fmt.n)}` : `wrap around to ${text(s.raw, fmt.n)}`}` }
    : { label: "Check the range", detail: `${exactText} is inside ${min} to ${max}` };
}

function addSub(fmt, a, b, sign, { overflow: overflowMode = "wrap" } = {}) {
  const ra = rawOf(fmt, a), rb = rawOf(fmt, b), sum = sign > 0 ? ra + rb : ra - rb, op = sign > 0 ? "+" : "-";
  const exact = text(sum, fmt.n), s = settle(fmt, sum, overflowMode);
  const steps = [
    { label: "Read both operands (same format, so the binary points already line up)", detail: `${text(ra, fmt.n)} (raw ${ra}) and ${text(rb, fmt.n)} (raw ${rb})` },
    { label: `${sign > 0 ? "Add" : "Subtract"} the raw integers`, detail: `${ra} ${op} ${rb} = ${sum}, which is ${exact}` },
    describeOverflow(fmt, sum, exact, s, overflowMode),
    { label: "Write the result in bits", detail: `${bitsOf(fmt, s.pattern)} = ${text(s.raw, fmt.n)}` },
  ];
  return { ok: true, format: fmt, pattern: s.pattern, bits: bitsOf(fmt, s.pattern), raw: s.raw, value: text(s.raw, fmt.n), exact, overflow: s.overflow, inexact: false, rounding: null, steps };
}

/** a + b, both bit patterns of `fmt`. { overflow: "wrap" (default) | "saturate" }. */
export const fxAdd = (fmt, a, b, opts) => addSub(fmt, a, b, 1, opts);
/** a - b. */
export const fxSub = (fmt, a, b, opts) => addSub(fmt, a, b, -1, opts);

/** a x b. The exact product has 2n fraction bits; dropping n of them is the rounding step. */
export function fxMul(fmt, a, b, { rounding = "nearest-even", overflow: overflowMode = "wrap" } = {}) {
  const ra = rawOf(fmt, a), rb = rawOf(fmt, b), productRaw = ra * rb;
  const exact = text(productRaw, 2 * fmt.n);
  const rd = roundDiv(productRaw, pow2(fmt.n), rounding);
  const w2 = 2 * fmt.width, productBits = (productRaw & maskOf(w2)).toString(2).padStart(w2, "0");
  const dropped = fmt.n ? productBits.slice(w2 - fmt.n) : "", kept = productBits.slice(0, w2 - fmt.n);
  const guard = dropped ? dropped[0] : "0", sticky = dropped.slice(1).includes("1") ? "1" : "0";
  const decision = rd.exact ? "exact" : rd.cmpHalf < 0 ? "below" : rd.cmpHalf > 0 ? "above" : "tie";
  const rec = { kept, dropped, guard, sticky, decision, roundedUp: rd.up, mode: rounding };
  const s = settle(fmt, rd.value, overflowMode);
  const productName = `${fmt.signed ? "" : "U"}Q${2 * fmt.m}.${2 * fmt.n}`;
  const steps = [
    { label: "Read both operands as raw integers", detail: `${text(ra, fmt.n)} is raw ${ra}; ${text(rb, fmt.n)} is raw ${rb}` },
    { label: `Multiply the raw integers: the product is ${productName}, with ${2 * fmt.n} fraction bits`, detail: `${ra} x ${rb} = ${productRaw}, which is ${exact}` },
    { label: `Drop ${fmt.n} fraction ${fmt.n === 1 ? "bit" : "bits"} to get back to ${fmt.name}`, detail: `${kept} | ${dropped || "(none)"}  (kept | dropped)` },
    rd.exact
      ? { label: "The dropped bits are all 0, so nothing is rounded", detail: `raw = ${rd.value}` }
      : { label: `Round: ${MODE_NAMES[rounding].toLowerCase()}`, detail: `dropped ${dropped}: guard ${guard}, sticky ${sticky}, ${decision === "tie" ? "exactly halfway" : decision === "above" ? "above halfway" : "below halfway"}; raw = ${rd.value}` },
    describeOverflow(fmt, rd.value, text(rd.value, fmt.n), s, overflowMode),
    { label: "Write the result in bits", detail: `${bitsOf(fmt, s.pattern)} = ${text(s.raw, fmt.n)}` },
  ];
  return {
    ok: true, format: fmt, pattern: s.pattern, bits: bitsOf(fmt, s.pattern), raw: s.raw, value: text(s.raw, fmt.n), exact,
    productRaw, productFormat: productName, productBits, overflow: s.overflow, inexact: !rd.exact, rounding: rec, steps,
  };
}
