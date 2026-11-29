// HF4.1: fixed-point (Qm.n) encode, decode, add, subtract, multiply. Run: quarto run tools/shared/test/run.js
// In a signed Qm.n the m integer bits include the sign bit, so Q1.15 is 16 bits and Q4.4 is 8 bits.
// Every expected value below was worked out by hand; the working is in the comment beside it.
import { makeFormat, fxRange, fxDecode, fxEncode, fxAdd, fxSub, fxMul } from "../../src/logic/fixedpoint.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m} expected ${b}, got ${a}`);
const hex = (x, digits = 2) => x.pattern.toString(16).toUpperCase().padStart(digits, "0");

const Q44 = makeFormat(4, 4, true), UQ44 = makeFormat(4, 4, false), Q115 = makeFormat(1, 15, true);

Deno.test("formats: width is m + n, names, and the refusals", () => {
  eq(Q44.width, 8); eq(Q44.name, "Q4.4"); eq(UQ44.name, "UQ4.4"); eq(Q115.width, 16); eq(Q115.name, "Q1.15");
  assert(makeFormat(0, 4, true).error, "a signed format needs the sign bit, so m of at least 1");
  assert(!makeFormat(0, 8, false).error, "unsigned with no integer bits is fine (UQ0.8)");
  assert(makeFormat(0, 0, false).error, "no bits at all");
  assert(makeFormat(40, 30, true).error, "70 bits is over the 64-bit limit");
  assert(makeFormat(2.5, 4, true).error, "whole numbers only");
  assert(makeFormat(-1, 4, true).error, "no negative counts");
});

Deno.test("range and resolution: Q4.4, UQ4.4 and Q1.15", () => {
  // Q4.4: raw -128..127, each step 1/16, so -8 .. 127/16 = 7.9375
  const a = fxRange(Q44);
  eq(a.minRaw, -128n); eq(a.maxRaw, 127n); eq(a.min, "-8"); eq(a.max, "7.9375"); eq(a.resolution, "0.0625");
  // UQ4.4: raw 0..255, so 0 .. 255/16 = 15.9375
  const b = fxRange(UQ44);
  eq(b.minRaw, 0n); eq(b.maxRaw, 255n); eq(b.min, "0"); eq(b.max, "15.9375");
  // Q1.15: raw -32768..32767 over 2^15: -1 .. 1 - 2^-15 = 0.999969482421875; step 2^-15 = 0.000030517578125
  const c = fxRange(Q115);
  eq(c.min, "-1"); eq(c.max, "0.999969482421875"); eq(c.resolution, "0.000030517578125");
});

Deno.test("decode, Q4.4: 0x58 = 5.5, 0xB4 = -4.75 (and 11.25 unsigned)", () => {
  // 0x58 = 0101 1000: raw 88, 88/16 = 5.5
  const a = fxDecode(Q44, 0x58n);
  eq(a.value, "5.5"); eq(a.raw, 88n); eq(a.bits, "01011000"); eq(a.intBits, "0101"); eq(a.fracBits, "1000");
  // 0xB4 = 1011 0100: -8 + 2 + 1 + 0.25 = -4.75 (raw 180 - 256 = -76, and -76/16 = -4.75)
  const b = fxDecode(Q44, 0xB4n);
  eq(b.value, "-4.75"); eq(b.raw, -76n);
  eq(b.terms.map((t) => t.weight).join(" "), "-8 4 2 1 0.5 0.25 0.125 0.0625");
  eq(b.terms.map((t) => t.bit).join(""), "10110100");
  // the same 0xB4 read as unsigned: 180/16 = 11.25
  const c = fxDecode(UQ44, 0xB4n);
  eq(c.value, "11.25"); eq(c.raw, 180n);
  eq(c.terms.map((t) => t.weight).join(" "), "8 4 2 1 0.5 0.25 0.125 0.0625");
});

Deno.test("decode, Q1.15: 0x4000 = 0.5, 0x8000 = -1, 0x7FFF = 32767/32768", () => {
  eq(fxDecode(Q115, 0x4000n).value, "0.5");
  eq(fxDecode(Q115, 0x8000n).value, "-1");
  eq(fxDecode(Q115, 0x7FFFn).value, "0.999969482421875");
  eq(fxDecode(Q115, 0xFFFFn).value, "-0.000030517578125", "all ones is the smallest step below zero");
});

