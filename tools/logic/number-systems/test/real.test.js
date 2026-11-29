// HF4.1: what the page's fixed-point and IEEE 754 views are given (src/real.js), with values worked out by hand.
// Run: quarto run tools/logic/number-systems/test/run.js
import { fixedCompute, floatCompute, floatPieces, fixedSumPieces, flagNames } from "../src/real.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("Q4.4, -2.75: raw -44, bits 1101.0100, exact", () => {
  const r = fixedCompute({ m: 4, n: 4, a: "-2.75" });
  eq([r.format.width, r.result.bits, String(r.result.raw), r.result.value, r.result.inexact], [8, "11010100", "-44", "-2.75", false]);
  eq(fixedSumPieces(r.operands[0].decoded), ["(-8)", "{}+ 4", "{}+ 1", "{}+ 0.25", "{}= -2.75"]);
});

Deno.test("Q1.15, 0.1: 0.1 x 32768 = 3276.8, so raw 3277 = 0x0CCD", () => {
  const r = fixedCompute({ m: 1, n: 15, a: "0.1" });
  eq([r.format.width, r.result.bits, r.result.inexact], [16, "0000110011001101", true]);
});

Deno.test("Q4.4, 7.5 + 1 = 8.5 overflows: wraps to -7.5, or saturates at 7.9375", () => {
  const wrap = fixedCompute({ m: 4, n: 4, op: "add", a: "7.5", b: "1" }).result;
  eq([wrap.overflow, wrap.exact, wrap.value, wrap.bits], [true, "8.5", "-7.5", "10001000"]);
  const sat = fixedCompute({ m: 4, n: 4, op: "add", a: "7.5", b: "1", overflow: "saturate" }).result;
  eq([sat.overflow, sat.value, sat.bits], [true, "7.9375", "01111111"]);
});

Deno.test("Q4.4, 1.5625 x 1.5625 = 2.44140625, which rounds to 2.4375", () => {
  const r = fixedCompute({ m: 4, n: 4, op: "mul", a: "1.5625", b: "1.5625" }).result;
  eq([r.exact, r.value, r.inexact, r.overflow], ["2.44140625", "2.4375", true, false]);
});

Deno.test("fixed point from bit patterns: 0xF0 - 0x10 in Q4.4 is -1 - 1 = -2", () => {
  const r = fixedCompute({ m: 4, n: 4, op: "sub", entry: "bits", a: "F0", b: "0b00010000" });
  eq([r.operands.map((o) => o.decoded.value), r.result.value], [["-1", "1"], "-2"]);
});

Deno.test("fixed point: a value that does not fit, a missing operand, a bad entry and a bad format are reported", () => {
  const over = fixedCompute({ m: 4, n: 4, op: "add", a: "1", b: "9" });
  eq([over.overflow.name, over.result], ["B", undefined]);
  eq(fixedCompute({ m: 4, n: 4, op: "add", a: "1" }).operand, "B");
  eq(fixedCompute({ m: 4, n: 4, entry: "bits", a: "1FF" }).operand, "A");
  assert(fixedCompute({ m: 0, n: 8, a: "0" }).error, "a signed format needs an integer bit");
  eq(fixedCompute({ m: 0, n: 8, signed: false, a: "0.5" }).result.bits, "10000000");
});

Deno.test("single 0.1 is 0x3DCCCCCD, inexact; half 1/3 is 0x3555", () => {
  const s = floatCompute({ fmt: "single", a: "0.1" });
  eq([s.result.hex, flagNames(s.result.flags)], ["0x3DCCCCCD", ["inexact"]]);
  eq(floatCompute({ fmt: "half", a: "1/3" }).result.hex, "0x3555");
});

Deno.test("single 0.1 + 0.2 is 0x3E99999A; double 0.1 + 0.2 is 0x3FD3333333333334", () => {
  eq(floatCompute({ op: "add", a: "0.1", b: "0.2" }).result.hex, "0x3E99999A");
  eq(floatCompute({ fmt: "double", op: "add", a: "0.1", b: "0.2" }).result.hex, "0x3FD3333333333334");
});

Deno.test("half 65504 + 16 is a tie that rounds to even, which overflows to infinity", () => {
  const r = floatCompute({ fmt: "half", op: "add", a: "65504", b: "16" }).result;
  eq([r.hex, r.class, flagNames(r.flags)], ["0x7C00", "infinity", ["overflow", "inexact"]]);
});

Deno.test("special values: infinity minus infinity is invalid NaN; the smallest single is subnormal; -0 keeps its sign", () => {
  const nan = floatCompute({ op: "sub", a: "inf", b: "inf" }).result;
  eq([nan.hex, nan.class, flagNames(nan.flags)], ["0x7FC00000", "nan", ["invalid"]]);
  const tiny = floatCompute({ entry: "bits", a: "00000001" }).result;
  eq([tiny.class, tiny.exponent], ["subnormal", -126]);
  eq(floatCompute({ a: "-0" }).result.hex, "0x80000000");
});

Deno.test("half 1.5 x -2 = -3 (0xC200) from bit patterns 0x3E00 and 0xC000", () => {
  eq(floatCompute({ fmt: "half", op: "mul", entry: "bits", a: "3E00", b: "C000" }).result.hex, "0xC200");
});

Deno.test("the equation of a decoded pattern, as TeX", () => {
  const tex = (a, fmt = "single") => floatPieces(floatCompute({ fmt, a }).result).join(" ").replaceAll("{}", "");
  eq(tex("-6.5"), "(-1)^{1} \\times 1.101_{2} \\times 2^{2}");
  eq(tex("1"), "(-1)^{0} \\times 1_{2} \\times 2^{0}");
  eq(tex("0.1", "double"), "(-1)^{0} \\times 1.f_{2} \\times 2^{-4}");
  eq([tex("-inf"), tex("nan"), tex("-0")], ["-\\infty", "\\text{NaN}", "-0"]);
});

Deno.test("IEEE: a missing operand and a bad entry are reported", () => {
  eq(floatCompute({ op: "mul", a: "2" }).operand, "B");
  assert(floatCompute({ a: "two" }).error, "not a number");
  assert(floatCompute({ fmt: "half", entry: "bits", a: "12345" }).error, "too wide");
});
