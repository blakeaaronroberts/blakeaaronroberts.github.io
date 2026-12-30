// Problem marks in the source editor: which line each is drawn on, and how marks move when the text changes.
import { describe, lineOffset, marksFor, remapMarks, summary } from "../src/svmarks.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const same = (got, want, label) => assert(JSON.stringify(got) === JSON.stringify(want), `${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
const p = (line, message, column = 1, file = "a.sv") => ({ file, line, column, construct: "x", message });
const text = "one\ntwo\nthree\nfour";

Deno.test("a problem becomes a mark on its line, in line order", () => {
  const { marks, unplaced } = marksFor([p(3, "c"), p(1, "a")], "a.sv", text);
  same(marks, [{ line: 1, messages: ["a"] }, { line: 3, messages: ["c"] }], "marks");
  same(unplaced, [], "unplaced");
});

Deno.test("several problems on one line make one mark, by column, each message once", () => {
  const { marks } = marksFor([p(2, "late", 9), p(2, "early", 2), p(2, "late", 9)], "a.sv", text);
  same(marks, [{ line: 2, messages: ["early", "late"] }], "one mark");
});

Deno.test("problems past the end, without a line, or for another file are not drawn", () => {
  const { marks, unplaced } = marksFor([p(5, "past"), p(0, "zero"), p(null, "none"), p(2, "other", 1, "b.sv"), p(4, "last")], "a.sv", text);
  same(marks, [{ line: 4, messages: ["last"] }], "only the last line");
  same(unplaced.map((q) => q.message), ["past", "zero", "none"], "unplaced are this file's");
  same(marksFor([p(2, "no file", 1, null)], "a.sv", text).marks, [{ line: 2, messages: ["no file"] }], "a problem with no file is for this one");
  same(marksFor(undefined, "a.sv", "").marks, [], "no problems");
});

Deno.test("a trailing newline gives a last empty line that can carry a mark", () => {
  same(marksFor([p(3, "eof")], "a.sv", "a\nb\n").marks, [{ line: 3, messages: ["eof"] }], "empty last line");
  same(marksFor([p(4, "eof")], "a.sv", "a\nb\n").marks, [], "one past that");
});

Deno.test("editing a marked line clears its mark; the others stay", () => {
  const marks = [{ line: 2, messages: ["m"] }, { line: 4, messages: ["n"] }];
  same(remapMarks(marks, text, "one\ntwo!\nthree\nfour"), [{ line: 4, messages: ["n"] }], "line 2 typed in");
  same(remapMarks(marks, text, text), marks, "unchanged");
});

Deno.test("lines added or removed above move the marks; below them nothing moves", () => {
  const marks = [{ line: 3, messages: ["m"] }];
  same(remapMarks(marks, text, "new\none\ntwo\nthree\nfour"), [{ line: 4, messages: ["m"] }], "a line added at the top");
  same(remapMarks(marks, text, "two\nthree\nfour"), [{ line: 2, messages: ["m"] }], "a line removed at the top");
  same(remapMarks(marks, text, text + "\nfive"), marks, "a line added at the end");
  same(remapMarks(marks, text, "one\ntwo\nthree\nfour\n"), marks, "a newline at the end");
});

Deno.test("deleting or replacing the marked line, or all the text, clears the mark", () => {
  const marks = [{ line: 3, messages: ["m"] }];
  same(remapMarks(marks, text, "one\ntwo\nfour"), [], "marked line deleted");
  same(remapMarks(marks, text, "one\ntwo\nTHREE\nfour"), [], "marked line replaced");
  same(remapMarks(marks, text, ""), [], "all text cleared");
  same(remapMarks(marks, text, "one\ntwo\nthree"), marks, "a later line removed");
  same(remapMarks(marks, text, "one\ntwo"), [], "marked line removed at the end");
});

Deno.test("line offsets and the words for a mark", () => {
  same([1, 2, 3, 4, 9].map((n) => lineOffset(text, n)), [0, 4, 8, 14, 18], "offsets, and the end past the last line");
  assert(describe({ line: 7, messages: ["a", "b"] }) === "Line 7: a; b", "describe");
  assert(summary([]) === "", "no summary");
  assert(summary([{ line: 3 }]) === "1 line has a problem: 3.", "one");
  assert(summary([{ line: 3 }, { line: 9 }]) === "2 lines have problems: 3, 9.", "two");
});
