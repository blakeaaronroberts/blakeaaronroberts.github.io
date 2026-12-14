// N1.2: draws worked steps (from worked/*.js) as an element tree (vnode.js), and the answer strip. No DOM.
//
// A step is { key, params, layout, rows, result }. This file knows these layouts (Convert uses the first four, Signed the last three):
//   expansion  digit times place value, a TeX line (typeset by the page), then the terms
//   ladder     division: one table row per division, the digit column is what is read upward
//   multiply   fraction times the base: one row per product, the digit column is what is read downward; rows from the
//              repeat on are marked (class and an overline on the digit), so colour is never the only sign
//   groups     bit groups and digits side by side
//   range      N1.3: a table of each system, its smallest and largest value, and whether the value fits
//   bits       N1.3: the bits a step starts from, in mono; the model writes the whole result line
//   sums       N1.3: one line per pattern: the system, the bits, then the weights added up
//   nibbles    N1.5: a Digit row over a Bits row (4 bits for each decimal digit)
//   bcdcols    N1.5: BCD addition, one row per digit place from the right, with the 0110 correction
//   fields     N1.6: the sign, exponent and fraction bits side by side (rows { name, bits })
// A step with no rows shows only its label and result. The digit or term a step names is class "ns-hit" (accent, bold, underline).

import { h } from "./vnode.js";
import { say, COLS, FRAME, UI, NAMES, fill } from "../strings.js";
import { SYSTEM_NAMES } from "../numbers.js";
import { grp } from "../worked/signed.js";
import { sub, DIGITS } from "../../../../shared/src/logic/positional.js";

/** A repeating block is drawn with an overline on each digit: "0.0(1001)" -> "0.0" + digits each followed by U+0305. */
export const drawRepeat = (s) => String(s).replace(/\(([0-9A-F]+)\)/g, (m, b) => [...b].map((c) => c + "\u0305").join(""));

const overline = (c) => c + "\u0305";
const head = (names) => h("thead", {}, h("tr", {}, names.map((n) => h("th", { scope: "col" }, n))));
const table = (cls, ...kids) => h("div", { class: "ns-box" }, h("table", { class: `ns-work ${cls}` }, kids));
const hit = (t) => h("span", { class: "ns-hit" }, t);

// Steps that give a list (not one value) do not start their result with "=".
const LIST = new Set(["divide", "multiply"]);

function expansionBody(s) {
  if (s.key === "expand" && s.rows.length) {
    const pieces = s.rows.map((r) => `${r.value}\\cdot ${r.base}^{${r.exp}}`);
    return h("p", { class: "ns-tex" }, pieces.map((p, i) => [i ? " + " : "", h("span", { class: "ns-term" }, `\\(${p}\\)`)]));
  }
  return null;
}

function ladderBody(s) {
  if (!s.rows.length) return null;
  return table("ns-ladder", head([COLS.divide, COLS.quotient, COLS.remainder, COLS.digit]),
    h("tbody", {}, s.rows.map((r) => h("tr", {}, h("td", {}, `${r.dividend} ÷ ${r.divisor}`), h("td", {}, String(r.quotient)), h("td", {}, String(r.remainder)), h("td", {}, hit(r.digit))))));
}

/** `from` is the 1-based row where the repeat starts, or 0 for none. */
function multiplyBody(s, from) {
  if (!s.rows.length) return null;
  return table("ns-multiply", head([COLS.multiply, COLS.product, COLS.wholePart]),
    h("tbody", {}, s.rows.map((r, i) => {
      const rep = from > 0 && i + 1 >= from;
      const d = "0123456789ABCDEF"[r.digit];
      return h("tr", { class: rep ? "ns-repeat" : false }, h("td", {}, `${r.before} × ${r.factor}`), h("td", {}, r.product), h("td", {}, hit(rep ? overline(d) : d)));
    })));
}

function groupsBody(s) {
  if (!s.rows.length) return null;
  const toDigits = s.key === "group";   // bits in, digit out; the other way for "split"
  const cell = (r) => (toDigits ? r.bits : r.digit);
  const out = (r) => (toDigits ? r.digit : r.bits);
  const cols = [];
  s.rows.forEach((r, i) => { if (r.part === "frac" && (i === 0 || s.rows[i - 1].part === "int")) cols.push(null); cols.push(r); });
  const line = (label, f, cls) => h("tr", {}, h("th", { scope: "row" }, label), cols.map((r) => h("td", { class: cls }, r ? f(r) : ".")));
  return table("ns-groups", h("tbody", {}, line(toDigits ? COLS.bits : COLS.digit, cell, false), line(toDigits ? COLS.digit : COLS.bits, (r) => hit(out(r)), false)));
}

