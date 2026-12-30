// HF4.1: IEEE 754 binary16 (half), binary32 (single) and binary64 (double): decode, encode, bit fields, add, subtract, multiply,
// with the rounding shown (kept bits, guard, sticky) and the five exception flags that apply here. No DOM.
// Patterns are BigInt. A finite value is (-1)^sign x mant x 2^exp2 with mant a BigInt, so every step is exact until the one
// rounding, which is done once, on an exact ratio (rounding.js). Nothing here passes through a JavaScript number except `value`,
// which is for display and for the tests.
//
// Flags: inexact (the result was rounded), overflow (too large for the format), underflow (a tiny result that was rounded; tiny
// is judged before rounding, as the IEEE 754 text allows), invalid (infinity minus infinity, zero times infinity, a signalling
// NaN as an operand). The default NaN is the positive quiet NaN with an empty payload.

import { MODE_NAMES, roundDiv, parseRational, ratToDecimal, dyadicToDecimal } from "./rounding.js";

const mk = (name, e, f) => ({ name, e, f, width: 1 + e + f, bias: (1 << (e - 1)) - 1, emin: 2 - (1 << (e - 1)), emax: (1 << (e - 1)) - 1 });
/** Exponent and fraction widths of the IEEE 754 formats offered. */
export const FORMATS = { half: mk("half", 5, 10), single: mk("single", 8, 23), double: mk("double", 11, 52) };

/** Least and greatest width of a custom format's exponent (e) and fraction (f). */
export const CUSTOM_LIMITS = { e: [2, 15], f: [1, 112] };
/** A format with e exponent bits and f fraction bits, laid out and biased as IEEE 754 does, or { error }. */
export function makeFloatFormat(e, f) {
  const ok = (x, [lo, hi]) => Number.isInteger(x) && x >= lo && x <= hi;
  if (!ok(e, CUSTOM_LIMITS.e)) return { error: `The exponent bits must be a whole number from ${CUSTOM_LIMITS.e.join(" to ")}.` };
  if (!ok(f, CUSTOM_LIMITS.f)) return { error: `The fraction bits must be a whole number from ${CUSTOM_LIMITS.f.join(" to ")}.` };
  return mk("the custom format", e, f);
}

const big = (k) => BigInt(k);
const pow2 = (k) => 1n << big(k);
const bitLen = (x) => x.toString(2).length;
const expMask = (fmt) => pow2(fmt.e) - 1n;
const signBit = (fmt) => pow2(fmt.width - 1);
const pack = (fmt, sign, expField, frac) => (big(sign) << big(fmt.width - 1)) | (big(expField) << big(fmt.f)) | frac;
const infPattern = (fmt, sign) => pack(fmt, sign, expMask(fmt), 0n);
const nanPattern = (fmt) => pack(fmt, 0, expMask(fmt), pow2(fmt.f - 1));
const maxFinite = (fmt, sign) => pack(fmt, sign, expMask(fmt) - 1n, pow2(fmt.f) - 1n);
const hexOf = (p, fmt) => `0x${p.toString(16).toUpperCase().padStart(Math.ceil(fmt.width / 4), "0")}`;

/** The three fields of a pattern as bit strings: { sign, exponent, fraction }. */
export function fieldsOf(pattern, fmt) {
  const bits = (BigInt(pattern) & (pow2(fmt.width) - 1n)).toString(2).padStart(fmt.width, "0");
  return { sign: bits.slice(0, 1), exponent: bits.slice(1, 1 + fmt.e), fraction: bits.slice(1 + fmt.e) };
}

