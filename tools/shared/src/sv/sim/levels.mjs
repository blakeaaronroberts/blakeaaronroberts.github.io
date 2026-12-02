// Four-valued logic functions: the levels "0", "1", "X" (unknown) and "Z" (floating).
// Split out of logic.mjs (CM2) so the word models can use them without a cycle;
// logic.mjs re-exports everything here, so existing imports are unchanged.
//
// Levels are the strings "0", "1", "X" (unknown) and "Z" (floating), as in the
// circuit, scenario and trace formats. Gates read Z on an input as X, and never
// drive Z themselves. X spreads only where the output really is unknown:
// AND with a 0 is 0 whatever the other input is; AND with an X and a 1 is X.

/** Z on an input reads as X. */
export const read = (v) => (v === "Z" ? "X" : v);

export function not(a) {
  a = read(a);
  return a === "0" ? "1" : a === "1" ? "0" : "X";
}

export function and(...inputs) {
  const v = inputs.map(read);
  if (v.includes("0")) return "0";
  return v.every((x) => x === "1") ? "1" : "X";
}

export function or(...inputs) {
  const v = inputs.map(read);
  if (v.includes("1")) return "1";
  return v.every((x) => x === "0") ? "0" : "X";
}

export function xor(...inputs) {
  const v = inputs.map(read);
  if (v.includes("X")) return "X";
  return v.filter((x) => x === "1").length % 2 === 1 ? "1" : "0";
}

/** Majority of three: the carry of a full adder. Known as soon as two inputs agree. */
export function majority(a, b, c) {
  const v = [a, b, c].map(read);
  const ones = v.filter((x) => x === "1").length;
  const zeros = v.filter((x) => x === "0").length;
  return ones >= 2 ? "1" : zeros >= 2 ? "0" : "X";
}

/** Two-way choice by `s`. With s unknown, the output is known only if both inputs agree. */
export function choose(s, i0, i1) {
  s = read(s);
  i0 = read(i0);
  i1 = read(i1);
  if (s === "0") return i0;
  if (s === "1") return i1;
  return i0 === i1 && i0 !== "X" ? i0 : "X";
}

// ---- stored state (moved here from logic.mjs in CM3 so the stateful word models can use it) ----
//
// A sequential model is written for known levels; `lift` makes it four-valued: every input (and
// the state) that is X or Z is tried as both 0 and 1, and a result is known only if every try agrees.

const BIT = ["0", "1"];

export function lift(rule, levels) {
  const names = Object.keys(levels);
  let merged = null;
  const tryAll = (i, bits) => {
    if (i === names.length) {
      const out = rule(bits);
      if (merged === null) merged = { ...out };
      else for (const k of Object.keys(out)) if (merged[k] !== out[k]) merged[k] = "X";
      return;
    }
    const v = read(levels[names[i]]);
    for (const b of v === "X" ? BIT : [v]) tryAll(i + 1, { ...bits, [names[i]]: b });
  };
  tryAll(0, {});
  return merged;
}


/**
 * The clock edge since the last evaluation: "1" for an edge, "0" for none,
 * "X" when the change might be an edge (for rising: 0 to X, or X to 1). A clock
 * that has not changed is never an edge, so re-evaluating at one instant is safe.
 * The first known level (0 or 1) is the baseline, never an edge, whenever it
 * arrives (a clock may reach the flip-flop late, through gates with delays).
 */
export function edgeOf(state, clk, falling) {
  const before = state.clk;
  const now = read(clk);
  if (before === null) { // no known level yet
    if (now !== "X") state.clk = now;
    return "0";
  }
  state.clk = now;
  const [from, to] = falling ? ["1", "0"] : ["0", "1"];
  if (before === now) return "0";
  if (before === from && now === to) return "1";
  if ((before === from && now === "X") || (before === "X" && now === to)) return "X";
  return "0";
}

