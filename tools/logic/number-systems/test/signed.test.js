// N1.3: the Signed task's worked steps. Every pattern is compared with numbers.js (the old model, a separate implementation);
// the examples are worked by hand (comments).
import { signedWorked, weighed } from "../src/worked/signed.js";
import { stepsNode } from "../src/view/steps.js";
import { toHtml } from "../src/view/vnode.js";
import { encode, decode, rangeFor, SYSTEMS, toBits } from "../src/numbers.js";
import { STEP_KEYS } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m}\nexpected ${b}\n     got ${a}`);
const has = (s, t, m = "") => assert(s.includes(t), `${m} missing ${t} in ${s}`);
const bitsOf = (a) => a.answer.lines.map((l) => (l.fits ? l.text.replace(/ /g, "") : "-"));
const keys = (r) => r.steps.map((s) => s.key).join(",");
const rowsOf = (html) => [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/g)].map((c) => c[1].replace(/<[^>]+>/g, "")));

Deno.test("every 8-bit pattern in 4 systems reads the same as numbers.js, and the check agrees", () => {
  for (const system of SYSTEMS) {
    for (let p = 0; p < 256; p++) {
      const b = toBits(BigInt(p), 8);
      const r = signedWorked({ text: b, base: 2, width: 8, system });
      const d = decode(BigInt(p), 8, system);
      eq(r.answer.value, d.value, `${system} ${b}`);
      assert(r.check.ok, `check ${system} ${b}`);
      eq(r.check.text, d.value);
      // the same pattern typed in hex
      const h = signedWorked({ text: p.toString(16), base: 16, width: 8, system });
      eq(h.answer.value, d.value, `hex ${system} ${b}`);
      for (const s of r.steps) assert(STEP_KEYS.includes(s.key), `no string for ${s.key}`);
    }
  }
});

Deno.test("every value near the 8-bit range encodes to numbers.js's bits; a value that fits nowhere says so", () => {
  for (let v = -300; v <= 300; v++) {
    const r = signedWorked({ text: String(v), base: 10, width: 8 });
    const want = SYSTEMS.map((s) => { const e = encode(BigInt(v), 8, s); return e.ok ? e.bits : "-"; });
    eq(bitsOf(r).join(" "), want.join(" "), `value ${v}`);
    if (want.some((w) => w !== "-")) assert(r.check.ok, `check ${v}`); else eq(r.check, null);
    eq(r.steps[0].key, "range");
  }
});

Deno.test("all 4-bit patterns also agree (every width path), widths 1 to 6 for two's complement", () => {
  for (let n = 1; n <= 6; n++) for (let p = 0; p < 1 << n; p++) for (const system of SYSTEMS) {
    const r = signedWorked({ text: toBits(BigInt(p), n), base: 2, width: n, system });
    eq(r.answer.value, decode(BigInt(p), n, system).value, `${n} ${p} ${system}`);
    assert(r.check.ok);
  }
  for (let n = 1; n <= 6; n++) { const { min, max } = rangeFor(n, "twos"); for (let v = Number(min); v <= Number(max); v++) eq(signedWorked({ text: String(v), base: 10, width: n }).answer.lines[3].text.replace(/ /g, ""), encode(BigInt(v), n, "twos").bits); }
});

Deno.test("encode -45 in 8 bits, hand-worked: 45 = 0010 1101; sign-magnitude 1010 1101; invert 1101 0010; add 1 1101 0011", () => {
  const r = signedWorked({ text: "-45", base: 10, width: 8 });
  eq(keys(r), "range,magnitude,signBit,invert,addOne,weights");
  eq(r.steps[0].result, "-45 fits in Sign-magnitude, Ones' complement, Two's complement; does not fit in Unsigned");
  eq(r.steps[1].result, "45 = 0010 1101");
  eq(r.steps[2].result, "= 1010 1101");
  eq(r.steps[3].result, "= 1101 0010");
  eq(r.steps[4].result, "1101 0010 + 1 = 1101 0011");
  eq(bitsOf(r).join(" "), "- 10101101 11010010 11010011");
  const w = r.steps[5].rows.map((x) => x.text);
  eq(w.join("|"), "-(32 + 8 + 4 + 1) = -45|-127 + 64 + 16 + 2 = -45|-128 + 64 + 16 + 2 + 1 = -45");
  assert(r.check.ok);
});

Deno.test("encode: a value of 0 or more, and values that fit only some systems", () => {
  const p = signedWorked({ text: "76", base: 10, width: 8 });   // 76 = 64 + 8 + 4 = 0100 1100, the same in all four
  eq(keys(p), "range,magnitude,sameBits,weights");
  eq(bitsOf(p).join(" "), "01001100 01001100 01001100 01001100");
  const m = signedWorked({ text: "-128", base: 10, width: 8 });   // only two's complement: 1000 0000 (invert 0111 1111, add 1)
  eq(bitsOf(m).join(" "), "- - - 10000000");
  eq(keys(m), "range,magnitude,invert,addOne,weights");
  eq(m.steps[0].result, "-128 fits in Two's complement; does not fit in Unsigned, Sign-magnitude, Ones' complement");
  const u = signedWorked({ text: "200", base: 10, width: 8 });   // 200 = 128 + 64 + 8: fits unsigned only
  eq(bitsOf(u).join(" "), "11001000 - - -");
  const none = signedWorked({ text: "300", base: 10, width: 8 });
  eq(keys(none), "range"); eq(none.check, null); eq(none.answer.lines.every((l) => !l.fits), true);
  const z = signedWorked({ text: "-0", base: 10, width: 4 });   // -0 as a value is 0
  eq(bitsOf(z).join(" "), "0000 0000 0000 0000");
});

Deno.test("decode 1011 0100 as two's complement, hand-worked: sign bit 1; invert 0100 1011; add 1 0100 1100 = 76, so -76; weights -128 + 32 + 16 + 4", () => {
  const r = signedWorked({ text: "10110100", base: 2, width: 8, system: "twos" });
  eq(keys(r), "lookSign,invertAll,addOne,readMagnitude,weights");   // the 8 typed bits are the pattern, so no "pattern" step
  eq(keys(signedWorked({ text: "B4", base: 16, width: 8, system: "twos" })).split(",")[0], "pattern");
  eq(r.steps[0].result, "1, so the number is negative");
  eq(r.steps[1].result, "= 0100 1011");
  eq(r.steps[3].result, "0100 1100 = 76, so the value is -76");
  eq(r.steps[4].rows[0].text, "-128 + 32 + 16 + 4 = -76");
  eq(r.answer.value, "-76");
});

Deno.test("sign extension: 4-bit 1011 to 8 bits is 1111 1011 in two's complement; sign-magnitude moves the sign bit", () => {
  const t = signedWorked({ text: "1011", base: 2, width: 4, system: "twos", extend: 8 });   // -5 in both
  eq(t.answer.lines[1].text, "1111 1011"); eq(t.answer.lines[1].label, "Extended to 8 bits");
  eq(t.steps.at(-1).rows.map((r) => r.text).join("|"), "-8 + 2 + 1 = -5|-128 + 64 + 32 + 16 + 8 + 2 + 1 = -5");
  assert(t.check.ok);
  const s = signedWorked({ text: "1101", base: 2, width: 4, system: "signmag", extend: 8 });   // -5: sign, then 101
  eq(s.answer.lines[1].text, "1000 0101"); eq(s.answer.value, "-5"); assert(s.check.ok);
  const o = signedWorked({ text: "0101", base: 2, width: 4, system: "ones", extend: 6 });
  eq(o.answer.lines[1].text, "00 0101");
  // every pattern keeps its value when extended, in every system
  for (const system of SYSTEMS) for (let p = 0; p < 32; p++) {
    const r = signedWorked({ text: toBits(BigInt(p), 5), base: 2, width: 5, system, extend: 9 });
    assert(r.check.ok, `${system} ${p}`);
    eq(decode(BigInt("0b" + r.answer.lines[1].text.replace(/ /g, "")), 9, system).value, decode(BigInt(p), 5, system).value, `${system} ${p}`);
  }
});

Deno.test("negative zero in sign-magnitude and ones' complement is named; weights text", () => {
  const a = signedWorked({ text: "10000000", base: 2, width: 8, system: "signmag" });
  eq(a.answer.lines[0].text, "0 (negative zero)"); assert(a.check.ok);
  has(a.steps.find((s) => s.key === "readMagnitude").result, "(negative zero)");
  const b = signedWorked({ text: "FF", base: 16, width: 8, system: "ones" });
  eq(b.answer.lines[0].text, "0 (negative zero)");
  eq(weighed("1111", "ones").text, "-7 + 4 + 2 + 1 = 0");
  eq(weighed("0000", "twos").text, "0 = 0");
  eq(weighed("1", "ones").value, 0n);
});

Deno.test("errors and empty input", () => {
  eq(signedWorked({ text: "", base: 10, width: 8 }).empty, true);
  has(signedWorked({ text: "5", base: 10, width: 0 }).error, "width");
  has(signedWorked({ text: "-1", base: 2, width: 8 }).error, "sign");
  has(signedWorked({ text: "1 1111 1111", base: 2, width: 8, system: "twos" }).error, "needs 9 bits");
  has(signedWorked({ text: "1011", base: 2, width: 4, system: "twos", extend: 4 }).error, "larger than 4");
  has(signedWorked({ text: "1011", base: 2, width: 4, system: "twos", extend: NaN }).error, "larger than 4");
  has(signedWorked({ text: "1011", base: 2, width: 4, system: "twos", extend: 33 }).error, "up to 32");
  eq(signedWorked({ text: "1011", base: 2, width: 4, system: "twos", extend: null }).answer.lines.length, 1);
});

Deno.test("32 bits is exact", () => {
  const r = signedWorked({ text: "-2147483648", base: 10, width: 32 });
  eq(bitsOf(r)[3], "1" + "0".repeat(31)); assert(r.check.ok);
  const d = signedWorked({ text: "FFFFFFFF", base: 16, width: 32, system: "twos" });
  eq(d.answer.value, "-1");
});

Deno.test("drawing: range table, bit lines and weights lines", () => {
  const r = signedWorked({ text: "-45", base: 10, width: 8 });
  const html = toHtml(stepsNode(r.steps));
  eq(JSON.stringify(rowsOf(html).slice(0, 5)), JSON.stringify([["System", "Smallest", "Largest", "Fits"], ["Unsigned", "0", "255", "no"], ["Sign-magnitude", "-127", "127", "yes"], ["Ones' complement", "-127", "127", "yes"], ["Two's complement", "-128", "127", "yes"]]));
  has(html, "Check the range for 8 bits"); has(html, "Add 1 (two&#39;s complement)".replace("&#39;", "'"));
  has(html, "1101 0010 + 1 = 1101 0011");
  has(html, "-128 + 64 + 16 + 2 + 1 = -45");
  const dec = toHtml(stepsNode(signedWorked({ text: "1011", base: 2, width: 4, system: "twos", extend: 8 }).steps));
  has(dec, "Sign extension: copy the leftmost bit into the 4 new bits"); has(dec, "1011 → 1111 1011"); has(dec, "Extended to 8 bits");
});

Deno.test("typed spaces, underscores and prefixes are accepted; short binary is padded and shows the pattern step", () => {
  const a = signedWorked({ text: "0b1011 0100", base: 2, width: 8, system: "twos" });
  eq(a.answer.value, "-76"); eq(keys(a).split(",")[0], "lookSign");
  const b = signedWorked({ text: "0x B_4", base: 16, width: 8, system: "twos" });
  eq(b.steps[0].result, "B4₁₆ = 1011 0100");
  const c = signedWorked({ text: "101", base: 2, width: 8, system: "twos" });   // padded: 0000 0101
  eq(c.steps[0].result, "101₂ = 0000 0101"); eq(c.answer.value, "5");
});
