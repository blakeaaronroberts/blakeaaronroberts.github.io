// N1.1: worked steps for Convert (expansion, division ladder, multiplication, grouping). Run: quarto run tools/logic/number-systems/test/run.js
// Every expected step below was worked out by hand (the working is in the comment). Steps come from the computation, not from text.
import { convertWorked } from "../src/worked/convert.js";
import { say, STEP_KEYS, UI } from "../src/strings.js";
import { numeralText } from "../../../shared/src/logic/positional.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m} expected ${b}, got ${a}`);
const keys = (r) => r.steps.map((s) => s.key).join(",");
const step = (r, k) => r.steps.find((s) => s.key === k);

Deno.test("base 16 to decimal: expansion, 2A.C = 32 + 10 + 0.75 = 42.75", () => {
  const r = convertWorked("2A.C", 16, 10);
  eq(r.answer.text, "42.75"); eq(keys(r), "expand,sum");
  const rows = step(r, "expand").rows;
  eq(rows.map((x) => `${x.digit}:${x.value}:${x.exp}:${x.term}`).join(" "), "2:2:1:32 A:10:0:10 C:12:-1:0.75");
  eq(step(r, "sum").rows.map((x) => x.term).join("+"), "32+10+0.75");
  eq(step(r, "sum").result, "42.75\u2081\u2080"); eq(r.check.ok, true); eq(r.check.text, "42.75");
});

Deno.test("decimal 156 to base 16: ladder 156 = 9*16 + 12, 9 = 0*16 + 9, read upward 9C", () => {
  const r = convertWorked("156", 10, 16);
  eq(r.answer.text, "9C"); eq(keys(r), "divide,readUp");
  const rows = step(r, "divide").rows;
  eq(rows.map((x) => `${x.dividend}/${x.quotient}r${x.remainder}${x.digit}`).join(" "), "156/9r12C 9/0r99");
  eq(step(r, "readUp").result, "9C₁₆");
  eq(r.check.ok, true); eq(r.check.text, "156");
  eq(convertWorked("0", 10, 2).answer.text, "0");
});

Deno.test("decimal 0.3 to base 2: 0.0(1001), the 0.6 of row 5 was seen at row 2", () => {
  const r = convertWorked("0.3", 10, 2);
  eq(r.answer.text, "0.0(1001)"); eq(keys(r), "multiply,readDown,repeats");
  const rows = step(r, "multiply").rows;
  eq(rows.map((x) => `${x.before}>${x.product}>${x.digit}`).join(" "), "0.3>0.6>0 0.6>1.2>1 0.2>0.4>0 0.4>0.8>0 0.8>1.6>1");
  eq(step(r, "repeats").params.k, 2);
  eq(step(r, "readDown").result, "0.0(1001)₂");
  eq(r.check.ok, true); eq(r.check.exact, true);
});

Deno.test("a mixed number: 45.25 decimal to binary is 101101.01, to hex 2D.4", () => {
  const r = convertWorked("45.25", 10, 2);
  eq(r.answer.text, "101101.01"); eq(keys(r), "divide,readUp,multiply,readDown");
  eq(convertWorked("45.25", 10, 16).answer.text, "2D.4");
  eq(convertWorked("-45.25", 10, 16).answer.text, "-2D.4");
  eq(convertWorked("2D.4", 16, 2).answer.text, "101101.01");
});

Deno.test("binary to hex and octal by groups: 10110110.1 = B6.8 = 266.4 = 182.5", () => {
  const h = convertWorked("10110110.1", 2, 16);
  eq(h.answer.text, "B6.8"); eq(keys(h), "pad,group");
  eq(step(h, "pad").params.fracPad, 3); eq(step(h, "pad").params.intPad, 0);
  eq(step(h, "pad").result, "10110110.1000₂");
  eq(step(h, "group").rows.map((x) => `${x.part}:${x.bits}:${x.digit}`).join(" "), "int:1011:B int:0110:6 frac:1000:8");
  eq(step(h, "group").params.k, 4);
  const o = convertWorked("10110110.1", 2, 8);
  eq(o.answer.text, "266.4"); eq(step(o, "group").rows.map((x) => x.bits).join(" "), "010 110 110 100");
  eq(step(o, "pad").params.intPad, 1);
  eq(convertWorked("10110110.1", 2, 10).answer.text, "182.5"); eq(keys(convertWorked("10110110.1", 2, 10)), "expand,sum");
  eq(h.check.ok, true); eq(o.check.ok, true);
});

