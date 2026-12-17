// UX2G: the Function section uses the shared ui-select and floating-label fields (no native selects, no new strings).
import { casesHtml } from "../src/function-cases.js";
const read = (u) => Deno.readTextFileSync(new URL(u, import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
Deno.test("UX2G: function.js has no native select", () => {
  const src = read("../src/function.js");
  assert(!/make\("select"/.test(src), "native select left");
  assert(!/selectedOptions/.test(src), "selectedOptions left");
  assert(src.includes("createUiSelect("), "ui-select not used");
});
Deno.test("UX2G: the Cases port fields float their labels with the same text", () => {
  const src = read("../src/function.js");
  assert(src.includes("floatField("), "floatField not used");
  const html = casesHtml("b");
  for (const t of ["Input ports", "Output nets"]) assert(html.includes(t), t);
});
