// Fixed point in sign-magnitude and two's complement, and IEEE 754 with custom widths. Expected values are worked out by hand
// or are published patterns. Run: quarto run tools/logic/number-systems/test/run.js
import { fixedCompute, floatCompute, fixedSumPieces, flagNames } from "../src/real.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const sm = (o) => fixedCompute({ m: 4, n: 4, signed: "signmag", ...o });

Deno.test("sign-magnitude Q4.4: -2.75 is 1010.1100, range +-7.9375, step 0.0625", () => {
  const r = sm({ a: "-2.75" });
  eq([r.result.bits, String(r.result.raw), r.result.value, r.result.inexact], ["10101100", "-44", "-2.75", false]);
  eq([r.range.min, r.range.max, r.range.resolution], ["-7.9375", "7.9375", "0.0625"]);
  eq(fixedSumPieces(r.operands[0].decoded), ["-(2", "{}+ 0.5", "{}+ 0.25)", "{}= -2.75"]);
});

Deno.test("sign-magnitude has two zeros, both ways", () => {
  eq([sm({ a: "0" }).result.bits, sm({ a: "-0" }).result.bits], ["00000000", "10000000"]);
  const d = sm({ entry: "bits", a: "80" }).result;
  eq([d.value, d.negativeZero, String(d.raw)], ["-0", true, "0"]);
  eq(sm({ entry: "bits", a: "00" }).result.value, "0");
  // a negative value that rounds to zero keeps its sign
  const r = sm({ a: "-0.01" }).result;
  eq([r.bits, r.value, r.inexact, r.error], ["10000000", "-0", true, "0.01"]);
});

Deno.test("two's complement Q4.4 has one zero and reaches -8; sign-magnitude does not", () => {
  eq([fixedCompute({ m: 4, n: 4, a: "-0" }).result.bits, fixedCompute({ m: 4, n: 4, a: "-8" }).result.bits], ["00000000", "10000000"]);
  eq(sm({ a: "-8" }).overflow.name, "A");
  eq(sm({ a: "7.97" }).overflow.name, "A");   // rounds to 8
});

Deno.test("sign-magnitude rounding: ties to even, and directed modes follow the value", () => {
  const v = (a, rounding) => sm({ a, rounding }).result.value;
  eq([v("-0.09375", "nearest-even"), v("-0.15625", "nearest-even")], ["-0.125", "-0.125"]);
  eq([v("-0.1", "up"), v("-0.1", "down"), v("-0.1", "toward-zero")], ["-0.0625", "-0.125", "-0.0625"]);
});

Deno.test("sign-magnitude round-trips every 6-bit pattern", () => {
  for (let p = 0; p < 64; p++) {
    const f = { m: 3, n: 3, signed: "signmag" };
    const d = fixedCompute({ ...f, entry: "bits", a: p.toString(16) }).result;
    eq(d.bits, p.toString(2).padStart(6, "0"));
    eq(d.value === "-0" ? -0 : Number(d.value), (p & 32 ? -1 : 1) * (p & 31) / 8);
    eq(fixedCompute({ ...f, a: d.value }).result.bits, d.bits, d.value);
  }
});

Deno.test("sign-magnitude add and subtract: signs of zero, wrap and saturate", () => {
  const r = (op, a, b, overflow) => sm({ op, a, b, overflow }).result;
  eq(r("add", "-1.5", "0.25").bits, "10010100");
  eq([r("add", "-1", "1").value, r("add", "-0", "-0").value, r("add", "-0", "0").value, r("sub", "-0", "0").value, r("sub", "0", "0").value], ["0", "-0", "0", "-0", "0"]);
  eq([r("add", "-7.5", "-1").value, r("add", "-7.5", "-1", "saturate").value], ["-0.5", "-7.9375"]);
  eq([r("add", "7.5", "0.5").value, r("add", "-7.5", "-0.5").value, r("add", "7.5", "0.5").overflow], ["0", "-0", true]);
});

Deno.test("sign-magnitude multiply: the sign is the exclusive-or; the dropped bits are magnitude bits", () => {
  const r = (a, b, o = {}) => sm({ op: "mul", a, b, ...o }).result;
  const p = r("-1.5625", "1.5625");
  eq([p.exact, p.value, p.bits, p.rounding.dropped, p.rounding.decision], ["-2.44140625", "-2.4375", "10100111", "0001", "below"]);
  eq([r("-1", "0").value, r("-0", "-2").value, r("-0.0625", "0.0625").value], ["-0", "0", "-0"]);
  eq(r("-1.5625", "1.5625", { rounding: "down" }).value, "-2.5");
});

const fp = (e, f, o) => floatCompute({ fmt: "custom", e, f, ...o });

Deno.test("custom 8/23 and 11/52 and 5/10 match the presets", () => {
  for (const [fmt, e, f] of [["half", 5, 10], ["single", 8, 23], ["double", 11, 52]]) {
    for (const a of ["0.1", "-1/3", "1e5", "6e-8", "-0", "inf", "nan"]) eq(fp(e, f, { a }).result.hex, floatCompute({ fmt, a }).result.hex, `${fmt} ${a}`);
  }
});

Deno.test("published patterns: bfloat16 and quad", () => {
  eq(fp(8, 7, { a: "1" }).result.hex, "0x3F80");
  eq(fp(8, 7, { a: "-2" }).result.hex, "0xC000");
  eq(fp(15, 112, { a: "1" }).result.hex, `0x3FFF${"0".repeat(28)}`);
  eq(fp(15, 112, { a: "0.1" }).result.hex, "0x3FFB999999999999999999999999999A");
});

Deno.test("custom e = 4, f = 3: 0.1, extremes, subnormals, signed zero, infinity, NaN, ties to even", () => {
  const r = (a) => fp(4, 3, { a }).result;
  const t = r("0.1");   // 0.1 = 1.6 x 2^-4, rounds to 1.101 x 2^-4 = 0.1015625
  eq([t.bits, t.exact, t.expField, t.exponent, flagNames(t.flags)], ["00011101", "0.1015625", 3, -4, ["inexact"]]);
  eq([r("240").bits, r("240").class, r("248").class], ["01110111", "normal", "infinity"]);
  const sub = r("1/512");
  eq([sub.bits, sub.class, sub.exponent, sub.exact], ["00000001", "subnormal", -6, "0.001953125"]);
  eq([r("1/1024").class, r("-1/1024").bits], ["zero", "10000000"]);
  eq([r("-0").bits, r("-inf").bits, r("nan").bits], ["10000000", "11111000", "01111100"]);
  eq([r("1.0625").exact, r("1.1875").exact], ["1", "1.25"]);
  eq(fp(4, 3, { entry: "bits", a: "0b11111001" }).result.class, "nan");
});

Deno.test("custom widths that are not multiples of 4, arithmetic, and limits", () => {
  eq(fp(2, 1, { a: "1.5" }).result.hex, "0x3");
  eq(fp(4, 3, { op: "add", a: "1", b: "0.0625" }).result.exact, "1");
  eq(fp(4, 3, { op: "mul", a: "-1.5", b: "1.5" }).result.exact, "-2.25");
  for (const [e, f] of [[1, 3], [16, 3], [4, 0], [4, 113], [NaN, 3]]) assert(fp(e, f, { a: "1" }).error, `${e}, ${f}`);
});
