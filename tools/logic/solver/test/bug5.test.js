// BUG5: output name on every line, repeated laws as substeps, export with or without them, shortest route, wrapping.
import { solve, groupLines, lhsLine } from "../src/solver.js";
import { plainText, latexText, stepsMarkdown } from "../src/markdown.js";
import { pieces } from "../../../shared/src/logic/wrap.js";
import { parse, truthTable } from "../../../shared/src/logic/model/logic/index.mjs";

const assert = (x, m) => { if (!x) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("the function variable is the given one, else F", () => {
  eq(solve("A + AB").name, "F");
  eq(solve("Y = A + AB").name, "Y");
  const l = lhsLine(solve("A + AB").lines[0], "Y");
  eq(l.expression, "Y = A + AB");
  assert(l.latex.startsWith("Y = "));
});

Deno.test("plain, LaTeX and Markdown exports name the function on every line", () => {
  const r = solve("G = A + AB");
  for (const line of plainText(r.lines, r.name).trim().split("\n")) assert(line.includes("G = "), line);
  eq(latexText(r.lines, r.name).split("G = ").length - 1, r.lines.length);
  eq(stepsMarkdown(r.lines, r.name).split("$G = ").length - 1, r.lines.length);
});

Deno.test("the same law several times in a row is one step with substeps", () => {
  const r = solve("(A + B)(C + D)");
  const groups = groupLines(r.lines);
  eq(groups.map((g) => g.line.rule), ["given", "distributive", "associative"]);
  eq(groups[1].subs.length, 3);
  eq(groups[2].line.expression, r.final);
});

Deno.test("export leaves substeps out unless asked", () => {
  const r = solve("(A + B)(C + D)");
  eq(plainText(r.lines, r.name).trim().split("\n").length, 3);
  const all = plainText(r.lines, r.name, { substeps: true }).trim().split("\n");
  eq(all.length, 5);
  assert(all[2].trimStart().startsWith("2.2"), all[2]);
  eq(stepsMarkdown(r.lines, r.name).trim().split("\n").length, 3);
  eq(stepsMarkdown(r.lines, r.name, { substeps: true }).trim().split("\n").length, 5);
});

Deno.test("shortest route: one dual distributive step, not six expansions", () => {
  const r = solve("(A + B)(A + C)");
  eq(r.final, "A + BC");
  eq(r.lines.length, 2);
  eq(r.lines[1].rule, "distributive");
});

Deno.test("every route ends minimal and every line equals the input", () => {
  for (const text of ["AB + A'C + BC", "(A+B)(A'+C)(B+C)", "A'B' + A'B + AB", "A(A' + B) + B(B + C) + B", "A ^ B ^ C", "(AB)' + C"]) {
    const r = solve(text);
    assert(!r.error, `${text}: ${r.error}`);
    assert(r.minimal, text);
    const t = truthTable(parse(text), r.variables);
    for (const l of r.lines) eq(truthTable(l.tree, r.variables), t, `${text} ${l.expression}`);
  }
});

Deno.test("long expressions split between terms or factors", () => {
  eq(pieces(parse("AB + C"), "F").length, 2);
  assert(pieces(parse("AB + C"), "F")[0].startsWith("F = "));
  assert(pieces(parse("AB + C"), "F")[1].startsWith("{} + "));
  const f = pieces(parse("(A+B)(C+D)"), "F");
  eq(f.length, 2);
  assert(f[1].startsWith("\\left("), f[1]);
  eq(pieces(parse("A'"), "F").length, 1);
});
