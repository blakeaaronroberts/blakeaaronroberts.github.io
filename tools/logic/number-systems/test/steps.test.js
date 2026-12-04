// N1.2: the step renderer, the answer strip and the Reference, as text. Expected output is worked by hand (comments).
import { convertWorked } from "../src/worked/convert.js";
import { stepsNode, stepItem, answerNode, drawRepeat } from "../src/view/steps.js";
import { referenceNode, digitsTable, rangesTable, sameBitsTable } from "../src/view/reference.js";
import { h, toHtml, textOf } from "../src/view/vnode.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m}\nexpected ${b}\n     got ${a}`);
const has = (s, t, m = "") => assert(s.includes(t), `${m} missing ${t} in ${s}`);
const rowsOf = (html) => [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/g)].map((c) => c[1].replace(/<[^>]+>/g, "")));
const labels = (r) => [...toHtml(stepsNode(r.steps)).matchAll(/<div class="ns-label">(.*?)<\/div>/g)].map((m) => m[1]);

Deno.test("vnode: text is escaped, falsy children dropped, attributes written", () => {
  eq(toHtml(h("p", { class: "a", hidden: true, x: false }, "<b>&\"", null, false, ["c"])), '<p class="a" hidden>&lt;b&gt;&amp;&quot;c</p>');
  eq(textOf(h("p", {}, "a", h("b", {}, "b"))), "ab");
});

Deno.test("ladder: 156 to base 16 as a table, hand-worked: 156 = 9*16 + 12 (C), 9 = 0*16 + 9", () => {
  const r = convertWorked("156", 10, 16);
  eq(labels(r).join("|"), "Divide by 16; keep the remainder|Read the remainders from bottom to top");
  const html = toHtml(stepsNode(r.steps));
  eq(JSON.stringify(rowsOf(html)), JSON.stringify([["Divide", "Quotient", "Remainder", "Digit"], ["156 ÷ 16", "9", "12", "C"], ["9 ÷ 16", "0", "9", "9"]]));
  has(html, '<span class="ns-hit">C</span>');
  has(html, '<p class="ns-line">= 9C₁₆</p>');     // read upward: C then 9 gives 9C
  has(html, '<p class="ns-line">C, 9</p>');        // the divide step lists the digits as found, no "="
});

Deno.test("multiply: 0.3 to base 2, rows 2 to 5 repeat, drawn with an overline and a class", () => {
  const r = convertWorked("0.3", 10, 2);
  const html = toHtml(stepsNode(r.steps));
  eq(JSON.stringify(rowsOf(html).slice(0, 6)), JSON.stringify([["Multiply", "Product", "Whole part"], ["0.3 × 2", "0.6", "0"], ["0.6 × 2", "1.2", "1\u0305"], ["0.2 × 2", "0.4", "0\u0305"], ["0.4 × 2", "0.8", "0\u0305"], ["0.8 × 2", "1.6", "1\u0305"]]));
  eq((html.match(/class="ns-repeat"/g) ?? []).length, 4);
  has(html, "The fraction repeats from row 2");
  has(html, "= 0.0\u0305".slice(0, 5));   // the first digit after the point is not in the repeat
  has(html, "0.01\u03050\u03050\u03051\u0305");
  eq(drawRepeat("0.0(1001)\u2082"), "0.01\u03050\u03050\u03051\u0305\u2082");
});

Deno.test("expansion: 2A.C hex as TeX terms, then the sum 32 + 10 + 0.75 = 42.75", () => {
  const r = convertWorked("2A.C", 16, 10);
  const html = toHtml(stepsNode(r.steps));
  has(html, "\\(2\\cdot 16^{1}\\)"); has(html, "\\(10\\cdot 16^{0}\\)"); has(html, "\\(12\\cdot 16^{-1}\\)");
  has(html, '<p class="ns-line">= 32 + 10 + 0.75</p>');
  has(html, '<p class="ns-line">32 + 10 + 0.75 = 42.75₁₀</p>');
  eq(labels(r).join("|"), "Write each digit times its place value|Add the terms");
});

