// HF4.1: IEEE 754 half, single and double: decode, encode, bit fields, add, subtract, multiply, flags, special values.
// Run: quarto run tools/shared/test/run.js
// The first groups use values worked out by hand or long-published (0x3DCCCCCD for 0.1, 0x40490FDB for pi). The last group
// compares thousands of random operations with the arithmetic of the machine running the test, as a second, independent check.
import { FORMATS, parseBits, fieldsOf, decode, encode, add, sub, mul } from "../../src/logic/ieee754.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m} expected ${b}, got ${a}`);
const H = FORMATS.half, S = FORMATS.single, D = FORMATS.double;
const hex = (x, f) => x.pattern.toString(16).toUpperCase().padStart(f.width / 4, "0");
const flagsOf = (r) => ["invalid", "overflow", "underflow", "inexact"].filter((k) => r.flags[k]).join(",") || "none";   // fixed order

Deno.test("the three formats: field widths, bias, and the exponent range", () => {
  eq([H.e, H.f, H.bias, H.width], [5, 10, 15, 16]);
  eq([S.e, S.f, S.bias, S.width], [8, 23, 127, 32]);
  eq([D.e, D.f, D.bias, D.width], [11, 52, 1023, 64]);
  eq([H.emin, H.emax, S.emin, S.emax, D.emin, D.emax], [-14, 15, -126, 127, -1022, 1023]);
});

Deno.test("bit fields of 0xC2ED4000: sign 1, exponent 10000101, fraction 11011010100000000000000", () => {
  // 118.625 = 1110110.101 binary = 1.110110101 x 2^6; exponent field 6 + 127 = 133 = 10000101
  const f = fieldsOf(0xC2ED4000n, S);
  eq(f.sign, "1"); eq(f.exponent, "10000101"); eq(f.fraction, "11011010100000000000000");
  const h = fieldsOf(0x3C00n, H); eq([h.sign, h.exponent, h.fraction], ["0", "01111", "0000000000"]);
});

Deno.test("decode single: 1.0, -118.625, pi, 0.1", () => {
  const one = decode(0x3F800000n, S);
  eq(one.class, "normal"); eq(one.exact, "1"); eq(one.exponent, 0); eq(one.significand, "1.00000000000000000000000"); eq(one.value, 1);
  const a = decode(0xC2ED4000n, S);
  eq(a.exact, "-118.625"); eq(a.exponent, 6); eq(a.sign, 1); eq(a.expField, 133);
  eq(a.formula, "(-1)^1 × 1.11011010100000000000000 × 2^6");
  eq(decode(0x40490FDBn, S).exact, "3.1415927410125732421875");        // 13176795 / 2^22
  eq(decode(0x3DCCCCCDn, S).exact, "0.100000001490116119384765625");   // 13421773 / 2^27
});

Deno.test("decode single: the extremes", () => {
  eq(decode(0x7F7FFFFFn, S).value, 3.4028234663852886e38);            // (2 - 2^-23) x 2^127
  const sub = decode(0x00000001n, S);                                   // the smallest subnormal, 2^-149
  eq(sub.class, "subnormal"); eq(sub.exponent, -126, "subnormals use the exponent of the smallest normal"); eq(sub.significand, "0.00000000000000000000001");
  eq(sub.value, 2 ** -149);
  const minN = decode(0x00800000n, S); eq(minN.class, "normal"); eq(minN.value, 2 ** -126);
  const nz = decode(0x80000000n, S); eq(nz.class, "zero"); assert(Object.is(nz.value, -0), "negative zero"); eq(nz.sign, 1);
  eq(decode(0x00000000n, S).class, "zero");
});

Deno.test("decode: infinity, quiet NaN and signalling NaN", () => {
  const p = decode(0x7F800000n, S), n = decode(0xFF800000n, S);
  eq(p.class, "infinity"); eq(p.value, Infinity); eq(n.value, -Infinity); eq(n.sign, 1);
  const q = decode(0x7FC00000n, S), s = decode(0x7FA00000n, S);
  eq(q.class, "nan"); eq(q.nan, "quiet"); eq(s.class, "nan"); eq(s.nan, "signaling");
  assert(Number.isNaN(q.value), "NaN");
  eq(decode(0x7E00n, H).nan, "quiet"); eq(decode(0x7D00n, H).nan, "signaling"); eq(decode(0x7C00n, H).class, "infinity");
});

