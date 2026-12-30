// Which bracket matches the one at the caret, ignoring comments and strings.
import { matchAt } from "../src/svmatch.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
// `at(text, caret)` -> the matched text pair "a|b" or "a|" for unmatched, or null
const word = (text, r) => text.slice(r.start, r.end);
const show = (text, caret) => {
  const m = matchAt(text, caret);
  if (!m) return null;
  return m.ranges.map((r) => word(text, r)).join("|") + (m.matched ? "" : "|");
};
const eq = (got, want, label) => assert(got === want, `${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

Deno.test("brackets: caret on either side of either partner", () => {
  const t = "a(b)c";
  eq(show(t, 1), "(|)", "before the opener");
  eq(show(t, 2), "(|)", "after the opener");
  eq(show(t, 3), ")|(", "before the closer");
  eq(show(t, 4), ")|(", "after the closer");
  eq(show(t, 0), null, "away from any bracket");
  eq(show(t, 5), null, "end of text, next to a letter");
});

Deno.test("brackets: nesting and the three kinds", () => {
  const t = "f(a[1], {b, (c)})";
  eq(matchAt(t, 2).partner.start, t.lastIndexOf(")"), "the outer paren pairs with the last one");
  eq(matchAt(t, t.indexOf("[")).partner.start, t.indexOf("]"), "square");
  eq(matchAt(t, t.indexOf("{")).partner.start, t.indexOf("}"), "curly");
  eq(matchAt(t, t.indexOf("(c)")).partner.start, t.indexOf(")"), "the inner pair");
});

Deno.test("brackets: unmatched and mismatched look the same way", () => {
  eq(show("(a", 0), "(|", "an opener never closed");
  eq(show("a)", 2), ")|", "a stray closer");
  eq(show("(a]", 0), "(|", "an opener closed by the wrong kind");
  eq(show("(a]", 3), "]|", "the wrong closer");
  assert(matchAt("(a", 0).matched === false && matchAt("(a", 0).partner === null, "unmatched has no partner");
  eq(show("( [ ) ]", 4), ")|", "a closer over an open square one does not pair");
});

Deno.test("comments and strings hide their brackets", () => {
  eq(show("(a // )\n)", 0), "(|)", "a line comment");
  eq(show("(a /* ) */ )", 0), "(|)", "a block comment");
  eq(show('( "a)" )', 0), "(|)", "a string");
  eq(show("// (\n", 3), null, "caret next to a bracket inside a comment");
  eq(show('x "("', 3), null, "caret next to a bracket inside a string");
  eq(show("/* x */ (", 8), "(|", "an opener after a comment");
});

Deno.test("begin/end, case/endcase, module/endmodule", () => {
  const t = "module m;\n always begin\n  case (a)\n   1: begin x = 1; end\n  endcase\n end\nendmodule\n";
  const at = (w, n = 0) => { let i = -1; for (let k = 0; k <= n; k++) i = t.indexOf(w, i + 1); return i; };
  eq(show(t, 0), "module|endmodule", "module");
  eq(matchAt(t, at("endmodule")).partner.start, 0, "endmodule back to module");
  eq(show(t, at("begin")), "begin|end", "outer begin");
  assert(matchAt(t, at("begin")).partner.start === t.lastIndexOf(" end") + 1, "outer begin pairs the last end");
  assert(matchAt(t, at("begin", 1)).partner.start === t.indexOf("end;") || matchAt(t, at("begin", 1)).partner.start === t.indexOf("end", at("begin", 1)), "inner begin pairs the nearest end");
  eq(show(t, at("case")), "case|endcase", "case");
  eq(show(t, at("endcase") + 7), "endcase|case", "caret after endcase");
  eq(show("casez (a) endcase", 0), "casez|endcase", "casez");
  eq(show("casex (a) endcase", 3), "casex|endcase", "casex, caret inside the word");
});

Deno.test("words: unmatched, mixed families, and names that only contain a keyword", () => {
  eq(show("begin x", 0), "begin|", "a begin never ended");
  eq(show("x end", 5), "end|", "a stray end");
  eq(show("begin endcase", 0), "begin|", "endcase does not close begin");
  eq(show("begin_x end_y", 0), null, "longer names are not keywords");
  eq(show("a // begin\nbegin end", 11), "begin|end", "begin in a comment is skipped");
  eq(show("a // end\nbegin end", 9), "begin|end", "end in a comment is skipped");
  eq(show('$display("end"); begin end', 18), "begin|end", "end in a string is skipped");
  eq(show("(begin)", 1), "begin|", "brackets and words are separate families");
});

Deno.test("caret choices: a token starting at the caret wins; a selection matches nothing", () => {
  eq(show("()(", 2), "(|", "caret between ) and (: the opener starting here, never closed");
  assert(matchAt("a(b)", 1, 3) === null, "a selection matches nothing");
  eq(show("(())", 2), ")|(", "between the two closers, the closer starting here");
  eq(show("", 0), null, "empty text");
});