Deno.test("encode 3.14159 in Q4.4: x 16 = 50.26544, which rounds to 50, so 3.125 (0x32)", () => {
  const e = fxEncode(Q44, "3.14159");
  assert(e.ok, "fits"); eq(e.raw, 50n); eq(hex(e), "32"); eq(e.bits, "00110010"); eq(e.value, "3.125");
  eq(e.error, "-0.01659", "3.125 - 3.14159"); assert(e.inexact, "inexact");
  assert(e.steps.length >= 3, "the working is shown");
});

Deno.test("encode -2.3 in Q4.4: x 16 = -36.8; nearest gives -37 (0xDB = -2.3125), toward zero gives -36 (0xDC = -2.25)", () => {
  // -37: 37 = 0010 0101, invert 1101 1010, add 1 = 1101 1011 = 0xDB
  const n = fxEncode(Q44, "-2.3");
  eq(n.raw, -37n); eq(hex(n), "DB"); eq(n.value, "-2.3125"); eq(n.error, "-0.0125", "-2.3125 + 2.3");
  const z = fxEncode(Q44, "-2.3", { rounding: "toward-zero" });
  eq(z.raw, -36n); eq(hex(z), "DC"); eq(z.value, "-2.25"); eq(z.error, "0.05", "-2.25 + 2.3");
  eq(fxEncode(Q44, "-2.3", { rounding: "down" }).raw, -37n, "down is toward -infinity");
  eq(fxEncode(Q44, "-2.3", { rounding: "up" }).raw, -36n, "up is toward +infinity");
});

Deno.test("encode ties in Q4.4: 1/32 -> 0.5 -> 0; 3/32 -> 1.5 -> 2; 5/32 -> 2.5 -> 2 (nearest even)", () => {
  eq(fxEncode(Q44, "0.03125").raw, 0n);
  eq(fxEncode(Q44, "0.09375").raw, 2n);
  eq(fxEncode(Q44, "0.15625").raw, 2n);
  eq(fxEncode(Q44, "0.03125", { rounding: "nearest-away" }).raw, 1n);
  eq(fxEncode(Q44, "0.09375", { rounding: "down" }).raw, 1n);
});

Deno.test("encode an exact value: 0.3125 = 5/16 is not rounded", () => {
  const e = fxEncode(Q44, "0.3125");
  eq(e.raw, 5n); assert(!e.inexact, "exact"); eq(e.error, "0");
});

Deno.test("encode a fraction: 1/3 in Q4.4 is 16/3 = 5.33, so 5 (0.3125), error about -0.0208", () => {
  const e = fxEncode(Q44, "1/3");
  eq(e.raw, 5n); eq(e.value, "0.3125"); eq(e.error, "≈-0.020833333333");
});

Deno.test("encode refuses what does not fit, including a value that only overflows after rounding", () => {
  assert(fxEncode(Q44, "8").overflow, "8 is above 7.9375");
  assert(fxEncode(Q44, "-8.1").overflow, "below -8");
  const ok = fxEncode(Q44, "-8"); assert(ok.ok, "-8 fits"); eq(ok.raw, -128n); eq(ok.bits, "10000000");
  assert(fxEncode(Q44, "7.97").overflow, "7.97 x 16 = 127.52 rounds to 128, one past the largest raw 127");
  assert(fxEncode(Q44, "7.96875").overflow, "x 16 = 127.5, a tie, and the even neighbour is 128");
  assert(fxEncode(Q44, "7.96875", { rounding: "toward-zero" }).ok, "toward zero keeps 127");
  assert(fxEncode(UQ44, "-0.5").overflow, "unsigned has no negative values");
  const top = fxEncode(UQ44, "15.9375"); eq(top.raw, 255n); eq(hex(top), "FF");
  assert(typeof fxEncode(Q44, "8").message === "string" && fxEncode(Q44, "8").message.length > 10, "says why");
});

Deno.test("encode: empty and unreadable text", () => {
  assert(fxEncode(Q44, "").empty, "empty");
  assert(fxEncode(Q44, "abc").error, "not a number");
  assert(fxEncode(Q44, "1/0").error, "zero denominator");
});

