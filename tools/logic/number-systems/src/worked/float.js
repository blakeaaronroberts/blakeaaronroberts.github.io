// N1.6: worked steps for IEEE 754 floating point. No DOM, no new arithmetic: floatCompute (../real.js, which calls the shared
// ieee754.js) encodes, adds, subtracts and multiplies; this file writes its result as steps (its own steps, then the sign, the
// exponent plus bias, the fraction and the packed fields) and checks the bits another way.
//
// floatWorked(input) takes the input of floatCompute ({ fmt, e, f, op, entry, a, b, rounding }) and returns
// { format, steps, answer: { lines }, check } or { error, operand } or { empty, operand }. Layouts: `lines` (rows are text) and
// `fields` (rows { name, bits }: the sign, exponent and fraction side by side). answer.lines are { label, text, flag? }.
// The check does not call decode(): it splits the bit string itself, rebuilds the value as an exact ratio from the fields, and
// compares it with the shared module's exact value. A value typed in must lie within one unit of the last place of the result;
// add, subtract and multiply are recomputed as exact ratios from the operands' own bits.

import { floatCompute, flagNames } from "../real.js";
import { parseRational } from "../../../../shared/src/logic/rounding.js";
import { NAMES, TEXT, fill } from "../strings.js";

const step = (key, params, layout, rows, result) => ({ key, params, layout, rows, result });
const g4left = (b) => b.replace(/(.{4})(?=.)/g, "$1 ");
const grp = (b) => b.replace(/(?<=.)(?=(.{4})+$)/g, " ");
const OPSIGN = { add: "+", sub: "−", mul: "×" };

// ---- the independent read-back, with exact ratios { n, d } (d > 0) ---------------------------------------------
const R = (n, d = 1n) => ({ n, d });
const rAdd = (a, b) => R(a.n * b.d + b.n * a.d, a.d * b.d);
const rSub = (a, b) => R(a.n * b.d - b.n * a.d, a.d * b.d);
const rMul = (a, b) => R(a.n * b.n, a.d * b.d);
const rAbs = (a) => R(a.n < 0n ? -a.n : a.n, a.d);
const rLe = (a, b) => a.n * b.d <= b.n * a.d;
const rEq = (a, b) => a.n * b.d === b.n * a.d;

/** The fields of `bits` read by hand: { cls, sign, value (ratio, finite only), ulp (ratio) }. */
export function readBack(fmt, bits) {
  const sign = bits[0] === "1", E = parseInt(bits.slice(1, 1 + fmt.e), 2), F = BigInt(`0b${bits.slice(1 + fmt.e) || "0"}`);
  if (E === 2 ** fmt.e - 1) return { cls: F === 0n ? "infinity" : "nan", sign };
  const normal = E !== 0, M = normal ? (1n << BigInt(fmt.f)) | F : F, exp2 = (normal ? E - fmt.bias : fmt.emin) - fmt.f;
  const power = (k) => (k >= 0 ? R(1n << BigInt(k)) : R(1n, 1n << BigInt(-k)));
  const value = rMul(R(sign ? -M : M), power(exp2));
  return { cls: M === 0n ? "zero" : normal ? "normal" : "subnormal", sign, value, ulp: power(exp2) };
}

const exactOf = (d) => { const p = parseRational(d.exact); return p.error ? null : R(p.num, p.den); };

function checkResult(fmt, res, typed, operands, op) {
  const b = readBack(fmt, res.bits), parts = [];
  let ok = b.cls === res.class && b.sign === (res.sign === 1);
  if (b.value) {
    const e = exactOf(res);
    ok = ok && !!e && rEq(b.value, e);
    parts.push(fill(TEXT.rebuild, { exact: res.exact }));
    const finite = !res.flags?.overflow;
    if (finite && typed) { ok = ok && rLe(rAbs(rSub(typed, b.value)), b.ulp); parts.push(TEXT.withinUlpTyped); }
    if (finite && operands) {
      const [x, y] = operands.map((o) => readBack(fmt, o.decoded.bits));
      if (x.value && y.value) {
        const exact = op === "add" ? rAdd(x.value, y.value) : op === "sub" ? rSub(x.value, y.value) : rMul(x.value, y.value);
        ok = ok && (res.flags?.inexact ? rLe(rAbs(rSub(exact, b.value)), b.ulp) : rEq(exact, b.value));
        parts.push(res.flags?.inexact ? TEXT.withinUlpExact : TEXT.equalsExact);
      }
    }
  } else parts.push(b.cls === "nan" ? TEXT.allOnesNan : TEXT.allOnesInf);
  return { ok, text: parts.join("; ") };
}