function rangeBody(s) {
  return table("ns-range", head(FRAME.rangeHead), h("tbody", {}, s.rows.map((r) =>
    h("tr", { class: r.fits ? false : "ns-nofit" }, h("th", { scope: "row" }, SYSTEM_NAMES[r.system]), h("td", {}, r.min), h("td", {}, r.max), h("td", {}, r.fits ? FRAME.yes : FRAME.no)))));
}

const bitsBody = (s) => (s.rows.length ? h("div", { class: "ns-bitlines" }, s.rows.map((r) => h("p", { class: "ns-bits" }, h("code", {}, grp(r.bits))))) : null);

function weightsBody(s) {
  return table("ns-weighted", h("tbody", {}, s.rows.map((r) => h("tr", {}, h("th", { scope: "row" }, r.label ?? SYSTEM_NAMES[r.system]), h("td", {}, grp(r.bits)), h("td", {}, r.text)))));
}

/** N1.4: one text line per row, in mono. */
const linesBody = (s) => (s.rows.length ? h("div", { class: "ns-bitlines" }, s.rows.map((t) => h("p", { class: "ns-bits" }, h("code", {}, t)))) : null);

/** N1.4: the column grid: a column-number row, then Carry, the two numbers and the sum; an extra left column holds the carry out. */
function columnsBody(s) {
  const g = s.grid, cols = [...s.rows].reverse();   // left to right
  const hd = h("thead", {}, h("tr", {}, h("th", { scope: "col" }, UI.column), h("th", { scope: "col", class: "ns-out" }, UI.carryOutHead), cols.map((c) => h("th", { scope: "col" }, String(c.i)))));
  const carryOut = s.rows[s.rows.length - 1].carryOut;
  const row = (label, out, f, cls) => h("tr", { class: cls }, h("th", { scope: "row" }, label), h("td", { class: "ns-out" }, out), cols.map((c) => h("td", {}, f(c))));
  const mark = (v) => (v ? hit(String(v)) : String(v));
  return table("ns-columns", hd, h("tbody", {},
    row(UI.carry, "", (c) => mark(c.carryIn), "ns-carries"),
    row("A", "", (c) => DIGITS[c.a], false),
    row(g.bRow, "", (c) => DIGITS[c.b], false),
    row(UI.sumRow, mark(carryOut), (c) => DIGITS[c.digit], "ns-sumrow")));
}

/** N1.5: a digit row over a bits row, side by side (encode and decode). */
function nibblesBody(s) {
  const line = (label, f, cls) => h("tr", {}, h("th", { scope: "row" }, label), s.rows.map((r) => h("td", { class: cls }, f(r))));
  return table("ns-groups ns-nibbles", h("tbody", {}, line(COLS.digit, (r) => r.digit, false), line(COLS.bits, (r) => hit(r.bits), false)));
}

/** N1.5: one row per digit place, from the right: the 4-bit digits, the carry, the 5-bit sum, and the 0110 correction when the sum is above 1001. */
function bcdColsBody(s) {
  return table("ns-bcdcols", head(COLS.bcdCols), h("tbody", {}, s.rows.map((r) =>
    h("tr", { class: r.fix ? "ns-fixrow" : false }, h("th", { scope: "row" }, String(r.i)), h("td", {}, r.a), h("td", {}, r.b), h("td", {}, String(r.carryIn)), h("td", {}, r.raw),
      h("td", {}, r.fix ? hit(FRAME.yes) : FRAME.no), h("td", {}, r.fix ? r.fixed : "—"), h("td", {}, hit(r.digit)), h("td", {}, String(r.carryOut))))));
}


/** N1.6: the sign, exponent and fraction side by side: a name row over a bits row. */
function fieldsBody(s) {
  const g4 = (b) => b.replace(/(.{4})(?=.)/g, "$1 ");
  return table("ns-groups ns-fieldrow", head(s.rows.map((r) => `${r.name} (${r.bits.length})`)), h("tbody", {}, h("tr", {}, s.rows.map((r) => h("td", {}, hit(r.name === NAMES.field.fraction ? g4(r.bits) : r.bits))))));
}