Deno.test("add, Q4.4: 5.5 + 3.0 = 8.5 overflows; wraps to 0x88 = -7.5, saturates to 0x7F = 7.9375", () => {
  // raw 88 + 48 = 136, over 127. Wrapped: 136 - 256 = -120, so -120/16 = -7.5 (0x88)
  const w = fxAdd(Q44, 0x58n, 0x30n);
  assert(w.overflow, "overflow"); eq(w.exact, "8.5"); eq(hex(w), "88"); eq(w.value, "-7.5");
  const s = fxAdd(Q44, 0x58n, 0x30n, { overflow: "saturate" });
  assert(s.overflow, "still flagged"); eq(hex(s), "7F"); eq(s.value, "7.9375");
  const ok = fxAdd(Q44, 0x58n, 0x10n);   // 5.5 + 1.0 = 6.5 = 0x68
  assert(!ok.overflow, "fits"); eq(hex(ok), "68"); eq(ok.value, "6.5");
});

Deno.test("subtract, Q4.4: 5.5 - 7.0 = -1.5 = 0xE8; unsigned 1.0 - 2.0 underflows", () => {
  // raw 88 - 112 = -24, and 256 - 24 = 232 = 0xE8
  const d = fxSub(Q44, 0x58n, 0x70n);
  assert(!d.overflow, "fits"); eq(d.raw, -24n); eq(hex(d), "E8"); eq(d.value, "-1.5");
  // unsigned: 16 - 32 = -16, which wraps to 240 = 0xF0 (15.0), or saturates to 0
  const u = fxSub(UQ44, 0x10n, 0x20n);
  assert(u.overflow, "below zero"); eq(u.exact, "-1"); eq(hex(u), "F0"); eq(u.value, "15");
  const us = fxSub(UQ44, 0x10n, 0x20n, { overflow: "saturate" });
  eq(hex(us), "00");
  // most negative minus one: -8 - 0.0625 wraps to the largest value
  const m = fxSub(Q44, 0x80n, 0x01n);
  assert(m.overflow, "overflow"); eq(hex(m), "7F");
});

Deno.test("multiply, Q4.4, exact: 2.5 x 1.5 = 3.75 (0x3C); -2.5 x 1.5 = -3.75 (0xC4)", () => {
  // raw 40 x 24 = 960 (a Q8.8 value, 960/256 = 3.75); 960 / 16 = 60 exactly; 60 = 0011 1100 = 0x3C
  const a = fxMul(Q44, 0x28n, 0x18n);
  eq(a.productRaw, 960n); eq(a.exact, "3.75"); assert(!a.inexact && !a.overflow, "exact, fits"); eq(hex(a), "3C"); eq(a.value, "3.75");
  // -40 x 24 = -960, / 16 = -60; 256 - 60 = 196 = 0xC4
  const b = fxMul(Q44, 0xD8n, 0x18n);
  eq(b.productRaw, -960n); eq(hex(b), "C4"); eq(b.value, "-3.75");
});

Deno.test("multiply, Q4.4, rounded: 0.3125 x 0.3125 = 25/256 = 0.09765625, and 25/16 = 1 remainder 9", () => {
  const near = fxMul(Q44, 0x05n, 0x05n);                    // 9 > 8: round up to 2 = 0.125
  eq(near.productRaw, 25n); eq(near.exact, "0.09765625"); assert(near.inexact, "inexact");
  eq(near.raw, 2n); eq(hex(near), "02"); eq(near.value, "0.125");
  eq(near.rounding.dropped, "1001", "the four discarded bits, 9");
  eq(near.rounding.guard, "1"); eq(near.rounding.sticky, "1"); eq(near.rounding.decision, "above");
  eq(fxMul(Q44, 0x05n, 0x05n, { rounding: "down" }).raw, 1n);
  eq(fxMul(Q44, 0x05n, 0x05n, { rounding: "toward-zero" }).raw, 1n);
  eq(fxMul(Q44, 0x05n, 0x05n, { rounding: "up" }).raw, 2n);
});