/** Read a bit pattern typed as hex (default; 0x optional) or binary (0b prefix). Returns { pattern } | { empty } | { error }. */
export function parseBits(text, fmt) {
  let s = String(text).replace(/[\s_]/g, "");
  if (s === "") return { empty: true };
  let base = 16;
  if (/^0[bB]/.test(s)) { base = 2; s = s.slice(2); } else if (/^0[xX]/.test(s)) s = s.slice(2);
  if (s === "") return { error: "No digits after the prefix." };
  const ok = base === 2 ? /^[01]+$/ : /^[0-9a-fA-F]+$/;
  if (!ok.test(s)) return { error: `"${s}" is not a ${base === 2 ? "binary" : "hexadecimal"} number.` };
  const value = BigInt((base === 2 ? "0b" : "0x") + s);
  if (value >= pow2(fmt.width)) return { error: `That needs more than ${fmt.width} bits, the width of ${fmt.name}.` };
  return { pattern: value };
}

/** Everything about a bit pattern. */
export function decode(pattern, fmt) {
  const p = BigInt(pattern) & (pow2(fmt.width) - 1n);
  const sign = Number(p >> big(fmt.width - 1)), expField = Number((p >> big(fmt.f)) & expMask(fmt)), frac = p & (pow2(fmt.f) - 1n);
  const fields = fieldsOf(p, fmt);
  const base = { pattern: p, bits: fields.sign + fields.exponent + fields.fraction, hex: hexOf(p, fmt), sign, expField, frac, fields, format: fmt };
  const allOnes = expField === Number(expMask(fmt));
  if (allOnes) {
    const nan = frac !== 0n;
    return { ...base, class: nan ? "nan" : "infinity", nan: nan ? (frac & pow2(fmt.f - 1) ? "quiet" : "signaling") : null, mant: 0n, exp2: 0, exponent: null, significand: null, formula: nan ? "NaN" : `${sign ? "-" : "+"}infinity`, value: nan ? NaN : sign ? -Infinity : Infinity, exact: nan ? "NaN" : sign ? "-infinity" : "infinity" };
  }
  const normal = expField !== 0;
  const mant = normal ? pow2(fmt.f) | frac : frac, exp2 = (normal ? expField - fmt.bias : fmt.emin) - fmt.f;
  const exponent = mant === 0n ? null : normal ? expField - fmt.bias : fmt.emin;
  const cls = mant === 0n ? "zero" : normal ? "normal" : "subnormal";
  const significand = `${normal ? 1 : 0}.${fields.fraction}`;
  const value = mant === 0n ? (sign ? -0 : 0) : (sign ? -1 : 1) * Number(mant) * 2 ** exp2;
  const exact = mant === 0n ? (sign ? "-0" : "0") : dyadicToDecimal(sign ? -mant : mant, -exp2);
  const formula = mant === 0n ? `${sign ? "-" : "+"}0` : `(-1)^${sign} × ${significand} × 2^${exponent}`;
  return { ...base, class: cls, nan: null, mant, exp2, exponent, significand, formula, value, exact };
}

/**
 * Round the exact ratio num/den (both BigInt, den > 0, num >= 0) with the given sign to the format.
 * Returns { pattern, flags, rounding, e (exponent before rounding), exact } where `rounding` records the dropped bits.
 */
