// N1.6: worked steps for fixed point (Qm.n). No DOM, no new arithmetic: fixedCompute (../real.js, which calls the shared
// fixedpoint.js) does the encoding, adding and multiplying; this file writes its result as steps and checks the bits another way.
//
// fixedWorked(input) takes the same input as fixedCompute ({ m, n, signed, op, entry, a, b, rounding, overflow }) and returns
// { format, steps, answer: { lines }, check } or { error, operand } or { empty, operand }. A step is { key, params, layout, rows, result }
// as in worked/convert.js; the layouts here are `lines` (rows are text). answer.lines are { label, text, flag? } for addAnswerNode.
// The check reads the result's bit string back into a raw integer by its own rule (not rawOf), compares it with the result, and,
// for a value typed in, checks that the stored value is within one step of what was typed; add, subtract and multiply are
// recomputed from the operands' raw integers when nothing was rounded or wrapped.

import { fixedCompute } from "../real.js";
import { fxDecode } from "../../../../shared/src/logic/fixedpoint.js";
import { parseRational } from "../../../../shared/src/logic/rounding.js";
import { grp } from "./signed.js";
import { TEXT, fill } from "../strings.js";

const step = (key, params, layout, rows, result) => ({ key, params, layout, rows, result });
const g4left = (b) => b.replace(/(.{4})(?=.)/g, "$1 ");
/** "1101 . 0100": integer bits grouped from the right, fraction bits from the left. */
export const pointed = (f, bits) => `${grp(bits.slice(0, f.m)) || TEXT.none} . ${g4left(bits.slice(f.m)) || TEXT.none}`;
const hex = (bits) => `0x${BigInt(`0b${bits}`).toString(16).toUpperCase().padStart(Math.ceil(bits.length / 4), "0")}`;
const flip = (b) => [...b].map((c) => (c === "1" ? "0" : "1")).join("");

/** The raw integer a bit string stands for, by the textbook rule for each representation. */
function rawFromBits(f, bits) {
  const w = bits.length, low = BigInt(`0b${bits.slice(1) || "0"}`), top = bits[0] === "1";
  if (f.signmag) return top ? -low : low;
  if (f.signed) return top ? low - (1n << BigInt(w - 1)) : low;
  return BigInt(`0b${bits}`);
}

/** The weights of the 1 bits, added, as text: "(-8) + 4 + 1 + 0.25 = -2.75"; sign-magnitude: "-(4 + 1 + 0.25) = -5.25". */
function weightLine(d) {
  const ones = d.terms.filter((t) => t.bit === 1 && t.weight !== null).map((t) => (t.weight.startsWith("-") ? `(${t.weight})` : t.weight));
  if (d.terms[0]?.weight === null && d.terms[0].bit === 1) return `-(${ones.join(" + ") || "0"}) = ${d.value}`;
  return `${ones.join(" + ") || "0"} = ${d.value}`;
}

const passThrough = (steps) => steps.map((s) => step("text", { label: s.label }, "lines", [s.detail], ""));

/** Steps that turn a typed value into bits (raw integer, then the pattern, then the point). */
function encodeSteps(f, o) {
  const e = o.encoded, bits = e.bits, w = f.width, raw = e.raw;
  const steps = [step("fxScale", { n: f.n }, "lines", [e.steps[0].detail, e.steps[1].label], e.steps[1].detail)];
  steps.push(step("fxRange", {}, "lines", [e.steps[2].detail], ""));
  if (f.signed && !f.signmag && raw < 0n) {
    const mag = (-raw).toString(2).padStart(w, "0");
    steps.push(step("magnitude", { n: w }, "lines", [], `${-raw} = ${grp(mag)}`),
      step("invert", {}, "lines", [grp(mag)], `= ${grp(flip(mag))}`), step("addOne", {}, "lines", [grp(flip(mag))], `= ${grp(bits)}`));
  } else if (f.signmag && (raw < 0n || e.negativeZero)) {
    const mag = (raw < 0n ? -raw : 0n).toString(2).padStart(w - 1, "0");
    steps.push(step("magnitude", { n: w - 1 }, "lines", [], `${raw < 0n ? -raw : 0} = ${grp(mag)}`), step("signBit", {}, "lines", [grp(mag)], `= ${grp(bits)}`));
  } else steps.push(step("fxBits", { w }, "lines", [], `${raw} = ${grp(bits)}`));
  steps.push(step("fxPoint", { m: f.m }, "lines", [pointed(f, bits)], ""));
  return steps;
}

