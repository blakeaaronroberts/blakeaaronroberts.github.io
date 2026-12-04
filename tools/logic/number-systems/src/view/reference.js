// N1.2: the Reference disclosure's content as an element tree: digit table, ranges per system, the same bits in each system.
// Every value is computed from numbers.js (ranges, decoding); nothing is typed in. No DOM.

import { h } from "./vnode.js";
import { rangeFor, decode, toBits, SYSTEMS, SYSTEM_NAMES } from "../numbers.js";
import { COLS, FRAME, fill } from "../strings.js";

const head = (names) => h("thead", {}, h("tr", {}, names.map((n) => h("th", { scope: "col" }, n))));
const box = (...kids) => h("div", { class: "ns-box" }, h("table", { class: "ns-table" }, kids));
const part = (title, ...kids) => h("section", { class: "ns-ref" }, h("h4", {}, title), kids);

/** Digits 0 to 15 in decimal, binary, hexadecimal and BCD (a BCD digit is 0 to 9 only). */
export function digitsTable() {
  const rows = [];
  for (let d = 0; d < 16; d++) rows.push(h("tr", {}, h("td", {}, String(d)), h("td", {}, h("code", {}, d.toString(2).padStart(4, "0"))), h("td", {}, d.toString(16).toUpperCase()), h("td", {}, d <= 9 ? h("code", {}, d.toString(2).padStart(4, "0")) : FRAME.noBcd)));
  return box(head([COLS.decimal, COLS.binary, COLS.hex, COLS.bcd]), h("tbody", {}, rows));
}

/** Smallest to largest value of each system, for a few widths. */
export function rangesTable(widths = [4, 8, 16, 32]) {
  const rows = SYSTEMS.map((s) => h("tr", {}, h("th", { scope: "row" }, SYSTEM_NAMES[s]), widths.map((n) => { const r = rangeFor(n, s); return h("td", {}, `${r.min} to ${r.max}`); })));
  return box(head([COLS.system, ...widths.map((n) => fill(FRAME.rangeFor, { n }))]), h("tbody", {}, rows));
}

/** All 4-bit patterns read in each system. */
export function sameBitsTable(n = 4) {
  const rows = [];
  for (let p = 0n; p < 1n << BigInt(n); p++) {
    rows.push(h("tr", {}, h("td", {}, h("code", {}, toBits(p, n))), SYSTEMS.map((s) => { const d = decode(p, n, s); return h("td", {}, d.negativeZero ? "-0" : String(d.value)); })));
  }
  return box(head([COLS.bits, ...SYSTEMS.map((s) => SYSTEM_NAMES[s])]), h("tbody", {}, rows));
}

/** The whole Reference body. */
export function referenceNode() {
  return h("div", { class: "ns-reference" }, part(FRAME.refDigits, digitsTable()), part(FRAME.refRanges, rangesTable()), part(FRAME.refSame, sameBitsTable()));
}