function roundToFormat(fmt, sign, num, den, mode) {
  const flags = { inexact: false, overflow: false, underflow: false, invalid: false };
  if (num === 0n) return { pattern: pack(fmt, sign, 0, 0n), flags, rounding: null, e: null };
  let e = bitLen(num) - bitLen(den);
  if (e >= 0 ? num < den << big(e) : num << big(-e) < den) e--;
  let qexp = Math.max(e, fmt.emin) - fmt.f;
  const sn = qexp <= 0 ? num << big(-qexp) : num, sd = qexp <= 0 ? den : den << big(qexp);
  const magMode = mode === "up" ? (sign ? "down" : "up") : mode === "down" ? (sign ? "up" : "down") : mode === "toward-zero" ? "down" : mode;
  const rd = roundDiv(sn, sd, magMode);
  let sig = rd.value;
  if (sig === pow2(fmt.f + 1)) { sig = pow2(fmt.f); qexp += 1; }
  const twice = rd.rem * 2n;
  const pow2Den = (sd & (sd - 1n)) === 0n;
  const rounding = {
    kept: rd.floor.toString(2).padStart(fmt.f + 1, "0"),
    dropped: rd.exact ? "" : pow2Den ? rd.rem.toString(2).padStart(bitLen(sd) - 1, "0") : null,
    guard: twice >= sd ? "1" : "0", sticky: twice % sd !== 0n ? "1" : "0",
    decision: rd.exact ? "exact" : rd.cmpHalf < 0 ? "below" : rd.cmpHalf > 0 ? "above" : "tie",
    roundedUp: rd.up, mode, exact: rd.exact,
  };
  flags.inexact = !rd.exact;
  flags.underflow = !rd.exact && e < fmt.emin;
  let pattern;
  if (sig >= pow2(fmt.f)) {
    const eFinal = qexp + fmt.f;
    if (eFinal > fmt.emax) {
      flags.overflow = true; flags.inexact = true; flags.underflow = false;
      const toInf = mode === "nearest-even" || mode === "nearest-away" || (mode === "up" && !sign) || (mode === "down" && sign);
      pattern = toInf ? infPattern(fmt, sign) : maxFinite(fmt, sign);
    } else pattern = pack(fmt, sign, eFinal + fmt.bias, sig - pow2(fmt.f));
  } else pattern = pack(fmt, sign, 0, sig);
  return { pattern, flags, rounding, e };
}

const fmtFlags = (flags) => Object.entries(flags).filter(([, v]) => v).map(([k]) => k).join(", ") || "none";
const roundingStep = (fmt, r, mode) => {
  if (!r) return { label: "The result is zero, so there is nothing to round", detail: "" };
  const where = r.exact ? "no bits are lost, so nothing is rounded" : `guard ${r.guard}, sticky ${r.sticky}: ${r.decision === "tie" ? "exactly halfway" : r.decision === "above" ? "above halfway" : "below halfway"}, so the magnitude ${r.roundedUp ? "goes up one unit in the last place" : "stays"}`;
  return { label: `Round to ${fmt.f + 1} significand bits (${MODE_NAMES[mode].toLowerCase()})`, detail: `kept ${r.kept.slice(0, 1)}.${r.kept.slice(1)}${r.dropped ? ` | dropped ${r.dropped}` : ""}; ${where}` };
};
const packStep = (d) => ({ label: "Pack the fields", detail: `sign ${d.fields.sign} | exponent ${d.fields.exponent} | fraction ${d.fields.fraction} = ${d.hex}` });
const flagStep = (flags) => ({ label: "Exception flags", detail: fmtFlags(flags) });

/** The result object every operation returns: the decoded pattern, plus flags, rounding record and working. */
function result(fmt, pattern, flags, rounding, steps, extra = {}) {
  const d = decode(pattern, fmt);
  return { ...d, flags, rounding, steps: [...steps, packStep(d), flagStep(flags)], ...extra };
}

const quiet = (fmt, p) => p | pow2(fmt.f - 1);
const noFlags = () => ({ inexact: false, overflow: false, invalid: false, underflow: false });
const unpackStep = (da, db, verb) => ({ label: "Unpack both operands", detail: `A = ${da.formula}   B = ${db.formula}${verb ? `   (${verb})` : ""}` });

function nanCase(fmt, da, db, steps) {
  const flags = noFlags();
  flags.invalid = da.nan === "signaling" || db.nan === "signaling";
  const src = da.class === "nan" ? da : db;
  return result(fmt, quiet(fmt, src.pattern), flags, null, [...steps, { label: "An operand is NaN: the result is that NaN, made quiet", detail: flags.invalid ? "a signalling NaN raises the invalid flag" : "" }], { a: da, b: db });
}
const invalidCase = (fmt, da, db, steps, why) => {
  const flags = noFlags(); flags.invalid = true;
  return result(fmt, nanPattern(fmt), flags, null, [...steps, { label: `Invalid operation: ${why}`, detail: "the result is the default quiet NaN" }], { a: da, b: db });
};