function decodeSteps(o) { return passThrough(o.decoded.steps); }

/** The independent check of one result pattern; `typed` is a ratio from what was typed (or null). */
function checkResult(f, r, res, typed, extra) {
  const raw = rawFromBits(f, res.bits), parts = [];
  let ok = raw === res.raw || (f.signmag && raw === 0n && res.raw === 0n);
  parts.push(fill(TEXT.readsRaw, { raw: f.signmag && raw === 0n && res.bits[0] === "1" ? "-0" : raw, value: res.value }));
  if (typed) {
    // |typed - raw / 2^n| < one step, in raw units: |typed.num * 2^n - raw * typed.den| < typed.den
    const diff = typed.num * (1n << BigInt(f.n)) - raw * typed.den;
    ok = ok && (diff < 0n ? -diff : diff) < typed.den;
    parts.push(TEXT.withinStep);
  }
  if (extra) { const e = extra(raw); ok = ok && e.ok; if (e.text) parts.push(e.text); }
  return { ok, text: parts.join("; ") };
}

/** fixedCompute's result with `steps`, `answer` and `check`; `input` is fixedCompute's. */
export function fixedWorked(input) {
  const r = fixedCompute(input);
  if (r.error) return { error: r.error, operand: r.operand };
  if (r.empty) return { empty: true, operand: r.operand };
  const f = r.format, steps = [], op = input.op ?? "convert";
  if (r.overflow) {
    steps.push(...passThrough(r.overflow.steps));
    return { format: f, steps, answer: { lines: [{ label: f.name, text: fill(TEXT.overflowLine, { name: r.overflow.name, message: r.overflow.message }), flag: true }] }, check: { ok: true, text: fill(TEXT.rangeIs, { min: r.range.min, max: r.range.max }) } };
  }
  const res = r.result, lines = [];
  if (op === "convert") {
    const o = r.operands[0];
    steps.push(...(o.encoded ? encodeSteps(f, o) : decodeSteps(o)));
  } else {
    for (const o of r.operands) {
      const d = o.decoded;
      steps.push(step("fxOperand", { name: o.name }, "lines", [fill(TEXT.rawLine, { text: o.text, raw: d.negativeZero ? "-0" : d.raw, bits: pointed(f, d.bits) })], ""));
    }
    steps.push(...passThrough(res.steps));
  }
  steps.push(step("weights", {}, "lines", [weightLine(op === "convert" ? r.operands[0].decoded : fxDecode(f, BigInt(`0b${res.bits}`)))], ""));
  const shown = res.value;
  lines.push({ label: f.name, text: `${op === "convert" && r.operands[0].text ? `${r.operands[0].text} ${res.inexact ? "≈" : "="}` : `${shown} =`} ${pointed(f, res.bits)}` });
  lines.push({ label: TEXT.hex, text: hex(res.bits) });
  if (op !== "convert") lines.unshift({ label: TEXT.value, text: `${r.operands[0].text} ${{ add: "+", sub: "−", mul: "×" }[op]} ${r.operands[1].text} = ${shown}` });
  if (res.inexact) lines.push({ label: TEXT.rounded, text: fill(TEXT.storedAs, { value: shown }) + (op === "convert" && r.operands[0].encoded ? fill(TEXT.storedError, { error: r.operands[0].encoded.error }) : "") });
  if (res.overflow) lines.push({ label: TEXT.overflow, text: fill(input.overflow === "saturate" ? TEXT.saturated : TEXT.wrappedAround, { exact: res.exact }), flag: true });
  const typed = op === "convert" && r.operands[0].encoded ? parseRational(r.operands[0].text) : null;
  const extra = (raw) => {
    if (op === "convert" || res.overflow || res.inexact) return { ok: true };
    const [x, y] = r.operands.map((o) => rawFromBits(f, o.decoded.bits));
    const want = op === "add" ? x + y : op === "sub" ? x - y : (x * y) / (1n << BigInt(f.n));
    const exact = op !== "mul" || (x * y) % (1n << BigInt(f.n)) === 0n;
    return { ok: !exact || want === raw, text: fill(TEXT.rawAgrees, { x, op: { add: "+", sub: "-", mul: "x" }[op], y }) };
  };
  const check = checkResult(f, r, res, typed && !typed.error ? typed : null, extra);
  return { format: f, steps, answer: { lines }, check };
}

