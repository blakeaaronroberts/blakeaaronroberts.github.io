// The SystemVerilog tokenizer that colours the source editor.
import { tokenize, tokenizeLines } from "../src/svtokens.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const kinds = (text) => tokenize(text).filter((t) => t.type !== "space").map((t) => `${t.type}:${t.text}`);
const same = (got, want, label) => assert(JSON.stringify(got) === JSON.stringify(want), `${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

Deno.test("keywords, types and plain identifiers", () => {
  same(kinds("module top(input logic a);"),
    ["keyword:module", "ident:top", "punct:(", "keyword:input", "type:logic", "ident:a", "punct:)", "punct:;"], "header");
  same(kinds("always_comb begin end endmodule"), ["keyword:always_comb", "keyword:begin", "keyword:end", "keyword:endmodule"], "block words");
  same(kinds("modulex logic_a"), ["ident:modulex", "ident:logic_a"], "a keyword inside a longer name is a name");
});

Deno.test("numbers: decimal, based, sized, unsized fill, reals, times", () => {
  same(kinds("42"), ["number:42"], "decimal");
  same(kinds("1_000"), ["number:1_000"], "underscores");
  same(kinds("4'b1010"), ["number:4'b1010"], "sized binary");
  same(kinds("8'hFF"), ["number:8'hFF"], "sized hex");
  same(kinds("'hDEAD_beef"), ["number:'hDEAD_beef"], "unsized hex");
  same(kinds("4'sb10xz"), ["number:4'sb10xz"], "signed with x and z");
  same(kinds("12'o7?7"), ["number:12'o7?7"], "octal with ?");
  same(kinds("16'd 255"), ["number:16'd 255"], "space after the base");
  same(kinds("'0 '1 'x"), ["number:'0", "number:'1", "number:'x"], "unsized fill");
  same(kinds("1.5e-3"), ["number:1.5e-3"], "real");
  same(kinds("10ns"), ["number:10ns"], "time literal");
  same(kinds("a4 + 4'b1"), ["ident:a4", "operator:+", "number:4'b1"], "a digit inside a name is not a number");
});

Deno.test("comments: line, block, and a block across lines", () => {
  same(kinds("a // note\nb"), ["ident:a", "comment:// note", "ident:b"], "line comment stops at the newline");
  same(kinds("a /* x */ b"), ["ident:a", "comment:/* x */", "ident:b"], "block comment");
  same(kinds("/* not // a line */ c"), ["comment:/* not // a line */", "ident:c"], "// inside a block");
  same(kinds("// /* nothing */"), ["comment:// /* nothing */"], "/* inside a line comment");
  const lines = tokenizeLines("x /* one\ntwo\nthree */ y");
  same(lines.map((l) => l.map((t) => t.type + ":" + t.text)),
    [["ident:x", "space: ", "comment:/* one"], ["comment:two"], ["comment:three */", "space: ", "ident:y"]], "per line");
  same(kinds("/* never closed\nmore"), ["comment:/* never closed\nmore"], "unterminated block runs to the end");
});

Deno.test("strings, with escapes, and unterminated ones", () => {
  same(kinds('$display("a // b", x);'), ["directive:$display", "punct:(", 'string:"a // b"', "punct:,", "ident:x", "punct:)", "punct:;"], "slashes in a string");
  same(kinds('"say \\"hi\\""'), ['string:"say \\"hi\\""'], "escaped quotes");
  same(kinds('"open\nb'), ['string:"open', "ident:b"], "an unterminated string ends at the line");
});

Deno.test("operators group, directives and system tasks are named", () => {
  same(kinds("a <= b && ~c;"), ["ident:a", "operator:<=", "ident:b", "operator:&&", "operator:~", "ident:c", "punct:;"], "operators");
  same(kinds("`define W 8\n`include"), ["directive:`define", "ident:W", "number:8", "directive:`include"], "directives");
  same(kinds("$finish"), ["directive:$finish"], "system task");
  same(kinds("a ? b : c"), ["ident:a", "operator:?", "ident:b", "operator::", "ident:c"], "ternary");
});

Deno.test("the tokens give the text back, and line splitting gives its lines", () => {
  const src = "module m(input logic [3:0] a, output y);\n  // c\n  assign y = a[0] & 4'b1010; /* x\n y */\nendmodule\n";
  assert(tokenize(src).map((t) => t.text).join("") === src, "round trip");
  const lines = tokenizeLines(src);
  assert(lines.length === src.split("\n").length, `line count ${lines.length}`);
  same(lines.map((l) => l.map((t) => t.text).join("")), src.split("\n"), "line text");
  assert(tokenize("").length === 0 && tokenizeLines("").length === 1, "empty text");
});