Deno.test("groups: hex B6.8 to binary splits digits into bits; binary to hex groups from the point", () => {
  let r = convertWorked("B6.8", 16, 2);
  let html = toHtml(stepsNode(r.steps));
  // top row digits, bottom row bits, a "." column at the point: B 6 . 8 over 1011 0110 . 1000
  eq(JSON.stringify(rowsOf(html)), JSON.stringify([["Digit", "B", "6", ".", "8"], ["Bits", "1011", "0110", ".", "1000"]]));
  r = convertWorked("10110110.1", 2, 16);
  html = toHtml(stepsNode(r.steps));
  eq(JSON.stringify(rowsOf(html)), JSON.stringify([["Bits", "1011", "0110", ".", "1000"], ["Digit", "B", "6", ".", "8"]]));
  has(html, "Pad with zeros"); has(html, '<p class="ns-line">= B6.8₁₆</p>');
});

Deno.test("step-through shows only the first steps", () => {
  const r = convertWorked("156", 10, 16);
  eq(labels({ steps: r.steps.slice(0, 1) }).length, 1);
  eq((toHtml(stepsNode(r.steps, 1)).match(/<li /g) ?? []).length, 1);
  eq((toHtml(stepsNode(r.steps, 99)).match(/<li /g) ?? []).length, 2);
});

Deno.test("answer strip: 2D.4 hex = 101101.01 binary, check 45.25; repeat with overline; cut fraction marked", () => {
  let r = convertWorked("2D.4", 16, 2);
  let html = toHtml(answerNode("2D.4₁₆", r));
  has(html, "<code>2D.4₁₆ = 101101.01₂</code>"); has(html, "Converted back: 45.25"); has(html, 'data-tone="yes"');
  r = convertWorked("0.3", 10, 2);
  has(toHtml(answerNode("0.3₁₀", r)), "0.3₁₀ = 0.01\u03050\u03050\u03051\u0305₂");
  r = convertWorked("0.1", 10, 7);   // 0.1 in base 7 repeats? 1/10: den 10 has factor 2 and 5, never ends in base 7; repeats
  has(toHtml(answerNode("0.1₁₀", r)), "0.1₁₀ = ");
  r = convertWorked("1", 10, 2, 16);
  eq(textOf(answerNode("1₁₀", r)).includes("Answer"), true);
  const cut = convertWorked("0.3", 10, 2, 3);   // stopped after 3 digits: 0.010 (truncated, so ≈)
  const t = toHtml(answerNode("0.3₁₀", cut));
  has(t, "≈"); has(t, "(cut after 3 digits)");
});

Deno.test("every Convert example renders every step without an unknown layout", () => {
  for (const [t, f, to] of [["2A.C", 16, 10], ["0.3", 10, 2], ["156", 10, 16], ["F", 16, 8], ["45.25", 10, 2], ["1/7".replace("1/7", "0.142857"), 10, 3]]) {
    const r = convertWorked(t, f, to);
    for (const s of r.steps) stepItem(s, r.steps);
  }
});

Deno.test("reference: digits 0 to 15 with hex and BCD; ranges by width; the same 4 bits in four systems", () => {
  const d = rowsOf(toHtml(digitsTable()));
  eq(d.length, 17); eq(d[11].join(","), "10,1010,A,none"); eq(d[10].join(","), "9,1001,9,1001"); eq(d[16].join(","), "15,1111,F,none");
  const r = rowsOf(toHtml(rangesTable()));
  eq(r[0].join(","), "System,4 bits,8 bits,16 bits,32 bits");
  // 4 bits: unsigned 0..15; sign-magnitude and ones' -7..7; two's -8..7. 8 bits two's -128..127.
  eq(r[1].slice(0, 3).join(","), "Unsigned,0 to 15,0 to 255"); eq(r[2][1], "-7 to 7"); eq(r[3][2], "-127 to 127"); eq(r[4].join(","), "Two's complement,-8 to 7,-128 to 127,-32768 to 32767,-2147483648 to 2147483647");
  const s = rowsOf(toHtml(sameBitsTable()));
  eq(s[1].join(","), "0000,0,0,0,0"); eq(s[9].join(","), "1000,8,-0,-7,-8"); eq(s[12].join(","), "1011,11,-3,-4,-5"); eq(s[16].join(","), "1111,15,-7,-0,-1");
  assert(toHtml(referenceNode()).includes("Digits") && toHtml(referenceNode()).includes("The same bits in each system"));
});