/** a + b (or a - b when `subtract`). Operands are bit patterns of `fmt`. */
function addCore(a, b, fmt, mode, subtract) {
  const da = decode(a, fmt), dbRaw = decode(b, fmt);
  const db = subtract ? decode(dbRaw.pattern ^ signBit(fmt), fmt) : dbRaw;
  const steps = [unpackStep(da, dbRaw, subtract ? "subtraction: B's sign is flipped, then the two are added" : "")];
  if (subtract) steps.push({ label: "Flip the sign of B", detail: `B becomes ${db.formula}` });
  if (da.class === "nan" || db.class === "nan") return nanCase(fmt, da, dbRaw, steps);
  if (da.class === "infinity" || db.class === "infinity") {
    if (da.class === "infinity" && db.class === "infinity" && da.sign !== db.sign) return invalidCase(fmt, da, dbRaw, steps, "infinity plus minus infinity");
    const inf = da.class === "infinity" ? da : db;
    return result(fmt, infPattern(fmt, inf.sign), noFlags(), null, [...steps, { label: "An operand is infinite: the result is that infinity", detail: "" }], { a: da, b: dbRaw });
  }
  const e = Math.min(da.exp2, db.exp2);
  const sa = (da.sign ? -1n : 1n) * (da.mant << big(da.exp2 - e)), sb = (db.sign ? -1n : 1n) * (db.mant << big(db.exp2 - e));
  const sum = sa + sb;
  steps.push({ label: "Align the exponents", detail: `write both as an integer times 2^${e}: A = ${sa}, B = ${sb}` });
  steps.push({ label: "Add the aligned significands", detail: `${sa} + ${sb} = ${sum}` });
  if (sum === 0n) {
    const sign = da.class === "zero" && db.class === "zero" && da.sign === db.sign ? da.sign : mode === "down" ? 1 : 0;
    return result(fmt, pack(fmt, sign, 0, 0n), noFlags(), null, [...steps, { label: "The sum is exactly zero", detail: `the sign of a zero sum is ${sign ? "negative" : "positive"} ${da.class === "zero" && db.class === "zero" && da.sign === db.sign ? "(both operands were zeros of one sign)" : mode === "down" ? "when rounding toward -infinity" : "in every other mode"}` }], { a: da, b: dbRaw });
  }
  const sign = sum < 0n ? 1 : 0, mag = sum < 0n ? -sum : sum;
  const r = e >= 0 ? roundToFormat(fmt, sign, mag << big(e), 1n, mode) : roundToFormat(fmt, sign, mag, pow2(-e), mode);
  steps.push({ label: "Normalise", detail: `the leading 1 is at 2^${r.e}` });
  steps.push(roundingStep(fmt, r.rounding, mode));
  if (r.flags.overflow) steps.push({ label: "Overflow", detail: `the exponent is above ${fmt.emax}, so the result is ${decode(r.pattern, fmt).class === "infinity" ? "infinity" : "the largest finite number"} in this mode` });
  return result(fmt, r.pattern, r.flags, r.rounding, steps, { a: da, b: dbRaw, unrounded: ratToDecimal(sign ? -mag : mag, e >= 0 ? 1n : pow2(-e)).text });
}

