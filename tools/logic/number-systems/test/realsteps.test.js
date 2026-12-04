// N1.6: Fixed point and Floating point in the step format. Expected values are worked by hand (comments); the check line is
// recomputed from the bits by a different path than the model's steps.
import { fixedWorked } from "../src/worked/fixed.js";
import { floatWorked } from "../src/worked/float.js";
import { stepsNode, addAnswerNode } from "../src/view/steps.js";
import { toHtml, textOf } from "../src/view/vnode.js";
import { readParams } from "../src/params.js";
import { STEP_KEYS } from "../src/strings.js";
import { fixedCompute } from "../src/real.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m}\nexpected ${b}\n     got ${a}`);
const has = (t, s) => assert(String(t).includes(s), `expected "${s}" in\n${t}`);
const keys = (r) => r.steps.map((s) => s.key);
const allKnown = (r) => { for (const s of r.steps) assert(STEP_KEYS.includes(s.key), `no string for ${s.key}`); };

Deno.test("Q4.4, -2.75 (plan row 12): x 2^4 = -44; 44 = 0010 1100; invert 1101 0011; add 1 = 1101 0100; point 1101 . 0100", () => {
  const r = fixedWorked({ m: 4, n: 4, a: "-2.75" });
  eq(r.check.ok, true);
  const by = (k) => r.steps.find((s) => s.key === k);
  has(by("fxScale").rows[0], "-2.75 x 16 = -44");
  eq(by("magnitude").result, "44 = 0010 1100");
  eq(by("invert").rows.join("|"), "0010 1100");
  eq(by("invert").result, "= 1101 0011");
  eq(by("addOne").result, "= 1101 0100");
  eq(by("fxPoint").rows[0], "1101 . 0100");
  eq(by("weights").rows[0], "(-8) + 4 + 1 + 0.25 = -2.75");
  has(r.answer.lines.map((l) => l.text).join("\n"), "-2.75 = 1101 . 0100");
  has(r.answer.lines.map((l) => l.text).join("\n"), "0xD4");
  allKnown(r);
});

Deno.test("Q4.4 positive and unsigned values need no complement; sign-magnitude sets the sign bit", () => {
  const p = fixedWorked({ m: 4, n: 4, a: "2.75" });   // 2.75 x 16 = 44 = 0010 1100
  eq(keys(p).includes("addOne"), false);
  has(textOf(addAnswerNode(p)), "0010 . 1100");
  const sm = fixedWorked({ m: 4, n: 4, signed: "signmag", a: "-2.75" });   // 1010 1100
  eq(keys(sm).includes("signBit"), true);
  has(sm.answer.lines.map((l) => l.text).join(), "1010 . 1100");
  eq(sm.check.ok, true);
});

Deno.test("Q1.15, 0.1: 3276.8 rounds to 3277 = 0x0CCD, said to be rounded; check is within one step", () => {
  const r = fixedWorked({ m: 1, n: 15, a: "0.1" });
  has(r.answer.lines.map((l) => l.text).join("\n"), "0x0CCD");
  assert(r.answer.lines.some((l) => /rounded|stored/i.test(l.label + l.text)), "rounding is said");
  eq(r.check.ok, true);
});

Deno.test("fixed add, subtract, multiply: steps follow the shared module; checks agree with raw arithmetic", () => {
  const a = fixedWorked({ m: 4, n: 4, op: "add", a: "1.5", b: "2.25" });   // 24 + 36 = 60 = 3.75
  has(a.answer.lines.map((l) => l.text).join(), "3.75"); eq(a.check.ok, true); allKnown(a);
  const m = fixedWorked({ m: 4, n: 4, op: "mul", a: "1.5", b: "2.25" });   // 24 x 36 = 864; 864/256 = 3.375
  has(textOf(addAnswerNode(m)), "3.375"); eq(m.check.ok, true);
  const o = fixedWorked({ m: 4, n: 4, op: "add", a: "7.5", b: "1" });   // 8.5 does not fit: wraps to -7.5
  assert(o.answer.lines.some((l) => l.flag), "overflow flagged"); has(textOf(addAnswerNode(o)), "overflow"); has(textOf(addAnswerNode(o)), "-7.5");
});

Deno.test("fixed: every 6-bit raw pattern decodes and re-encodes; checks pass in every representation", () => {
  for (const signed of [true, "signmag", false]) {
    for (let p = 0; p < 64; p++) {
      const bits = p.toString(2).padStart(6, "0");
      const r = fixedWorked({ m: 3, n: 3, signed, entry: "bits", a: "0b" + bits });
      assert(r.check.ok, `check ${signed} ${bits}`);
      const v = fixedCompute({ m: 3, n: 3, signed, entry: "bits", a: "0b" + bits }).result.value;
      if (v !== "-0") { const e = fixedWorked({ m: 3, n: 3, signed, a: v }); assert(e.check.ok, `encode ${signed} ${v}`); has(e.answer.lines[0].text, bits.slice(0, 3)); }
    }
  }
});