Deno.test("hex to binary splits each digit into 4 bits; hex to octal goes through binary", () => {
  const b = convertWorked("B6.8", 16, 2);
  eq(b.answer.text, "10110110.1"); eq(keys(b), "split");
  eq(step(b, "split").rows.map((x) => `${x.digit}:${x.bits}`).join(" "), "B:1011 6:0110 8:1000");
  const o = convertWorked("B6.8", 16, 8);
  eq(o.answer.text, "266.4"); eq(keys(o), "split,pad,group");
  eq(convertWorked("77", 8, 4).answer.text, "333");   // 111 111 -> 11 11 11
  eq(convertWorked("0", 16, 2).answer.text, "0");
});

Deno.test("a base that is not a power of 2 goes through decimal: 3A to base 7", () => {
  // 3A16 = 58; 58 = 8*7 + 2; 8 = 1*7 + 1; 1 = 0*7 + 1; read upward 112
  const r = convertWorked("3A", 16, 7);
  eq(r.answer.text, "112"); eq(keys(r), "expand,sum,divide,readUp");
  eq(step(r, "sum").result, "58₁₀");
  eq(step(r, "divide").rows.map((x) => x.remainder).join(","), "2,1,1");
});

Deno.test("repeats: base 7 0.1 is 1/7, decimal 0.(142857); base 3 0.1 is 0.(3)", () => {
  const a = convertWorked("0.1", 7, 10);
  eq(a.answer.text, "0.(142857)"); eq(a.answer.overline, "0.1̅4̅2̅8̅5̅7̅");
  eq(keys(a), "expand,sum,repeats");
  eq(step(a, "sum").result, "1/7 = 0.(142857)\u2081\u2080");
  eq(a.check.ok, true); eq(a.check.exact, true);
  eq(convertWorked("0.1", 3, 10).answer.text, "0.(3)");
  // 1/7 to base 2: 7 divides 2^3 - 1, so 0.(001)
  eq(convertWorked("0.1", 7, 2).answer.text, "0.(001)");
  eq(keys(convertWorked("0.1", 7, 2)), "expand,sum,multiply,readDown,repeats");
  eq(step(convertWorked("0.1", 7, 2), "repeats").params.k, 1);
});

Deno.test("stops after 16 digits when it neither ends nor repeats within them", () => {
  const r = convertWorked("0.0526315789473684210526315789473684", 10, 3);
  eq(r.answer.numeral.truncated, true); eq(r.answer.numeral.frac.length, 16);
  eq(keys(r), "multiply,readDown,stopped"); eq(step(r, "stopped").params.k, 16);
  eq(r.check.ok, true); eq(r.check.exact, false);   // within one unit of the last place
});

Deno.test("signs, prefixes, errors and same base", () => {
  eq(convertWorked("-0xFF", 16, 10).answer.text, "-255");
  eq(convertWorked("0b101", 2, 10).answer.text, "5");
  eq(convertWorked("7", 10, 10).answer.text, "7"); eq(convertWorked("7", 10, 10).steps.length, 0);
  assert(convertWorked("12", 2, 10).error, "bad digit");
  assert(convertWorked("", 2, 10).empty);
  assert(convertWorked("1", 1, 10).error, "base 1");
  assert(convertWorked("1", 2, 17).error, "base 17");
  eq(convertWorked("-0", 10, 2).answer.text, "0");
});

Deno.test("steps come from the computation: keys name strings, labels carry only numbers", () => {
  const r = convertWorked("2A.C", 16, 7);
  for (const s of r.steps) {
    assert(STEP_KEYS.includes(s.key), `key ${s.key} has a string`);
    assert(["expansion", "ladder", "multiply", "groups"].includes(s.layout), `layout ${s.layout}`);
    assert(typeof say(s.key, s.params) === "string" && !/\{\w+\}/.test(say(s.key, s.params)), `label of ${s.key}`);
    assert(typeof s.result === "string");
  }
  eq(say("divide", { b: 16 }), "Divide by 16; keep the remainder");
  eq(say("group", { k: 4 }), "Group the bits in 4s from the point");
  eq(say("repeats", { k: 2 }), "The fraction repeats from row 2");
  eq(say("stopped", { k: 16 }), "Stopped after 16 digits");
  assert(UI.tasks.length === 6 && UI.answer === "Answer");
});