Deno.test("decode half: 1, 65504 (the largest), 2^-14 (smallest normal), 2^-24 (smallest subnormal), -2, 1/3", () => {
  eq(decode(0x3C00n, H).exact, "1");
  eq(decode(0x7BFFn, H).exact, "65504");                  // (2 - 2^-10) x 2^15
  eq(decode(0x0400n, H).exact, "0.00006103515625");       // 2^-14
  const m = decode(0x0001n, H); eq(m.exact, "0.000000059604644775390625"); eq(m.class, "subnormal");   // 2^-24
  eq(decode(0xC000n, H).exact, "-2");
  eq(decode(0x3555n, H).exact, "0.333251953125");         // (1 + 341/1024) / 4 = 1365/4096
});

Deno.test("decode double: 1, pi, 0.1", () => {
  eq(decode(0x3FF0000000000000n, D).exact, "1");
  eq(decode(0x400921FB54442D18n, D).exact, "3.141592653589793115997963468544185161590576171875");
  eq(decode(0x400921FB54442D18n, D).value, Math.PI);
  eq(decode(0x3FB999999999999An, D).exact, "0.1000000000000000055511151231257827021181583404541015625");
  eq(decode(0x3FB999999999999An, D).value, 0.1);
});

Deno.test("parseBits: hex and binary, with underscores, and the refusals", () => {
  eq(parseBits("0x3F80_0000", S).pattern, 0x3F800000n);
  eq(parseBits("3f800000", S).pattern, 0x3F800000n, "hex by default");
  eq(parseBits("0b0011110000000000", H).pattern, 0x3C00n);
  assert(parseBits("0x1FFFF", H).error, "five hex digits do not fit in 16 bits");
  assert(parseBits("0xG1", H).error, "not a hex digit");
  assert(parseBits("", H).empty, "empty");
  assert(parseBits("0b0102", H).error, "not a binary digit");
});

Deno.test("encode single: 1, -118.625 (exact), and the specials", () => {
  const a = encode("1", S); eq(hex(a, S), "3F800000"); eq(flagsOf(a), "none");
  const b = encode("-118.625", S); eq(hex(b, S), "C2ED4000"); eq(flagsOf(b), "none");
  eq(hex(encode("0", S), S), "00000000"); eq(hex(encode("-0", S), S), "80000000");
  eq(hex(encode("inf", S), S), "7F800000"); eq(hex(encode("-inf", S), S), "FF800000"); eq(hex(encode("nan", S), S), "7FC00000");
  eq(flagsOf(encode("inf", S)), "none", "infinity typed in is not an overflow");
  assert(encode("hello", S).error, "unreadable");
  assert(encode("", S).empty, "empty");
});

Deno.test("encode 0.1: single 0x3DCCCCCD, double 0x3FB999999999999A, half 0x2E66", () => {
  // single: 0.1 = 1.6 x 2^-4; 0.6 x 2^23 = 5033164.8, which rounds to 5033165 = 0x4CCCCD
  const s = encode("0.1", S);
  eq(hex(s, S), "3DCCCCCD"); eq(flagsOf(s), "inexact");
  eq(s.rounding.guard, "1", ".8 is past the half"); eq(s.rounding.sticky, "1"); eq(s.rounding.decision, "above"); assert(s.rounding.roundedUp, "rounded up");
  eq(hex(encode("0.1", D), D), "3FB999999999999A");
  // half: 0.6 x 2^10 = 614.4, which rounds to 614 = 0x266, exponent -4 + 15 = 11: 0 01011 1001100110 = 0x2E66
  const h = encode("0.1", H); eq(hex(h, H), "2E66"); eq(h.exact, "0.0999755859375");
});

