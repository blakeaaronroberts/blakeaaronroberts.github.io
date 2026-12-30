// Flip-flop excitation: what each flip-flop's inputs must be for a bit to go from q to q+. D, JK, T, SR. No DOM.
// Circuits are D only (Blake, D3); JK, T and SR are for equations, tables and SystemVerilog.
// "-" is a don't care. An unspecified next state ("-") makes every pin "-".
import { transitionTable } from "./tabled.js";

/** Flip-flop types with excitation rules. */
export const FLIPFLOPS = ["d", "jk", "t", "sr"];
/** The pins of each type, and the name of each excitation function for a state bit. */
export const PINS = { d: ["D"], jk: ["J", "K"], t: ["T"], sr: ["S", "R"] };
export const pinFunctionName = (ff, pin, bit) => (ff === "d" ? `${bit}_next` : `${pin}_${bit}`);

const RULE = {
  d: (q, n) => ({ D: n }),
  jk: (q, n) => (q === "0" ? { J: n, K: "-" } : { J: "-", K: n === "1" ? "0" : "1" }),
  t: (q, n) => ({ T: q === n ? "0" : "1" }),
  // S=R=1 is never used, so the characteristic rule q+ = S + R'q holds for every row.
  sr: (q, n) => (q === "0" ? { S: n, R: n === "1" ? "0" : "-" } : { S: n === "1" ? "-" : "0", R: n === "1" ? "0" : "1" }),
};

/** The pin values for one bit going from q to n ("0", "1" or "-" for an unspecified next). */
export function excite(ff, q, n) {
  if (!RULE[ff]) throw new Error(`unknown flip-flop type "${ff}"`);
  if (n === "-") return Object.fromEntries(PINS[ff].map((p) => [p, "-"]));
  return RULE[ff](q, n);
}

/** The four-row excitation table of a flip-flop: [{ q, next, pins }] (the textbook table). */
export const excitationRule = (ff) => ["00", "01", "10", "11"].map((qn) => ({ q: qn[0], next: qn[1], pins: excite(ff, qn[0], qn[1]) }));

/** The next state of a flip-flop given its pins (inverse of excite, to check a table). Throws on S=R=1. */
export function apply(ff, q, pins) {
  if (ff === "d") return pins.D;
  if (ff === "t") return pins.T === "1" ? (q === "1" ? "0" : "1") : q;
  if (ff === "jk") return q === "0" ? pins.J : pins.K === "1" ? "0" : "1";
  if (pins.S === "1" && pins.R === "1") throw new Error("S and R are both 1");
  return pins.S === "1" ? "1" : pins.R === "1" ? "0" : q;
}

/**
 * The excitation table of a machine: { flipflop, bits, pins: [names], rows } with rows { state, code, inputs, next, next_code, status, pins: { name: level } }.
 * One row per state and input combination (transitionTable's); pins named like the excitation functions (D: S1_next, JK: J_S1 ...).
 */
export function excitationTable(doc, flipflop = "d") {
  const t = transitionTable(doc), names = t.bits.flatMap((b) => PINS[flipflop].map((p) => pinFunctionName(flipflop, p, b)));
  const rows = t.rows.map((r) => {
    const pins = {};
    t.bits.forEach((b, i) => { const e = excite(flipflop, r.code[i], r.next_code[i]); for (const p of PINS[flipflop]) pins[pinFunctionName(flipflop, p, b)] = e[p]; });
    return { state: r.state, code: r.code, inputs: r.inputs, next: r.next, next_code: r.next_code, status: r.status, pins };
  });
  return { flipflop, bits: t.bits, pins: names, rows };
}
