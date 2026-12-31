// Line marks for the Workbench's SystemVerilog view (SV3): which lines have a problem, and where they go when the text is
// edited. Pure text and numbers, no DOM.
//
//   marksFor(problems, file, text)    -> { marks, unplaced }   one mark per line, with every message for that line
//   remapMarks(marks, before, after)  -> marks that are still true of `after`, on their new line numbers
//   lineOffset(text, line)            -> the character index where a line (1-based) starts; the end of the text past the end
//   describe(mark) / summary(marks)   -> the words a screen reader and a tooltip give
//
// A problem is { file, line, column, construct, message } as the importer reports it. A mark is { line, messages }.
// Lines are 1-based, as in the problems.

import { MARKS, fill } from "./strings.js";
const linesOf = (text) => String(text).split("\n");

/**
 * The marks for one file. A problem with no line, for another file, or past the last line of `text` cannot be drawn:
 * it comes back in `unplaced` (the problems list still shows it). Several problems on one line make one mark whose
 * messages are in column order, each message once.
 */
export function marksFor(problems, file, text) {
  const count = linesOf(text).length;
  const byLine = new Map(), unplaced = [];
  for (const p of problems ?? []) {
    const forThis = p.file === file || p.file === null || p.file === undefined;
    const line = Number(p.line);
    if (!forThis || !Number.isInteger(line) || line < 1 || line > count) { if (forThis || p.file !== undefined) unplaced.push(p); continue; }
    if (!byLine.has(line)) byLine.set(line, []);
    byLine.get(line).push(p);
  }
  const marks = [...byLine].sort((a, b) => a[0] - b[0]).map(([line, list]) => {
    list.sort((a, b) => (a.column ?? 0) - (b.column ?? 0));
    return { line, messages: [...new Set(list.map((p) => String(p.message)))] };
  });
  return { marks, unplaced: unplaced.filter((p) => (p.file ?? file) === file) };
}

/**
 * The marks after the text changed from `before` to `after`. The lines that are the same at the top and at the bottom are
 * found; a mark above the change stays, a mark below it moves by the number of lines added or removed, and a mark on a
 * changed line is dropped. Typing in a marked line therefore clears its mark; adding a line above keeps the rest in place.
 */
export function remapMarks(marks, before, after) {
  if (before === after) return marks;
  const a = linesOf(before), b = linesOf(after);
  const most = Math.min(a.length, b.length);
  let top = 0; while (top < most && a[top] === b[top]) top++;
  let bottom = 0; while (bottom < most - top && a[a.length - 1 - bottom] === b[b.length - 1 - bottom]) bottom++;
  const shift = b.length - a.length;
  const out = [];
  for (const m of marks) {
    const i = m.line - 1;
    if (i < top) out.push(m);
    else if (i >= a.length - bottom) out.push({ ...m, line: m.line + shift });
  }
  return out;
}

/** The index in `text` where line `line` starts (1-based); the end of the text if there are fewer lines. */
export function lineOffset(text, line) {
  let at = 0;
  for (let n = 1; n < line; n++) { const i = text.indexOf("\n", at); if (i < 0) return text.length; at = i + 1; }
  return at;
}

/** A mark's text for its tooltip. */
export const describe = (mark) => fill(MARKS.line, { line: mark.line, messages: mark.messages.join("; ") });

/** All marks as one line for the status text; "" when there are none. */
export function summary(marks) {
  if (!marks.length) return "";
  const n = marks.length;
  return fill(n === 1 ? MARKS.summary.one : MARKS.summary.other, { count: n, lines: marks.map((m) => m.line).join(", ") });
}