Deno.test("encode 0.1 in single under each rounding mode (5033164.8 -> 5033164 or 5033165)", () => {
  eq(hex(encode("0.1", S, { rounding: "nearest-even" }), S), "3DCCCCCD");
  eq(hex(encode("0.1", S, { rounding: "nearest-away" }), S), "3DCCCCCD");
  eq(hex(encode("0.1", S, { rounding: "toward-zero" }), S), "3DCCCCCC");
  eq(hex(encode("0.1", S, { rounding: "up" }), S), "3DCCCCCD");
  eq(hex(encode("0.1", S, { rounding: "down" }), S), "3DCCCCCC");
  // negative: the sign flips the directions
  eq(hex(encode("-0.1", S, { rounding: "toward-zero" }), S), "BDCCCCCC");
  eq(hex(encode("-0.1", S, { rounding: "up" }), S), "BDCCCCCC", "toward +infinity is toward zero for a negative value");
  eq(hex(encode("-0.1", S, { rounding: "down" }), S), "BDCCCCCD");
});

Deno.test("encode fractions: 1/3 in single 0x3EAAAAAB (toward zero 0x3EAAAAAA) and double 0x3FD5555555555555", () => {
  eq(hex(encode("1/3", S), S), "3EAAAAAB");
  eq(hex(encode("1/3", S, { rounding: "toward-zero" }), S), "3EAAAAAA");
  eq(hex(encode("1/3", D), D), "3FD5555555555555");
  eq(hex(encode("3.141592653589793", D), D), "400921FB54442D18");
});

Deno.test("encode: overflow goes to infinity or to the largest finite number, depending on the mode and the sign", () => {
  const a = encode("1e39", S); eq(hex(a, S), "7F800000"); eq(flagsOf(a), "overflow,inexact");
  eq(hex(encode("1e39", S, { rounding: "toward-zero" }), S), "7F7FFFFF");
  eq(hex(encode("-1e39", S, { rounding: "up" }), S), "FF7FFFFF");
  eq(hex(encode("-1e39", S, { rounding: "down" }), S), "FF800000");
  eq(hex(encode("1e39", S, { rounding: "down" }), S), "7F7FFFFF");
  // half: the largest is 65504 and the next step would be 65536; the midpoint 65520 rounds to even, which is 65536, so infinity
  eq(hex(encode("65519", H), H), "7BFF"); eq(flagsOf(encode("65519", H)), "inexact");
  const t = encode("65520", H); eq(hex(t, H), "7C00"); eq(flagsOf(t), "overflow,inexact");
  eq(hex(encode("65504", H), H), "7BFF"); eq(flagsOf(encode("65504", H)), "none");
});

Deno.test("encode half ties go to the even neighbour", () => {
  // 1 + 2^-11 is halfway between 0x3C00 and 0x3C01; 0x3C00 is even
  eq(hex(encode("1.00048828125", H), H), "3C00");
  // 1 + 3 x 2^-11 is halfway between 0x3C01 and 0x3C02; 0x3C02 is even
  eq(hex(encode("1.00146484375", H), H), "3C02");
  eq(encode("1.00048828125", H).rounding.decision, "tie");
});

Deno.test("encode half subnormals and underflow: 2^-24 is exact; 2^-25 is a tie that goes to zero; 1.5 x 2^-25 rounds to 2^-24", () => {
  const a = encode("0.000000059604644775390625", H); eq(hex(a, H), "0001"); eq(flagsOf(a), "none");
  const b = encode("0.0000000298023223876953125", H); eq(hex(b, H), "0000"); eq(flagsOf(b), "underflow,inexact");
  const c = encode("0.00000004470348358154296875", H); eq(hex(c, H), "0001"); eq(flagsOf(c), "underflow,inexact");
  eq(hex(encode("0.0000000298023223876953125", H, { rounding: "up" }), H), "0001");
  eq(hex(encode("-0.0000000298023223876953125", H), H), "8000", "a negative value that rounds to zero keeps its sign");
});

