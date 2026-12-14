// BUG15: Gray, excess-3 and offset binary (values hand-checked).
import { codesWorked } from "../src/worked/codes.js";

const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} !== ${JSON.stringify(b)}`); };
const out = (mode, a, w) => { const r = codesWorked({ mode, a, w }); return r.error ? "error" : r.empty ? "empty" : r.value; };

Deno.test("Gray: 1010 = 1111, and back; leading zeros keep the width", () => {
  eq(out("gray", "1010"), "1111");     // 1010 xor 0101
  eq(out("ungray", "1111"), "1010");
  eq(out("gray", "0111"), "0100");     // 0111 xor 0011
  eq(out("ungray", "0100"), "0111");
  eq(out("gray", "12"), "error");
  eq(out("gray", ""), "empty");
});

Deno.test("excess-3: 395 = 0110 1100 1000, and back; 0000 is not a digit", () => {
  eq(out("xs3", "395"), "0110 1100 1000");
  eq(out("unxs3", "0110 1100 1000"), "395");
  eq(out("unxs3", "0000"), "error");
  eq(out("unxs3", "1101"), "error");
  eq(out("unxs3", "011"), "error");
});

Deno.test("offset binary: bias 128 in 8 bits; -45 is 83", () => {
  eq(out("offset", "-45", 8), "01010011");
  eq(out("unoffset", "01010011", 8), "-45");
  eq(out("offset", "7", 4), "1111");
  eq(out("offset", "8", 4), "error");
  eq(out("unoffset", "101", 4), "-3");   // 5 - 8
  eq(out("offset", "1", 40), "error");
});

Deno.test("every Codes step and answer draws", async () => {
  const { stepsNode, addAnswerNode } = await import("../src/view/steps.js");
  const { toHtml } = await import("../src/view/vnode.js");
  const { CODE_SAMPLES } = await import("../src/strings.js");
  for (const [, mode, a, w] of CODE_SAMPLES) {
    const r = codesWorked({ mode, a, w });
    if (!r.steps) throw new Error(`${mode} ${a}: ${r.error}`);
    toHtml(stepsNode(r.steps)); toHtml(addAnswerNode(r));
  }
});