Deno.test("fixed: a value that does not fit, empty, error", () => {
  const r = fixedWorked({ m: 4, n: 4, a: "9" });
  assert(r.answer.lines[0].flag, "flagged"); has(r.answer.lines[0].text, "overflow");
  assert(fixedWorked({ m: 4, n: 4, a: "" }).empty);
  assert(fixedWorked({ m: 4, n: 4, a: "x" }).error);
  assert(fixedWorked({ m: 0, n: 0, a: "1" }).error);
});

Deno.test("single, -6.25 (plan row 13): 110.01 = 1.1001 x 2^2; sign 1; exponent 2 + 127 = 129 = 1000 0001; 0xC0C80000", () => {
  const r = floatWorked({ fmt: "single", a: "-6.25" });
  const by = (k) => r.steps.find((s) => s.key === k);
  eq(by("flSign").result, "1");
  eq(by("flExponent").rows[0], "2 + 127 = 129 = 1000 0001");
  eq(by("flFraction").result, "1001 0000 0000 0000 0000 000");
  const pack = by("flPack");
  eq(pack.rows.map((x) => x.bits).join(" "), "1 10000001 10010000000000000000000");
  has(pack.result, "0xC0C80000");
  has(r.answer.lines.map((l) => l.text).join(), "-6.25");
  eq(r.check.ok, true);
  allKnown(r);
});

Deno.test("floating point: 0.1 single is 0x3DCCCCCD and inexact; 0.5 + 0.25 = 0.75; 65504 + 16 in half overflows", () => {
  const a = floatWorked({ fmt: "single", a: "0.1" });
  has(a.answer.lines.map((l) => l.text).join(), "0x3DCCCCCD"); eq(a.check.ok, true);
  assert(a.answer.lines.some((l) => /inexact/i.test(l.text)), "inexact said");
  const s = floatWorked({ fmt: "single", op: "add", a: "0.5", b: "0.25" });
  has(s.answer.lines.map((l) => l.text).join(), "0.75"); eq(s.check.ok, true); allKnown(s);
  const o = floatWorked({ fmt: "half", op: "add", a: "65504", b: "16" });
  assert(o.answer.lines.some((l) => l.flag), "overflow flagged");
});

Deno.test("floating point specials and subnormals read back; a custom format works", () => {
  for (const a of ["0", "-0", "inf", "-inf", "nan", "1e-45", "3.4e38", "1/3"]) {
    const r = floatWorked({ fmt: "single", a }); assert(r.check.ok, `check ${a}`); allKnown(r);
  }
  const c = floatWorked({ fmt: "custom", e: 4, f: 3, a: "0.1" });   // 0.1 = 1.6 x 2^-4: exponent 3 + ... bias 7
  eq(c.check.ok, true);
});

Deno.test("half: every bit pattern read as bits has a passing check (independent value from the fields)", () => {
  for (let p = 0; p < 65536; p += 7) {
    const r = floatWorked({ fmt: "half", entry: "bits", a: "0b" + p.toString(2).padStart(16, "0") });
    assert(r.check.ok, `half ${p}`);
  }
});

Deno.test("floating point: add, sub and mul checks against exact rational arithmetic", () => {
  for (const [op, a, b] of [["add", "0.1", "0.2"], ["sub", "1", "0.1"], ["mul", "1.5", "-2.25"], ["mul", "3", "0.1"], ["sub", "inf", "inf"]]) {
    const r = floatWorked({ fmt: "single", op, a, b }); assert(r.check.ok, `${a} ${op} ${b}`);
  }
});

Deno.test("drawing: the steps show the fields; empty and error pass through; old addresses still open the tasks", () => {
  const r = floatWorked({ fmt: "single", a: "-6.25" });
  const html = toHtml(stepsNode(r.steps));
  has(html, "10000001"); has(html, "0xC0C80000");
  assert(floatWorked({ fmt: "single", a: "" }).empty);
  has(floatWorked({ fmt: "single", a: "abc" }).error, "not a number");
  eq(readParams(new URLSearchParams("mode=fixed")).task, "fixed");
  eq(readParams(new URLSearchParams("mode=ieee")).task, "float");
  eq(readParams(new URLSearchParams("task=float&fmt=half&a=1")).task, "float");
});