Deno.test("add double: 0.1 + 0.2 = 0.30000000000000004 (0x3FD3333333333334), a tie that rounds up to even", () => {
  // significands 0x1999999999999A (0.1, shifted one place to the exponent of 0.2) and 0x1999999999999A: the sum 0x26666666666667
  // has 54 bits; dropping the last bit (1) is exactly the half, and 0x13333333333333 is odd, so it goes up to ...34
  const r = add(0x3FB999999999999An, 0x3FC999999999999An, D);
  eq(hex(r, D), "3FD3333333333334"); eq(flagsOf(r), "inexact");
  eq(r.rounding.guard, "1"); eq(r.rounding.sticky, "0"); eq(r.rounding.decision, "tie"); assert(r.rounding.roundedUp, "up to even");
  eq(r.value, 0.30000000000000004);
  eq(hex(add(0x3FB999999999999An, 0x3FC999999999999An, D, { rounding: "toward-zero" }), D), "3FD3333333333333");
});

Deno.test("add single: 1.5 + 2.25 = 3.75 exactly (0x40700000)", () => {
  const r = add(0x3FC00000n, 0x40100000n, S);
  eq(hex(r, S), "40700000"); eq(flagsOf(r), "none"); eq(r.exact, "3.75");
  assert(r.a && r.b, "both operands are decoded for the display");
});

Deno.test("add single: 1 + 2^-24 is half a step above 1, so it ties back to 1 (0x3F800000); upward gives 0x3F800001", () => {
  eq(hex(add(0x3F800000n, 0x33800000n, S), S), "3F800000");
  eq(flagsOf(add(0x3F800000n, 0x33800000n, S)), "inexact");
  eq(hex(add(0x3F800000n, 0x33800000n, S, { rounding: "up" }), S), "3F800001");
});

Deno.test("add half: 1 + 2^-11 ties to 1; 65504 + 8 stays 65504; 65504 + 16 = 65520 is a tie that overflows", () => {
  eq(hex(add(0x3C00n, 0x1000n, H), H), "3C00");
  const a = add(0x7BFFn, 0x4800n, H); eq(hex(a, H), "7BFF"); eq(flagsOf(a), "inexact");
  const b = add(0x7BFFn, 0x4C00n, H); eq(hex(b, H), "7C00"); eq(flagsOf(b), "overflow,inexact");
});

Deno.test("subtract: x - x is +0 (and -0 when rounding toward -infinity); 1 - 1.5 = -0.5", () => {
  eq(hex(sub(0x3F800000n, 0x3F800000n, S), S), "00000000");
  eq(hex(sub(0x3F800000n, 0x3F800000n, S, { rounding: "down" }), S), "80000000");
  eq(hex(sub(0x3F800000n, 0x3FC00000n, S), S), "BF000000");
  eq(hex(sub(0x3F800000n, 0x3F000000n, S), S), "3F000000", "1 - 0.5 = 0.5");
});

Deno.test("signs of zero: (+0)+(-0) = +0; (-0)+(-0) = -0; (+0)+(-0) rounding down = -0", () => {
  eq(hex(add(0x00000000n, 0x80000000n, S), S), "00000000");
  eq(hex(add(0x80000000n, 0x80000000n, S), S), "80000000");
  eq(hex(add(0x00000000n, 0x80000000n, S, { rounding: "down" }), S), "80000000");
  eq(hex(add(0x00000000n, 0x3F800000n, S), S), "3F800000", "zero plus x is x");
});

Deno.test("subnormal arithmetic: 1 ulp + 1 ulp = 2 ulp; the largest subnormal + 1 ulp is the smallest normal", () => {
  const a = add(0x00000001n, 0x00000001n, S); eq(hex(a, S), "00000002"); eq(flagsOf(a), "none");
  const b = add(0x007FFFFFn, 0x00000001n, S); eq(hex(b, S), "00800000"); eq(flagsOf(b), "none");
});

