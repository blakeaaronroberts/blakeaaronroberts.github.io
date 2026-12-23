// The colour input shows a hex value; anything else falls back to the page's ink role, then to an empty value (the browser shows black).
// Run: quarto run tools/timing/test/picker.test.js
import { pickerValue } from "../src/picker.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const eq = (a, b, message) => assert(a === b, `${message}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);

Deno.test("a hex colour is shown as it is", () => {
  eq(pickerValue("#1a2b3c", "#abcdef"), "#1a2b3c", "hex wins over the fallback");
});

Deno.test("a non-hex colour falls back to the ink role when that is hex", () => {
  eq(pickerValue("red", "#abcdef"), "#abcdef", "named colour");
  eq(pickerValue(undefined, "#abcdef"), "#abcdef", "unset");
});

Deno.test("no usable colour: an empty value, which the picker shows as black", () => {
  eq(pickerValue(undefined, undefined), "", "no colour, no role");
  eq(pickerValue("rgb(1, 2, 3)", "color-mix(in srgb, red, blue)"), "", "non-hex role");
});
