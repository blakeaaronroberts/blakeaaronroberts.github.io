// HF4.1: what the fixed-point and IEEE 754 views of the number systems page show. No DOM: this reads what the person typed, calls
// the shared modules (../../../shared/src/logic/) and writes the TeX. The arithmetic and the rounding live in those modules, not here.

import { makeFormat, fxRange, fxDecode, fxEncode, fxAdd, fxSub, fxMul } from "../../../shared/src/logic/fixedpoint.js";
import { FORMATS, makeFloatFormat, parseBits, decode, encode, add, sub, mul } from "../../../shared/src/logic/ieee754.js";

export const OPS = { convert: "Convert", add: "Add", sub: "Subtract", mul: "Multiply" };
export const ENTRIES = { value: "Value", bits: "Bit pattern" };
export const FLOAT_NAMES = { half: "Half (16 bits)", single: "Single (32 bits)", double: "Double (64 bits)", custom: "Custom" };
export const REPRESENTATIONS = { 1: "Two's complement", sm: "Sign-magnitude", 0: "Unsigned" };
export const OVERFLOWS = { wrap: "Wrap around", saturate: "Saturate" };
export const CLASS_NAMES = { zero: "Zero", subnormal: "Subnormal", normal: "Normal", infinity: "Infinity", nan: "NaN" };

/** The longest fraction (after trailing zeros are dropped) written out inside an equation; a longer one is written f. */
export const TEX_FRACTION_LIMIT = 24;

const operandNames = (op) => (op === "convert" ? ["A"] : ["A", "B"]);

/**
 * Fixed point. Returns { error } (with `operand` when one entry is at fault), { empty, operand }, or
 * { format, range, operands: [{ name, text, decoded, encoded }], result } where a value that does not fit gives
 * { format, range, operands, overflow: { name, message, steps } } in place of a result.
 */
export function fixedCompute({ m, n, signed = true, op = "convert", entry = "value", a = "", b = "", rounding = "nearest-even", overflow = "wrap" }) {
  const format = makeFormat(m, n, signed);
  if (format.error) return { error: format.error };
  const range = fxRange(format), operands = [];
  for (const [i, name] of operandNames(op).entries()) {
    const text = String(i === 0 ? a : b).trim();
    if (entry === "bits") {
      const p = parseBits(text, format);
      if (p.empty) return { empty: true, operand: name, format, range };
      if (p.error) return { error: p.error, operand: name };
      operands.push({ name, text, decoded: fxDecode(format, p.pattern), encoded: null });
    } else {
      const e = fxEncode(format, text, { rounding });
      if (e.empty) return { empty: true, operand: name, format, range };
      if (!e.ok && !e.overflow) return { error: e.error, operand: name };   // a value that fits also has `error`: its rounding error
      if (e.overflow) return { format, range, operands, overflow: { name, message: e.message, steps: e.steps } };
      operands.push({ name, text, decoded: fxDecode(format, e.pattern), encoded: e });
    }
  }
  if (op === "convert") return { format, range, operands, result: operands[0].encoded ?? operands[0].decoded };
  const [x, y] = operands.map((o) => o.decoded.pattern);
  const run = { add: fxAdd, sub: fxSub, mul: fxMul }[op];
  return { format, range, operands, result: run(format, x, y, { rounding, overflow }) };
}

/**
 * IEEE 754. Returns { error } (with `operand`), { empty, operand }, or
 * { format, operands: [{ name, text, decoded, encoded }], result }. `encoded` is null for an operand typed as a bit pattern.
 */
export function floatCompute({ fmt = "single", e = 4, f = 3, op = "convert", entry = "value", a = "", b = "", rounding = "nearest-even" }) {
  const format = fmt === "custom" ? makeFloatFormat(e, f) : FORMATS[fmt];
  if (!format) return { error: `There is no format called ${fmt}.` };
  if (format.error) return { error: format.error };
  const operands = [];
  for (const [i, name] of operandNames(op).entries()) {
    const text = String(i === 0 ? a : b).trim();
    const r = entry === "bits" ? parseBits(text, format) : encode(text, format, { rounding });
    if (r.empty) return { empty: true, operand: name, format };
    if (r.error) return { error: r.error, operand: name };
    operands.push(entry === "bits" ? { name, text, decoded: decode(r.pattern, format), encoded: null } : { name, text, decoded: r, encoded: r });
  }
  if (op === "convert") return { format, operands, result: operands[0].decoded };
  const run = { add, sub, mul }[op];
  return { format, operands, result: run(operands[0].decoded.pattern, operands[1].decoded.pattern, format, { rounding }) };
}

/** The flags of a result as words, in a fixed order; [] when none is raised. */
export const flagNames = (flags) => ["invalid", "overflow", "underflow", "inexact"].filter((k) => flags?.[k]);

// Equations come as TeX pieces: the page typesets each on its own, so a long one wraps instead of widening the page.

/** What a decoded float stands for, as TeX pieces: (-1)^s, x 1.f, x 2^e, or the special value. */
export function floatPieces(d) {
  if (d.class === "nan") return ["\\text{NaN}"];
  if (d.class === "infinity") return [`${d.sign ? "-" : "+"}\\infty`];
  if (d.class === "zero") return [`${d.sign ? "-" : "+"}0`];
  const lead = d.class === "normal" ? 1 : 0, fraction = d.fields.fraction.replace(/0+$/, "");
  const significand = fraction === "" ? `${lead}_{2}` : fraction.length <= TEX_FRACTION_LIMIT ? `${lead}.${fraction}_{2}` : `${lead}.f_{2}`;
  return [`(-1)^{${d.sign}}`, `{}\\times ${significand}`, `{}\\times 2^{${d.exponent}}`];
}

/** The weights of the 1 bits of a decoded fixed-point pattern, added up, as TeX pieces. A negative weight goes in brackets. */
export function fixedSumPieces(d) {
  const ones = d.terms.filter((t) => t.bit === 1 && t.weight !== null).map((t) => (t.weight.startsWith("-") ? `(${t.weight})` : t.weight));
  // Sign-magnitude: the sign bit has no weight, and a negative value is minus the sum of the magnitude bits.
  if (d.terms[0]?.weight === null && d.terms[0].bit === 1 && ones.length > 1) {
    return [...ones.map((w, i) => `${i ? "{}+ " : "-("}${w}${i === ones.length - 1 ? ")" : ""}`), `{}= ${d.value}`];
  }
  if (ones.length < 2 && !ones[0]?.startsWith("(")) return [`${d.value}`];
  return [...ones.map((w, i) => (i ? `{}+ ${w}` : w)), `{}= ${d.value}`];
}