Deno.test("every integer 0 to 4095 in every base pair 2 to 16 agrees with BigInt toString, and the last step is the answer", () => {
  for (let a = 2; a <= 16; a++) for (let b = 2; b <= 16; b++) {
    if (a === b) continue;
    for (let v = 0; v <= 4095; v++) {
      const inA = v.toString(a).toUpperCase(), want = v.toString(b).toUpperCase();
      const r = convertWorked(inA, a, b);
      if (r.answer.text !== want) throw new Error(`${inA} base ${a} to ${b}: expected ${want}, got ${r.answer.text}`);
      if (!r.check.ok || r.check.text !== String(v)) throw new Error(`check of ${inA} ${a} to ${b}: ${r.check.text}`);
      if (r.steps.length === 0) throw new Error("no steps");
      const last = r.steps[r.steps.length - 1];
      if (!last.result.startsWith(want) ) throw new Error(`last step of ${inA} ${a} to ${b}: ${last.result}`);
    }
  }
});

Deno.test("fractions k/2^j, k/10 and k/7 in every base: the answer is the value, with exact checks", () => {
  const cases = [];
  for (const j of [1, 2, 3, 4, 5]) for (let k = 1; k < 2 ** j; k += (j < 4 ? 1 : 3)) cases.push([k.toString(2).padStart(j, "0"), 2, `${k}/${2 ** j}`]);
  for (let k = 1; k <= 9; k++) cases.push([`0.${k}`, 10, `${k}/10`]);
  for (let k = 1; k <= 6; k++) cases.push([`0.${k}`, 7, `${k}/7`]);
  for (const [digits, from, frac] of cases) {
    const text = from === 2 ? `0.${digits}` : digits;
    for (let to = 2; to <= 16; to++) {
      if (to === from) continue;
      const r = convertWorked(text, from, to);
      const [kk, dd] = frac.split("/").map(BigInt);
      // independent: the answer's digits, read back as an exact ratio
      const back = readBack(r.answer.numeral, to);
      if (back.num * dd !== kk * back.den) {
        if (!r.answer.numeral.truncated) throw new Error(`${text} base ${from} to ${to} is ${r.answer.text}, not ${frac}`);
      }
      if (!r.check.ok) throw new Error(`check ${text} ${from} to ${to}: ${r.answer.text}`);
      // a fraction that ends has no repeat or stop step; one that repeats has the repeat step
      const n = r.answer.numeral;
      if (n.repeatStart >= 0 !== r.steps.some((s) => s.key === "repeats")) throw new Error(`repeat step of ${text} ${from} to ${to}`);
      if (n.truncated !== r.steps.some((s) => s.key === "stopped")) throw new Error(`stop step of ${text} ${from} to ${to}`);
    }
  }
});

// Independent of positional.js: read digits as a ratio, a repeating block as block / (b^L - 1).
function readBack(n, base) {
  const b = BigInt(base), D = "0123456789ABCDEF";
  let num = 0n, den = 1n;
  for (const c of n.int) num = num * b + BigInt(D.indexOf(c));
  const head = n.repeatStart >= 0 ? n.frac.slice(0, n.repeatStart) : n.frac;
  for (const c of head) { num = num * b + BigInt(D.indexOf(c)); den *= b; }
  if (n.repeatStart >= 0) {
    const blk = n.frac.slice(n.repeatStart);
    let v = 0n, p = 1n;
    for (const c of blk) { v = v * b + BigInt(D.indexOf(c)); p *= b; }
    // value = (num + v/(p-1)) / den  =  (num*(p-1) + v) / (den*(p-1))
    return { num: num * (p - 1n) + v, den: den * (p - 1n) };
  }
  return { num, den };
}