Deno.test("multiply, Q4.4, ties: 0.25 x 0.125 -> 8/16 = 0.5; 0.25 x 0.375 -> 24/16 = 1.5", () => {
  const t = fxMul(Q44, 0x04n, 0x02n);                       // raw 8: dropped bits 1000, guard 1, sticky 0, exactly half
  eq(t.productRaw, 8n); eq(t.rounding.dropped, "1000"); eq(t.rounding.guard, "1"); eq(t.rounding.sticky, "0"); eq(t.rounding.decision, "tie");
  eq(t.raw, 0n, "nearest even: 0 is even");
  eq(fxMul(Q44, 0x04n, 0x02n, { rounding: "nearest-away" }).raw, 1n);
  eq(fxMul(Q44, 0x04n, 0x02n, { rounding: "up" }).raw, 1n);
  eq(fxMul(Q44, 0x04n, 0x06n).raw, 2n, "1.5: 2 is even");
  eq(fxMul(Q44, 0x04n, 0x06n, { rounding: "down" }).raw, 1n);
});

Deno.test("multiply, Q4.4, negative rounded: -0.3125 x 0.3125 = -25/256; -25/16 = -2 remainder 7, below the half", () => {
  // -25 in 16 bits is 1111 1111 1110 0111: the low four bits are 0111, which is 7
  const n = fxMul(Q44, 0xFBn, 0x05n);                       // 0xFB = -5
  eq(n.productRaw, -25n); eq(n.rounding.dropped, "0111"); eq(n.rounding.guard, "0"); eq(n.rounding.sticky, "1"); eq(n.rounding.decision, "below");
  eq(n.raw, -2n); eq(hex(n), "FE"); eq(n.value, "-0.125");
  eq(fxMul(Q44, 0xFBn, 0x05n, { rounding: "toward-zero" }).raw, -1n);
  eq(fxMul(Q44, 0xFBn, 0x05n, { rounding: "up" }).raw, -1n);
  eq(fxMul(Q44, 0xFBn, 0x05n, { rounding: "down" }).raw, -2n);
});

Deno.test("multiply, Q4.4, overflow: 5.5 x 1.5 = 8.25 (raw 2112 / 16 = 132, over 127)", () => {
  const w = fxMul(Q44, 0x58n, 0x18n);
  eq(w.productRaw, 2112n); eq(w.exact, "8.25"); assert(w.overflow, "overflow");
  eq(hex(w), "84"); eq(w.value, "-7.75", "132 - 256 = -124, and -124/16 = -7.75");
  eq(hex(fxMul(Q44, 0x58n, 0x18n, { overflow: "saturate" })), "7F");
});

Deno.test("multiply, Q1.15: 0.5 x 0.5 = 0.25 (0x2000); -1 x -1 = +1 does not fit, saturates to 0x7FFF", () => {
  // 0x4000 x 0x4000 = 2^28; 2^28 / 2^15 = 2^13 = 0x2000
  const q = fxMul(Q115, 0x4000n, 0x4000n);
  eq(hex(q, 4), "2000"); eq(q.value, "0.25"); assert(!q.inexact && !q.overflow, "exact");
  // 0x8000 x 0x8000 = (-2^15)^2 = 2^30; 2^30 / 2^15 = 2^15 = 32768, one more than 32767
  const m = fxMul(Q115, 0x8000n, 0x8000n);
  assert(m.overflow, "overflow"); eq(m.exact, "1"); eq(hex(m, 4), "8000", "wraps to -1"); eq(m.value, "-1");
  const s = fxMul(Q115, 0x8000n, 0x8000n, { overflow: "saturate" });
  eq(hex(s, 4), "7FFF"); eq(s.value, "0.999969482421875");
});

Deno.test("multiply, UQ4.4: 15.9375 x 15.9375 = 254.0039 does not fit in 0..15.9375", () => {
  // 255 x 255 = 65025; 65025 / 16 = 4064 remainder 1; 4064 is over 255
  const m = fxMul(UQ44, 0xFFn, 0xFFn);
  eq(m.productRaw, 65025n); assert(m.overflow, "overflow");
  eq(hex(fxMul(UQ44, 0xFFn, 0xFFn, { overflow: "saturate" })), "FF");
});

Deno.test("every operation lists its working, and the words used avoid the banned ones", () => {
  const all = [fxEncode(Q44, "3.14159"), fxAdd(Q44, 0x58n, 0x30n), fxSub(Q44, 0x58n, 0x70n), fxMul(Q44, 0x05n, 0x05n)];
  for (const r of all) {
    assert(Array.isArray(r.steps) && r.steps.length >= 3, "has steps");
    for (const s of r.steps) assert(!/\b(simply|obviously|trivially)\b/i.test(`${s.label} ${s.detail ?? ""}`), `banned word in: ${s.label}`);
  }
});