/** The working block of one step (or null). */
export function stepBody(s, all = [s]) {
  if (s.layout === "expansion") return expansionBody(s);
  if (s.layout === "ladder") return ladderBody(s);
  if (s.layout === "multiply") {
    const rep = all.find((x) => x.layout === "multiply" && x.key === "repeats");
    return multiplyBody(s, rep ? rep.params.k : 0);
  }
  if (s.layout === "groups") return groupsBody(s);
  if (s.layout === "range") return rangeBody(s);
  if (s.layout === "bits") return bitsBody(s);
  if (s.layout === "sums") return weightsBody(s);
  if (s.layout === "lines") return linesBody(s);
  if (s.layout === "columns") return columnsBody(s);
  if (s.layout === "nibbles") return nibblesBody(s);
  if (s.layout === "bcdcols") return bcdColsBody(s);
  if (s.layout === "fields") return fieldsBody(s);
  throw new Error(`no drawing for layout "${s.layout}"`);
}

/** One list item: number, label, working, result. */
export function stepItem(s, all = [s]) {
  return h("li", { class: `ns-step ns-${s.layout}`, "data-key": s.key },
    h("div", { class: "ns-label" }, say(s.key, s.params)),
    stepBody(s, all),
    s.result ? h("p", { class: "ns-line" }, resultLine(s)) : null);
}

/** The ordered list of steps; `shown` limits it to the first steps (step-through). */
export function stepsNode(steps, shown = steps.length) {
  return h("ol", { class: "ns-worked" }, steps.slice(0, shown).map((s) => stepItem(s, steps)));
}

/** The answer strip: `2D.4₁₆ = 101101.01₂` in mono, then the check line. `source` is the typed number with its base, as text. */
export function answerNode(source, r) {
  const a = r.answer, ok = r.check.ok;
  const sign = a.numeral.truncated ? "≈" : "=";
  return h("div", { class: "ns-strip", "data-tone": ok ? "yes" : "no" },
    h("p", { class: "ns-answer" }, h("span", { class: "ns-label" }, UI.answer), " ", h("code", {}, `${source} ${sign} ${a.overline}${sub(r.to)}`),
      a.numeral.truncated ? [" ", h("span", { class: "ns-cut" }, `(${fill(FRAME.cut, { k: a.numeral.frac.length })})`)] : null),
    h("p", { class: "ns-checkline" }, ok ? `${UI.convertedBack}: ${r.check.text}` : FRAME.checkFailed));
}

/** The line under a step: "= result", the terms then "= result" for a sum, or the bare list for a division or multiplication. */
function resultLine(s) {
  if (["range", "bits", "sums", "lines", "columns", "nibbles", "bcdcols", "fields"].includes(s.layout)) return s.result;   // Signed: the model writes the whole line
  if (s.key === "sum" && s.rows.length) return drawRepeat(`${s.rows.map((r) => r.term).join(" + ")} = ${s.result}`);
  return (LIST.has(s.key) ? "" : "= ") + drawRepeat(s.result);
}

/** N1.3: the Signed answer strip: one line per system (or the value), then the check line. */
export function signedAnswerNode(r) {
  const ok = r.check ? r.check.ok : true;
  const none = r.mode === "encode" && r.answer.lines.every((l) => !l.fits);
  const lines = r.answer.lines.map((l) => h("p", { class: "ns-answer" }, h("span", { class: "ns-label" }, l.label), " ", h("code", {}, l.fits === false ? FRAME.doesNotFit : l.text)));
  return h("div", { class: "ns-strip", "data-tone": ok && !none ? "yes" : "no" }, lines,
    r.check ? h("p", { class: "ns-checkline" }, ok ? `${UI.readBack}: ${r.check.text}` : FRAME.checkFailed) : null);
}

/** N1.4: the Add and subtract answer strip: one line per result (a flagged line starts with "!" and says "overflow"), then the check line. */
export function addAnswerNode(r) {
  const bad = r.answer.lines.some((l) => l.flag);
  return h("div", { class: "ns-strip", "data-tone": r.check.ok && !bad ? "yes" : "no" },
    r.answer.lines.map((l) => h("p", { class: l.flag ? "ns-answer ns-over" : "ns-answer" }, h("span", { class: "ns-label" }, l.label), " ", h("code", {}, l.text))),
    h("p", { class: "ns-checkline" }, r.check.ok ? `${UI.checkedByValue}: ${r.check.text}` : FRAME.checkFailed));
}