// ---- steps -----------------------------------------------------------------------------------------------------
const fieldRows = (d) => [{ name: NAMES.field.sign, bits: d.fields.sign }, { name: NAMES.field.exponent, bits: d.fields.exponent }, { name: NAMES.field.fraction, bits: d.fields.fraction }];
const passThrough = (steps) => steps.map((s) => step("text", { label: s.label }, "lines", [s.detail], ""));

/** The steps that build the fields of `d`: sign, exponent plus bias, fraction, then the packed fields. */
function fieldSteps(fmt, d) {
  const out = [step("flSign", {}, "lines", [fill(d.sign ? TEXT.signNeg : TEXT.signPos, { s: d.sign })], String(d.sign))];
  const E = d.fields.exponent;
  if (d.class === "normal") out.push(step("flExponent", { bias: fmt.bias }, "lines", [`${d.exponent} + ${fmt.bias} = ${d.expField} = ${grp(E)}`], E));
  else if (d.class === "subnormal") out.push(step("flExponent", { bias: fmt.bias }, "lines", [fill(TEXT.subnormalField, { emin: fmt.emin })], E));
  else out.push(step("flExponent", { bias: fmt.bias }, "lines", [d.class === "zero" ? TEXT.expZero : TEXT.expOnes], E));
  if (d.class === "normal" || d.class === "subnormal") out.push(step("flFraction", {}, "lines", [fill(TEXT.significand, { s: d.significand, lead: d.class === "normal" ? 1 : 0 })], g4left(d.fields.fraction)));
  out.push(step("flPack", {}, "fields", fieldRows(d), `= ${d.hex}`));
  return out;
}

function operandSteps(fmt, o) {
  const d = o.decoded;
  if (!o.encoded) return [step("flUnpack", {}, "fields", fieldRows(d), `= ${d.hex}`), step("flRead", {}, "lines", [d.class === "normal" || d.class === "subnormal" ? `${d.formula} = ${d.exact}` : d.formula], "")];
  const all = passThrough(o.encoded.steps), cut = all.findIndex((s) => s.params.label.startsWith("Pack"));
  const pre = cut < 0 ? all : all.slice(0, cut), post = cut < 0 ? [] : all.slice(cut + 1);
  return [...pre, ...fieldSteps(fmt, d), ...post];
}

/** floatCompute's result with `steps`, `answer` and `check`; `input` is floatCompute's. */
export function floatWorked(input) {
  const r = floatCompute(input);
  if (r.error) return { error: r.error, operand: r.operand };
  if (r.empty) return { empty: true, operand: r.operand };
  const fmt = r.format, op = input.op ?? "convert", res = r.result, steps = [];
  if (op === "convert") steps.push(...operandSteps(fmt, r.operands[0]));
  else {
    for (const o of r.operands) steps.push(step("flOperand", { name: o.name }, "fields", fieldRows(o.decoded), `${o.text} = ${o.decoded.hex}`));
    const all = passThrough(res.steps), cut = all.findIndex((s) => s.params.label.startsWith("Pack"));
    steps.push(...all.slice(0, cut < 0 ? all.length : cut), ...fieldSteps(fmt, res), ...(cut < 0 ? [] : all.slice(cut + 1)));
  }
  const flags = flagNames(res.flags), lines = [];
  if (op !== "convert") lines.push({ label: TEXT.value, text: `${r.operands[0].text} ${OPSIGN[op]} ${r.operands[1].text} = ${res.exact}` });
  else lines.push({ label: TEXT.value, text: `${r.operands[0].text}${r.operands[0].encoded ? ` ${res.flags?.inexact ? "≈" : "="} ${res.exact}` : ` = ${res.exact}`}` });
  lines.push({ label: TEXT.bits, text: `${res.fields.sign} ${res.fields.exponent} ${g4left(res.fields.fraction)}` }, { label: TEXT.hex, text: res.hex });
  for (const k of flags) lines.push({ label: TEXT.flag, text: ["invalid", "overflow"].includes(k) ? `! ${NAMES.flag[k]}` : NAMES.flag[k], flag: k === "invalid" || k === "overflow" });
  if (res.class !== "normal" && res.class !== "zero") lines.push({ label: TEXT.cls, text: NAMES.floatClass[res.class] });
  const typed = op === "convert" && r.operands[0].encoded ? parseRational(r.operands[0].text) : null;
  const check = checkResult(fmt, res, typed && !typed.error ? R(typed.num, typed.den) : null, op === "convert" ? null : r.operands, op);
  return { format: fmt, steps, answer: { lines }, check };
}