Deno.test("infinity and NaN in add and subtract", () => {
  const inf = 0x7F800000n, ninf = 0xFF800000n, one = 0x3F800000n;
  eq(hex(add(inf, one, S), S), "7F800000"); eq(flagsOf(add(inf, one, S)), "none");
  eq(hex(add(inf, inf, S), S), "7F800000");
  const bad = add(inf, ninf, S); eq(hex(bad, S), "7FC00000"); eq(flagsOf(bad), "invalid");
  eq(flagsOf(sub(inf, inf, S)), "invalid");
  eq(hex(sub(inf, ninf, S), S), "7F800000", "infinity minus minus infinity");
  const q = add(0x7FC00000n, one, S); eq(hex(q, S), "7FC00000"); eq(flagsOf(q), "none");
  const s = add(0x7FA00000n, one, S); eq(hex(s, S), "7FE00000", "a signalling NaN comes out quiet"); eq(flagsOf(s), "invalid");
});

Deno.test("multiply single: 1.5 x 2.5 = 3.75 (0x40700000); the sign is the exclusive-or of the signs", () => {
  const r = mul(0x3FC00000n, 0x40200000n, S);
  eq(hex(r, S), "40700000"); eq(flagsOf(r), "none");
  eq(hex(mul(0xBFC00000n, 0x40200000n, S), S), "C0700000");
  eq(hex(mul(0xBFC00000n, 0xC0200000n, S), S), "40700000");
});

Deno.test("multiply half: 0.333251953125 x 3 = 0.999755859375, the midpoint between 0x3BFF and 0x3C00, ties to 0x3C00", () => {
  const r = mul(0x3555n, 0x4200n, H);
  eq(hex(r, H), "3C00"); eq(flagsOf(r), "inexact"); eq(r.rounding.decision, "tie");
  eq(hex(mul(0x3555n, 0x4200n, H, { rounding: "toward-zero" }), H), "3BFF");
});

Deno.test("multiply: special values and zeros", () => {
  const inf = 0x7F800000n, zero = 0x00000000n, nzero = 0x80000000n;
  const bad = mul(zero, inf, S); eq(hex(bad, S), "7FC00000"); eq(flagsOf(bad), "invalid");
  eq(hex(mul(inf, 0xC0000000n, S), S), "FF800000", "infinity x -2");
  eq(hex(mul(nzero, 0x40A00000n, S), S), "80000000", "-0 x 5 = -0");
  eq(hex(mul(zero, 0xC0A00000n, S), S), "80000000", "+0 x -5 = -0");
  eq(flagsOf(mul(0x7FC00000n, 0x3F800000n, S)), "none");
});

Deno.test("multiply: overflow, and the results that land in the subnormal range", () => {
  const big = mul(0x7F7FFFFFn, 0x40000000n, S);           // largest x 2
  eq(hex(big, S), "7F800000"); eq(flagsOf(big), "overflow,inexact");
  eq(hex(mul(0x7F7FFFFFn, 0x40000000n, S, { rounding: "toward-zero" }), S), "7F7FFFFF");
  // smallest normal x 0.5 = 2^-127, which is exactly representable as a subnormal: no underflow flag
  const a = mul(0x00800000n, 0x3F000000n, S); eq(hex(a, S), "00400000"); eq(flagsOf(a), "none");
  // smallest subnormal x 0.5 = 2^-150, a tie between 0 and 2^-149: even is 0
  const b = mul(0x00000001n, 0x3F000000n, S); eq(hex(b, S), "00000000"); eq(flagsOf(b), "underflow,inexact");
  eq(hex(mul(0x00000001n, 0x3F000000n, S, { rounding: "up" }), S), "00000001");
});

Deno.test("each operation lists its working, with no banned words", () => {
  const all = [encode("0.1", S), add(0x3FB999999999999An, 0x3FC999999999999An, D), sub(0x3F800000n, 0x3FC00000n, S), mul(0x3FC00000n, 0x40200000n, S), add(0x7F800000n, 0xFF800000n, S)];
  for (const r of all) {
    assert(Array.isArray(r.steps) && r.steps.length >= 3, "has steps");
    for (const s of r.steps) assert(!/\b(simply|obviously|trivially)\b/i.test(`${s.label} ${s.detail ?? ""}`), `banned word in: ${s.label}`);
  }
  assert(add(0x3FC00000n, 0x40100000n, S).steps.some((s) => /align/i.test(s.label)), "addition shows the alignment step");
});

