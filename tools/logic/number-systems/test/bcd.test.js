// N1.5: BCD. Encode (each decimal digit as 4 bits), decode (nibbles 1010 to 1111 are refused) and add with the 0110 correction.
// All pairs 00 to 99 are added and compared with ordinary addition; the plan's examples (395, 58 + 27) are worked by hand (comments).
import { bcdWorked } from "../src/worked/bcd.js";
import { stepsNode, addAnswerNode } from "../src/view/steps.js";
import { toHtml, textOf } from "../src/view/vnode.js";
import { readParams } from "../src/params.js";
import { STEP_KEYS } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m}\nexpected ${b}\n     got ${a}`);
const has = (t, s) => assert(String(t).includes(s), `expected "${s}" in\n${t}`);
const nib = (d) => d.toString(2).padStart(4, "0");
const bcd = (s) => [...s].map((c) => nib(Number(c))).join(" ");
const keys = (r) => r.steps.map((s) => s.key).join(",");

Deno.test("hand-worked encode: 395 = 0011 1001 0101, which is not the plain binary 1 1000 1011 (plan row 11)", () => {
  const r = bcdWorked({ mode: "encode", a: "395" });
  eq(r.bcd, "0011 1001 0101");
  eq(r.steps[0].rows.map((x) => `${x.digit}:${x.bits}`).join(" "), "3:0011 9:1001 5:0101");
  eq(r.plain, "110001011");
  eq(r.check.ok, true);
  has(r.answer.lines[0].text, "395 = 0011 1001 0101");
  has(r.answer.lines[1].text, "395 = 1 1000 1011");
  eq(keys(r), "bcdEncode,bcdPlain,checkValue");
});

Deno.test("every number 0 to 999: encode matches the digit table and decodes back", () => {
  for (let v = 0; v <= 999; v++) {
    const r = bcdWorked({ mode: "encode", a: String(v) });
    eq(r.bcd, bcd(String(v)), `encode ${v}`);
    eq(r.plain, v.toString(2));
    assert(r.check.ok, `check ${v}`);
    const d = bcdWorked({ mode: "decode", a: r.bcd });
    eq(d.value, String(v), `decode ${v}`);
    for (const s of r.steps.concat(d.steps)) assert(STEP_KEYS.includes(s.key), `no string for ${s.key}`);
  }
});

Deno.test("decode: grouping, padding on the left, leading zeros, spaces and underscores", () => {
  const r = bcdWorked({ mode: "decode", a: "1000 0101" });
  eq(r.value, "85"); eq(keys(r), "bcdGroup,bcdRead,checkValue");
  eq(r.steps[1].rows.map((x) => x.digit).join(""), "85");
  const p = bcdWorked({ mode: "decode", a: "1 0101" });   // 5 bits: padded to 0001 0101
  eq(p.value, "15"); eq(keys(p), "bcdPad,bcdGroup,bcdRead,checkValue");
  eq(bcdWorked({ mode: "decode", a: "0000_0000" }).value, "0");
  eq(bcdWorked({ mode: "decode", a: "0000 0111" }).value, "7");
});

Deno.test("decode: the nibbles 1010 to 1111 are refused in every position, and so are non-bits", () => {
  for (let v = 10; v <= 15; v++) {
    for (const [pre, post] of [["", ""], ["0011 ", ""], ["", " 0101"], ["0001 ", " 1001"]]) {
      const r = bcdWorked({ mode: "decode", a: `${pre}${nib(v)}${post}` });
      assert(r.error, `${pre}${nib(v)}${post} should be refused`);
      has(r.error, nib(v)); has(r.error, "not a BCD digit"); has(r.error, String(v));
    }
  }
  assert(bcdWorked({ mode: "decode", a: "0102" }).error);
  assert(bcdWorked({ mode: "decode", a: "" }).empty);
  assert(bcdWorked({ mode: "decode", a: "  " }).empty);
});

Deno.test("hand-worked add: 58 + 27 = 85 (plan row 11)", () => {
  // digit 0: 1000 + 0111 = 01111 = 15 > 9, add 0110: 10101 -> digit 0101 (5), carry 1
  // digit 1: 0101 + 0010 + carry 1 = 01000 = 8, no correction -> 1000, carry 0.  Result 1000 0101.
  const r = bcdWorked({ mode: "add", a: "58", b: "27" });
  const c = r.steps.find((s) => s.layout === "bcdcols").rows;
  eq(c.length, 2);
  eq(`${c[0].a} ${c[0].b} ${c[0].carryIn} ${c[0].raw} ${c[0].fix} ${c[0].fixed} ${c[0].digit} ${c[0].carryOut}`, "1000 0111 0 01111 true 10101 0101 1");
  eq(`${c[1].a} ${c[1].b} ${c[1].carryIn} ${c[1].raw} ${c[1].fix} ${c[1].fixed} ${c[1].digit} ${c[1].carryOut}`, "0101 0010 1 01000 false 01000 1000 0");
  eq(r.bcd, "1000 0101"); eq(r.sum, "85"); eq(r.check.ok, true);
  eq(keys(r), "bcdEncode,bcdEncode,bcdAdd,bcdJoin,checkValue");
});

Deno.test("hand-worked add: 99 + 99 = 198 (two corrections, the final carry becomes a leading 0001)", () => {
  // digit 0: 1001 + 1001 = 10010 = 18 > 9, +0110 = 11000: digit 1000, carry 1;  digit 1: 1001 + 1001 + 1 = 10011 = 19, +0110 = 11001: digit 1001, carry 1
  const r = bcdWorked({ mode: "add", a: "99", b: "99" });
  eq(r.bcd, "0001 1001 1000"); eq(r.sum, "198");
  const c = r.steps.find((s) => s.layout === "bcdcols").rows;
  eq(c[0].raw, "10010"); eq(c[0].fixed, "11000"); eq(c[1].raw, "10011"); eq(c[1].fixed, "11001");
});

Deno.test("add: numbers of different lengths are padded with 0 digits", () => {
  const r = bcdWorked({ mode: "add", a: "7", b: "905" });
  eq(r.sum, "912"); eq(r.bcd, "1001 0001 0010");
  eq(r.steps.find((s) => s.layout === "bcdcols").rows.length, 3);
  eq(bcdWorked({ mode: "add", a: "0", b: "0" }).sum, "0");
});

Deno.test("all pairs 00 to 99: the digits, the 0110 correction (made only above 1001) and the check", () => {
  for (let a = 0; a <= 99; a++) {
    for (let b = 0; b <= 99; b++) {
      const sa = String(a).padStart(2, "0"), sb = String(b).padStart(2, "0");
      const r = bcdWorked({ mode: "add", a: sa, b: sb });
      const tag = `${sa} + ${sb}`;
      eq(r.sum, String(a + b), tag);
      eq(r.bcd, bcd(String(a + b)), tag);
      assert(r.check.ok, `check ${tag}`);
      const cols = r.steps.find((s) => s.layout === "bcdcols").rows;
      let carry = 0;
      cols.forEach((c, i) => {
        const da = Number(sa[1 - i]), db = Number(sb[1 - i]), raw = da + db + carry;
        eq(c.carryIn, carry, tag); eq(c.raw, raw.toString(2).padStart(5, "0"), tag);
        eq(c.fix, raw > 9, `fix ${tag} digit ${i}`);
        const fixed = raw > 9 ? raw + 6 : raw;
        eq(c.fixed, fixed.toString(2).padStart(5, "0"), tag);
        eq(c.digit, nib(fixed & 15), tag); carry = fixed >> 4; eq(c.carryOut, carry, tag);
        assert(parseInt(c.digit, 2) <= 9, `result digit is a BCD digit ${tag}`);
      });
    }
  }
});

Deno.test("errors: not decimal digits, too long", () => {
  has(bcdWorked({ mode: "add", a: "5x", b: "1" }).error, "First number");
  has(bcdWorked({ mode: "add", a: "5", b: "-1" }).error, "Second number");
  has(bcdWorked({ mode: "encode", a: "1.5" }).error, "decimal digits");
  has(bcdWorked({ mode: "encode", a: "1".repeat(40) }).error, "at most");
  assert(bcdWorked({ mode: "add", a: "5", b: "" }).empty);
  eq(bcdWorked({ mode: "encode", a: "1 234" }).bcd, "0001 0010 0011 0100");
});

Deno.test("drawing: the steps and the answer strip", () => {
  const r = bcdWorked({ mode: "add", a: "58", b: "27" });
  const html = toHtml(stepsNode(r.steps));
  has(html, "01111"); has(html, "10101"); has(html, "0110");
  has(textOf(addAnswerNode(r)), "85");
  const e = bcdWorked({ mode: "encode", a: "395" });
  has(toHtml(stepsNode(e.steps)), "0011");
  const d = bcdWorked({ mode: "decode", a: "0011 1001 0101" });
  has(toHtml(stepsNode(d.steps)), "395".slice(0, 1));
  eq(d.value, "395");
});

Deno.test("addresses: task=bcd with mode, a and b", () => {
  const p = readParams(new URLSearchParams("task=bcd&mode=add&a=58&b=27"));
  eq(p.task, "bcd"); eq(p.bcd.mode, "add"); eq(p.bcd.a, "58"); eq(p.bcd.b, "27");
  eq(readParams(new URLSearchParams("task=bcd")).bcd.mode, "encode");
  eq(readParams(new URLSearchParams("task=bcd&mode=bogus")).bcd.mode, "encode");
  eq(readParams(new URLSearchParams("mode=fixed")).task, "fixed");   // old address unchanged
});
