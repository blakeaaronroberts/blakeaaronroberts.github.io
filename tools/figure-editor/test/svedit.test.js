// Bracket and quote pairing while typing in the SystemVerilog source editor.
import { backspaced, typed } from "../src/svedit.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
/** Apply an edit to text; the result is "before|after" with | the caret, or "[sel]" for a selection. */
const apply = (text, e) => {
  if (!e) return null;
  const out = text.slice(0, e.from) + e.insert + text.slice(e.to);
  return e.selStart === e.selEnd ? out.slice(0, e.selStart) + "|" + out.slice(e.selStart) : out.slice(0, e.selStart) + "«" + out.slice(e.selStart, e.selEnd) + "»" + out.slice(e.selEnd);
};
const type = (marked, ch) => {   // marked text uses | for the caret and [..] for a selection
  const sel = marked.match(/«(.*)»/);
  let text, a, b;
  if (sel) { a = sel.index; b = a + sel[1].length; text = marked.replace(/[«»]/g, ""); } else { a = b = marked.indexOf("|"); text = marked.replace("|", ""); }
  return apply(text, typed(text, a, b, ch));
};
const back = (marked) => { const a = marked.indexOf("|"), text = marked.replace("|", ""); return apply(text, backspaced(text, a, a)); };
const eq = (got, want, label) => assert(got === want, `${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

Deno.test("each opener inserts its partner with the caret between", () => {
  eq(type("a = |", "("), "a = (|)", "paren");
  eq(type("a = |", "["), "a = [|]", "square");
  eq(type("a = |", "{"), "a = {|}", "curly");
  eq(type("a = |", '"'), 'a = "|"', "quote");
  eq(type("|", "("), "(|)", "empty text");
  eq(type("f(|)", "("), "f((|))", "before a closer");
  eq(type("a |;", "("), "a (|);", "before a semicolon");
});

Deno.test("an opener before a word does not pair", () => {
  eq(type("|abc", "("), null, "before a letter");
  eq(type("a|b", '"'), null, "inside a word");
});

Deno.test("typing a closer steps over the same closer", () => {
  eq(type("f(a|)", ")"), "f(a)|", "paren");
  eq(type("a[1|]", "]"), "a[1]|", "square");
  eq(type("{a|}", "}"), "{a}|", "curly");
  eq(type('"ab|"', '"'), '"ab"|', "quote");
  eq(type("f(a|]", ")"), null, "a different closer is typed normally");
  eq(type("a|", ")"), null, "no closer next");
});

Deno.test("Backspace between an empty pair deletes both", () => {
  eq(back("(|)"), "|", "paren");
  eq(back("a[|]b"), "a|b", "square");
  eq(back("x{|}"), "x|", "curly");
  eq(back('"|"'), "|", "quote");
  eq(back("(a|)"), null, "not empty");
  eq(back("(|]"), null, "not partners");
  eq(back("|()"), null, "caret before the pair");
});

Deno.test("a selection is wrapped and stays selected", () => {
  eq(type("a «bc» d", "("), "a («bc») d", "paren");
  eq(type("«abc»", "{"), "{«abc»}", "curly");
  eq(type("x = «y»", '"'), 'x = "«y»"', "quote");
  eq(type("«ab»", ")"), null, "a closer over a selection replaces it as usual");
  eq(type("// «ab»", "("), null, "a selection in a comment is replaced as usual");
});

Deno.test("inside a comment or a string nothing happens", () => {
  eq(type("// see |", "("), null, "line comment");
  eq(type("/* a |", "("), null, "unterminated block comment");
  eq(type("/* a | */", "["), null, "block comment");
  eq(type('s = "ab|', "("), null, "unterminated string");
  eq(type('s = "a|b"', "{"), null, "string");
  eq(type("// (|)", ")"), null, "closer in a comment is not stepped over");
  eq(type('"a|b"', '"'), null, "a quote inside a string");
  eq(back("// (|)"), null, "Backspace in a comment");
  eq(back('"(|)"'), null, "Backspace in a string");
  eq(type("// [a|b] z", "("), null, "line comment, mid text");
});

Deno.test("code after a comment or string is code again", () => {
  eq(type("/* c */ |", "("), "/* c */ (|)", "after a block comment");
  eq(type('"s" |', "("), '"s" (|)', "after a string");
  eq(type("// c\n|", "("), "// c\n(|)", "next line after a line comment");
  eq(type('"s"|', '"'), '"s""|"', "right after a string's closing quote");
});

Deno.test("based numbers are not quotes", () => {
  eq(type("a = 4'b1010 + |", "("), "a = 4'b1010 + (|)", "code after a based number");
  eq(type("a = 4'|", "("), "a = 4'(|)", "an apostrophe before a bracket (a cast) is code");
  eq(type("a = 4'b1010|", '"'), 'a = 4\'b1010"|"', "a quote after a based number opens a string");
  eq(type("a = 8'hFF, |", "{"), "a = 8'hFF, {|}", "braces after a based number");
  eq(type("x = |", "'"), null, "the apostrophe never pairs");
  eq(type("x = 'h|", "'"), null, "no apostrophe pairing in a number");
});
