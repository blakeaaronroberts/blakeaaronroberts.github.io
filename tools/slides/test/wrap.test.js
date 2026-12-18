// Format bar on the source caret: wrap or unwrap the selection.
import { wrapSelection } from "../src/wrap.js";
import { assertEquals } from "../../schematic-editor/test/helpers.js";

Deno.test("wraps the selection", () => {
  assertEquals(wrapSelection("a word b", 2, 6, "bold"), { text: "a **word** b", from: 4, to: 8 });
  assertEquals(wrapSelection("a word b", 2, 6, "italic").text, "a *word* b");
  assertEquals(wrapSelection("a word b", 2, 6, "code").text, "a `word` b");
});
Deno.test("empty selection leaves the caret between the markers", () => {
  const r = wrapSelection("ab", 1, 1, "bold");
  assertEquals([r.text, r.from, r.to], ["a****b", 3, 3]);
});
Deno.test("wrapped text unwraps", () => {
  assertEquals(wrapSelection("a **word** b", 4, 8, "bold"), { text: "a word b", from: 2, to: 6 });
});
Deno.test("italic does not unwrap bold", () => {
  assertEquals(wrapSelection("**w**", 2, 3, "italic").text, "***w***");
});