/** a x b. */
export function mul(a, b, fmt, { rounding: mode = "nearest-even" } = {}) {
  const da = decode(a, fmt), db = decode(b, fmt), sign = da.sign ^ db.sign;
  const steps = [unpackStep(da, db), { label: "The sign is the exclusive-or of the two signs", detail: `${da.sign} xor ${db.sign} = ${sign}` }];
  if (da.class === "nan" || db.class === "nan") return nanCase(fmt, da, db, steps);
  if ((da.class === "infinity" && db.class === "zero") || (da.class === "zero" && db.class === "infinity")) return invalidCase(fmt, da, db, steps, "infinity times zero");
  if (da.class === "infinity" || db.class === "infinity") return result(fmt, infPattern(fmt, sign), noFlags(), null, [...steps, { label: "An operand is infinite: the result is an infinity", detail: "" }], { a: da, b: db });
  if (da.class === "zero" || db.class === "zero") return result(fmt, pack(fmt, sign, 0, 0n), noFlags(), null, [...steps, { label: "An operand is zero: the result is a zero", detail: "" }], { a: da, b: db });
  const m = da.mant * db.mant, e = da.exp2 + db.exp2;
  steps.push({ label: "Multiply the significands and add the exponents", detail: `${da.mant} x ${db.mant} = ${m}; the exponents add: 2^${da.exp2} x 2^${db.exp2} = 2^${e}` });
  const r = e >= 0 ? roundToFormat(fmt, sign, m << big(e), 1n, mode) : roundToFormat(fmt, sign, m, pow2(-e), mode);
  steps.push({ label: "Normalise", detail: `the leading 1 is at 2^${r.e}` });
  steps.push(roundingStep(fmt, r.rounding, mode));
  if (r.flags.overflow) steps.push({ label: "Overflow", detail: `the exponent is above ${fmt.emax}, so the result is ${decode(r.pattern, fmt).class === "infinity" ? "infinity" : "the largest finite number"} in this mode` });
  return result(fmt, r.pattern, r.flags, r.rounding, steps, { a: da, b: db, unrounded: ratToDecimal(sign ? -m : m, e >= 0 ? 1n : pow2(-e)).text });
}

/** a + b on bit patterns, with every step (alignment, sum, normalisation, rounding). */
export const add = (a, b, fmt, { rounding = "nearest-even" } = {}) => addCore(a, b, fmt, rounding, false);
/** a - b, as add. */
export const sub = (a, b, fmt, { rounding = "nearest-even" } = {}) => addCore(a, b, fmt, rounding, true);

/** Text (a decimal, a fraction such as 1/3, -0, inf, -inf, nan) to the nearest value of the format. */
export function encode(input, fmt, { rounding: mode = "nearest-even" } = {}) {
  const t = String(input).trim().toLowerCase().replace(/[\s_]/g, "");
  if (t === "") return { empty: true };
  const special = /^([+-]?)(inf|infinity|nan)$/.exec(t);
  if (special) {
    const sign = special[1] === "-" ? 1 : 0, isNan = special[2] === "nan";
    const p = isNan ? nanPattern(fmt) : infPattern(fmt, sign);
    return result(fmt, p, noFlags(), null, [{ label: isNan ? "NaN: exponent all 1s, fraction not 0 (top fraction bit 1 for a quiet NaN)" : "Infinity: exponent all 1s, fraction 0", detail: "" }]);
  }
  const q = parseRational(t);
  if (q.error) return { error: q.error };
  const sign = q.num < 0n || q.negativeZero ? 1 : 0, num = q.num < 0n ? -q.num : q.num;
  const steps = [{ label: "Read the value as an exact ratio", detail: `${String(input).trim()} = ${q.num}/${q.den}` }];
  const r = roundToFormat(fmt, sign, num, q.den, mode);
  if (r.e !== null) steps.push({ label: "Normalise: find the power of 2", detail: `2^${r.e} <= |value| < 2^${r.e + 1}${r.e < fmt.emin ? `, below the smallest normal exponent ${fmt.emin}, so the result is subnormal` : ""}` });
  steps.push(roundingStep(fmt, r.rounding, mode));
  if (r.flags.overflow) steps.push({ label: "Overflow", detail: `the exponent is above ${fmt.emax}` });
  return result(fmt, r.pattern, r.flags, r.rounding, steps);
}