// ---- the machine's own arithmetic as a second opinion (round to nearest, ties to even) ----
const f32 = new Float32Array(3), u32 = new Uint32Array(f32.buffer);
const f64 = new Float64Array(3), u64 = new BigUint64Array(f64.buffer);
let seed = 12345;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed; };
const rnd32 = () => rnd();
const rnd64 = () => (BigInt(rnd()) << 32n) | BigInt(rnd());
const usable32 = (p) => ((p >>> 23) & 0xFF) !== 0xFF;
const usable64 = (p) => ((p >> 52n) & 0x7FFn) !== 0x7FFn;

Deno.test("single: 3000 random additions, subtractions and multiplications match the machine bit for bit", () => {
  let n = 0;
  while (n < 3000) {
    let a = rnd32(), b = rnd32();
    if (n % 3 === 0) b = (a ^ (rnd32() & 0xFF)) >>> 0;                         // nearly equal operands: cancellation
    if (n % 5 === 0) { a = (a & 0x807FFFFF) >>> 0; }                           // subnormal or zero operand
    if (n % 7 === 0) { a = ((a & 0x807FFFFF) | (((rnd32() % 24) + 115) << 23)) >>> 0; b = ((b & 0x807FFFFF) | (((rnd32() % 24) + 115) << 23)) >>> 0; }   // exponents close together
    if (!usable32(a) || !usable32(b)) continue;
    n++;
    f32[0] = new Float32Array(new Uint32Array([a]).buffer)[0]; f32[1] = new Float32Array(new Uint32Array([b]).buffer)[0];
    for (const [name, op, ref] of [["add", add, f32[0] + f32[1]], ["sub", sub, f32[0] - f32[1]], ["mul", mul, f32[0] * f32[1]]]) {
      f32[2] = ref;
      const want = u32[2], got = Number(op(BigInt(a), BigInt(b), S).pattern);
      if (Number.isNaN(f32[2])) continue;
      assert(got === want, `${name} 0x${a.toString(16)} 0x${b.toString(16)}: want 0x${want.toString(16)}, got 0x${got.toString(16)}`);
    }
  }
});

Deno.test("double: 3000 random additions, subtractions and multiplications match the machine bit for bit", () => {
  let n = 0;
  while (n < 3000) {
    let a = rnd64(), b = rnd64();
    if (n % 3 === 0) b = a ^ (rnd64() & 0xFFFFn);
    if (n % 5 === 0) a = a & 0x800FFFFFFFFFFFFFn;
    if (n % 7 === 0) { const ex = (x) => (x & 0x800FFFFFFFFFFFFFn) | (BigInt((rnd() % 60) + 990) << 52n); a = ex(a); b = ex(b); }
    if (!usable64(a) || !usable64(b)) continue;
    n++;
    u64[0] = a; u64[1] = b;
    for (const [name, op, ref] of [["add", add, f64[0] + f64[1]], ["sub", sub, f64[0] - f64[1]], ["mul", mul, f64[0] * f64[1]]]) {
      f64[2] = ref;
      const want = u64[2], got = op(a, b, D).pattern;
      if (Number.isNaN(f64[2])) continue;
      assert(got === want, `${name} 0x${a.toString(16)} 0x${b.toString(16)}: want 0x${want.toString(16)}, got 0x${got.toString(16)}`);
    }
  }
});

Deno.test("single and double: encoding a decimal matches the machine's own conversion", () => {
  for (const text of ["0.1", "0.2", "0.3", "1e-45", "1.17549435e-38", "3.4028235e38", "16777217", "2.5e-3", "123456.789", "-7.7e-20", "1e-320", "4.9e-324", "1.7976931348623157e308"]) {
    f64[0] = Number(text); f32[0] = Number(text);
    eq(encode(text, D).pattern, u64[0], `double ${text}`);
    eq(encode(text, S).pattern, BigInt(u32[0]), `single ${text}`);
  }
});
