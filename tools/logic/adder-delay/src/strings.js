// L2.3: every on-screen string of the Adder delay page. Unapproved (STR1): Blake edits them in strings.md.

export const UI = {
  name: "Adder delay and critical path",
  intro: "Compare how long a ripple-carry, a block-lookahead and a prefix adder take for N bits, then find the longest and shortest path through a small network of gates. Use one time unit throughout (ps below).",
  adders: "Adders",
  path: "Critical path",
  fields: {
    n: ["Bits N", "How many bits the adder adds (2 or more)."],
    k: ["Block size k", "Bits in each lookahead block (1 up to N)."],
    tFA: ["Full adder carry delay", "Time for a carry to pass one full adder."],
    tpg: ["Bit generate/propagate", "Time to make each bit's generate and propagate signals."],
    tpgBlock: ["Block generate/propagate", "Time to make a block's generate and propagate signals."],
    tAndOr: ["AND-OR carry delay", "Time for a carry to pass one block in the lookahead chain."],
    tPrefix: ["Prefix cell delay", "Time of one level of prefix cells."],
    tXor: ["Sum XOR delay", "Time of the last XOR that makes each sum bit."],
  },
  network: ["Gates", "One gate per line: name delay: inputs. A name that is no gate is a primary input arriving at 0."],
  networkSample: "g1 20: a b\ng2 30: a b\ng3 20: g2 c\ng4 25: g1 g3",
  table: { adder: "Adder", delay: "Delay", ripple: "Ripple carry", cla: "Block lookahead", prefix: "Prefix", fastest: "Fastest" },
  sweep: "Delay by width",
  gate: "Gate", gateDelay: "Delay", gateIn: "Inputs", late: "Longest arrival", early: "Shortest arrival",
  longest: "Longest path (sets the clock period): {path} = {t}",
  shortest: "Shortest path to {out} (sets how soon the output can change): {t}",
  copy: "Copy the working",
};

export const STEP = {
  ripple: "Ripple: {n} bits x {tFA} = {total}",
  cla: "Lookahead: {tpg} + {tpgBlock} + ({blocks} - 1) x {tAndOr} + {k} x {tFA} = {total}",
  prefix: "Prefix: {tpg} + {levels} levels x {tPrefix} + {tXor} = {total}",
};

export const ERRORS = {
  notNumber: "Enter a number in {field}.",
  negative: "{field} cannot be negative.",
  badWidth: "N must be a whole number, 2 or more.",
  badBlock: "k must be a whole number from 1 up to N.",
  badLine: "Line \"{line}\" is not \"name delay: inputs\".",
  badDelay: "The delay in \"{line}\" is not a number.",
  duplicate: "The gate {line} is defined twice.",
  noInputs: "The gate {line} has no inputs.",
  cycle: "The gates form a loop, so there is no longest path.",
};

export const fill = (text, params = {}) => String(text).replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
