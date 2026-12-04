// Word models (CM2): element types whose pins can carry a word.
//
// A model here says how wide each pin is (`words(e)`), and its `inputs`,
// `outputs` and `evaluate` use the bit pins from words.mjs: pin `A` at 4 bits is
// A_0 (least significant) to A_3; at 1 bit it is plain `A`, as in the pack.
// Each is written from the four-valued functions in levels.mjs, so an X or Z
// spreads only where the output really depends on it.
//
// Widths come from params.bits. When it is absent, the model uses the symbol
// pack's default for that type (PACK_DEFAULT_BITS), because that is the width
// the symbol is drawn with. tests/words.test.mjs checks the table against
// symbols/*.json. A width is a whole number from 1 to MAX_WORD.

import { read, not, and, or, xor, majority } from "./levels.mjs";
import { bitPins } from "./words.mjs";

export const MAX_WORD = 256;

/**
 * The width a type is drawn with when params.bits is absent: the `default` of
 * its `bits` parameter in symbols/<type>.json. A type whose base symbol has no
 * `bits` parameter (mux, demux) is drawn 1 bit wide.
 */
export const PACK_DEFAULT_BITS = {
  constant: 4,
  mux: 1,
  demux: 1,
  adder: 4,
  subtractor: 4,
  adder_subtractor: 4,
  incrementer: 4,
  equality_comparator: 4,
  magnitude_comparator: 4,
  shifter: 4,
  register: 4,
  shift_register: 4,
  counter: 4,
  lfsr: 4,
  register_file: 4,
  sram: 8,
  rom: 8,
};

/**
 * Other options whose default the pack states, for the bus helpers (the `default` of the
 * parameter in symbols/<type>.json); a test checks them.
 */
export const PACK_DEFAULT_PARAMS = {
  constant: { bits: 4 },
  bus_concat: { n: 2 },
  bus_replicate: { n: 2 },
  sign_extend: { in_bits: 8, out_bits: 32 },
  zero_extend: { in_bits: 8, out_bits: 32 },
};

/** params[name] must be one of `allowed` (the first is the default). */
export function oneOf(e, name, allowed) {
  const v = e.params?.[name] ?? allowed[0];
  if (!allowed.includes(v)) {
    throw new Error(`${e.id}: params.${name} must be ${allowed.map((a) => JSON.stringify(a)).join(" or ")}, not ${JSON.stringify(v)}`);
  }
}

export function whole(e, name, v, min = 1, max = MAX_WORD) {
  if (!Number.isInteger(v) || v < min || v > max) {
    throw new Error(`${e.id}: params.${name} must be a whole number from ${min} to ${max}, not ${JSON.stringify(v)}`);
  }
}

/** The element's width, from params.bits or the pack's default for its type. */
export const bitsOf = (type, params) => params?.bits ?? PACK_DEFAULT_BITS[type];
export function checkBits(e) {
  whole(e, "bits", bitsOf(e.type, e.params));
}

/** The levels of a word pin, least significant first. */
export const get = (inputs, pin, width) => bitPins(pin, width).map((p) => inputs[p]);
/** Put a word (an array of levels, least significant first) on an output pin. */
const put = (out, pin, bits) => bitPins(pin, bits.length).forEach((p, i) => { out[p] = bits[i]; });

/**
 * Build a word model from `shape(params, type)`, which returns the widths of
 * the pins: { in: { pin: width }, out: { pin: width } } (in the pack's order).
 * `evaluate(words, params, shape, state)` gets (state: the element's own state object, for storing models) the input words as arrays and returns
 * the output words as arrays (a pin of one bit is an array of one level).
 */
export function wordModel(type, shape, extra, evaluate) {
  const side = (which) => (e) => Object.entries(shape(e.params ?? {}, type)[which]).flatMap(([p, w]) => bitPins(p, w));
  return {
    inputs: side("in"),
    outputs: side("out"),
    words: (e) => {
      const s = shape(e.params ?? {}, type);
      return { ...s.in, ...s.out };
    },
    ...extra,
    evaluate: (inputs, state, params) => {
      const s = shape(params, type);
      const words = Object.fromEntries(Object.entries(s.in).map(([p, w]) => [p, get(inputs, p, w)]));
      const out = {};
      for (const [pin, bits] of Object.entries(evaluate(words, params, s, state))) put(out, pin, bits);
      return out;
    },
  };
}

/** The inputs a select value could take, given select bits S0 (low) up, each 0, 1 or X. */
export function candidates(count, sel) {
  let idx = [0];
  sel.forEach((s, bit) => {
    const v = read(s);
    idx = idx.flatMap((i) => (v === "0" ? [i] : v === "1" ? [i | (1 << bit)] : [i, i | (1 << bit)]));
  });
  return idx.filter((i) => i < count);
}

/** A bit is known only if every candidate gives the same known level. */
export const agree = (vals) => (vals.every((v) => v === vals[0]) ? vals[0] : "X");

const MUX_SIZES = [2, 4, 8];
const selBits = (n) => Math.log2(n);
export const range = (n) => Array.from({ length: n }, (_, i) => i);

/**
 * N:1 multiplexer of words (params.n 2, 4 or 8; params.bits; params.en "on"
 * adds EN, active-high). An unknown select bit leaves several inputs possible;
 * a bit of the output is known only if they agree on it. A disabled mux
 * (EN = 0) outputs 0 in every bit, as a disabled decoder does; EN unknown is X
 * unless the choice is 0. Select and enable are one bit each.
 */
const mux = wordModel(
  "mux",
  (p, type) => {
    const n = p.n ?? 2;
    const w = bitsOf(type, p);
    return {
      in: {
        ...Object.fromEntries(range(n).map((i) => [`I${i}`, w])),
        ...Object.fromEntries(range(selBits(n)).map((i) => [`S${i}`, 1])),
        ...(p.en === "on" ? { EN: 1 } : {}),
      },
      out: { Y: w },
    };
  },
  {
    optional: { EN: "1" },
    check: (e) => {
      checkBits(e);
      const n = e.params?.n ?? 2;
      if (!MUX_SIZES.includes(n)) throw new Error(`${e.id}: params.n must be 2, 4 or 8, not ${JSON.stringify(n)}`);
      oneOf(e, "en", ["off", "on"]);
    },
  },
  (w, p) => {
    const n = p.n ?? 2;
    const cands = candidates(n, range(selBits(n)).map((i) => w[`S${i}`][0]));
    const en = p.en === "on" ? w.EN[0] : "1";
    return { Y: w.I0.map((_, b) => and(en, agree(cands.map((i) => read(w[`I${i}`][b]))))) };
  },
);

/**
 * 1:N demultiplexer of words (params.n 2, 4 or 8; params.bits): Y<i> is I while
 * the select S (S0 low) equals i, and 0 otherwise, as a decoder's outputs are.
 * With an unknown select bit an output is 0 where the known bits rule it out
 * and otherwise each bit is I's bit AND an unknown, so X unless that bit is 0.
 */
const demux = wordModel(
  "demux",
  (p, type) => {
    const n = p.n ?? 2;
    const w = bitsOf(type, p);
    return {
      in: { I: w, ...Object.fromEntries(range(selBits(n)).map((i) => [`S${i}`, 1])) },
      out: Object.fromEntries(range(n).map((i) => [`Y${i}`, w])),
    };
  },
  {
    check: (e) => {
      checkBits(e);
      const n = e.params?.n ?? 2;
      if (!MUX_SIZES.includes(n)) throw new Error(`${e.id}: params.n must be 2, 4 or 8, not ${JSON.stringify(n)}`);
    },
  },
  (w, p) => {
    const n = p.n ?? 2;
    const out = {};
    for (let o = 0; o < n; o++) {
      const match = and(...range(selBits(n)).map((b) => ((o >> b) & 1 ? w[`S${b}`][0] : not(w[`S${b}`][0]))));
      out[`Y${o}`] = w.I.map((bit) => and(match, bit));
    }
    return out;
  },
);

// ---- arithmetic ----------------------------------------------------------------
//
// Ripple through the bit functions, least significant bit first: a carry (or borrow)
// that is known stays known, and an unknown spreads upward only where it can reach.
// The same unknown on several inputs counts as independent (as in the gate models), so
// a result can be X where an exact analysis would know it.

/** Add a and b (arrays, least significant first) with carry in c: { sum, carry }. */
function ripple(a, b, c) {
  const sum = [];
  for (let i = 0; i < a.length; i++) {
    sum.push(xor(a[i], b[i], c));
    c = majority(a[i], b[i], c);
  }
  return { sum, carry: c };
}

/** A + B + Cin: S and the carry out Cout. An unconnected Cin is 0. */
const adder = wordModel(
  "adder",
  (p, type) => ({ in: { A: bitsOf(type, p), B: bitsOf(type, p), Cin: 1 }, out: { S: bitsOf(type, p), Cout: 1 } }),
  { optional: { Cin: "0" }, check: checkBits },
  (w) => {
    const { sum, carry } = ripple(w.A, w.B, w.Cin[0]);
    return { S: sum, Cout: [carry] };
  },
);

/** A - B - Bin: Diff, and Bout is 1 when the result is below zero (B and Bin above A). An unconnected Bin is 0. */
const subtractor = wordModel(
  "subtractor",
  (p, type) => ({ in: { A: bitsOf(type, p), B: bitsOf(type, p), Bin: 1 }, out: { Diff: bitsOf(type, p), Bout: 1 } }),
  { optional: { Bin: "0" }, check: checkBits },
  (w) => {
    const diff = [];
    let bin = w.Bin[0];
    for (let i = 0; i < w.A.length; i++) {
      diff.push(xor(w.A[i], w.B[i], bin));
      bin = majority(not(w.A[i]), w.B[i], bin); // a borrow is the carry of (not A) + B + borrow
    }
    return { Diff: diff, Bout: [bin] };
  },
);

/**
 * SUB = 0: A + B. SUB = 1: A - B, computed as A + (not B) + 1, so Cout is the
 * carry of that sum: 1 means no borrow (A at least B), 0 means A is below B.
 * An unconnected SUB is 0.
 */
const adder_subtractor = wordModel(
  "adder_subtractor",
  (p, type) => ({ in: { A: bitsOf(type, p), B: bitsOf(type, p), SUB: 1 }, out: { S: bitsOf(type, p), Cout: 1 } }),
  { optional: { SUB: "0" }, check: checkBits },
  (w) => {
    const sub = w.SUB[0];
    const { sum, carry } = ripple(w.A, w.B.map((b) => xor(b, sub)), sub);
    return { S: sum, Cout: [carry] };
  },
);

/** Y is A + 1, wrapping to 0 after all ones. */
const incrementer = wordModel(
  "incrementer",
  (p, type) => ({ in: { A: bitsOf(type, p) }, out: { Y: bitsOf(type, p) } }),
  { check: checkBits },
  (w) => {
    let c = "1";
    return { Y: w.A.map((a) => { const y = xor(a, c); c = and(a, c); return y; }) };
  },
);

/**
 * A shifted by SHAMT (params.kind sll, srl, sra, rol or ror; default sll).
 * SHAMT has ceil(log2 bits) bits, at least 1. sll and srl shift in 0s; sra
 * repeats the top bit; rol and ror rotate (the amount is taken mod bits). An
 * unknown SHAMT bit leaves several amounts possible; an output bit is known
 * only if they agree on it.
 */
const KINDS = ["sll", "srl", "sra", "rol", "ror"];
const shamtBits = (w) => Math.max(1, Math.ceil(Math.log2(w)));
const shifter = wordModel(
  "shifter",
  (p, type) => ({ in: { A: bitsOf(type, p), SHAMT: shamtBits(bitsOf(type, p)) }, out: { Y: bitsOf(type, p) } }),
  { check: (e) => { checkBits(e); oneOf(e, "kind", KINDS); } },
  (w, p) => {
    const n = w.A.length;
    const mod = (x) => ((x % n) + n) % n;
    const source = { // the A bit that lands in output bit b after a shift of s
      sll: (b, s) => (b - s >= 0 ? w.A[b - s] : "0"),
      srl: (b, s) => (b + s < n ? w.A[b + s] : "0"),
      sra: (b, s) => (b + s < n ? w.A[b + s] : w.A[n - 1]),
      rol: (b, s) => w.A[mod(b - s)],
      ror: (b, s) => w.A[mod(b + s)],
    }[p.kind ?? "sll"];
    const amounts = candidates(2 ** w.SHAMT.length, w.SHAMT);
    return { Y: range(n).map((b) => agree(amounts.map((s) => read(source(b, s))))) };
  },
);

// ---- comparators ---------------------------------------------------------------

/** Equality of two words: 1 when every bit pair is equal; 0 as soon as one pair is known unequal. */
const equality_comparator = wordModel(
  "equality_comparator",
  (p, type) => ({ in: { A: bitsOf(type, p), B: bitsOf(type, p) }, out: { EQ: 1 } }),
  { check: checkBits },
  (w) => ({ EQ: [and(...w.A.map((a, i) => not(xor(a, w.B[i]))))] }),
);

/**
 * Magnitude comparison. Going from the most significant bit down, the result so far is
 * "equal" until a bit pair differs, which settles it as greater or less. With unknown bits
 * the set of results still possible is tracked (not a level per result), so a known higher
 * pair that differs decides it whatever is below, and an unknown pair above a known one
 * does not lose what the lower bits fix. GT, EQ or LT is 1 when it is the only result
 * possible, 0 when it is not possible, X otherwise. params.signed "on": two's complement,
 * so the top bit of both words is flipped first. The bits are taken as independent, as in
 * the gate models.
 */
const magnitude_comparator = wordModel(
  "magnitude_comparator",
  (p, type) => ({ in: { A: bitsOf(type, p), B: bitsOf(type, p) }, out: { GT: 1, EQ: 1, LT: 1 } }),
  { check: (e) => { checkBits(e); oneOf(e, "signed", ["off", "on"]); } },
  (w, p) => {
    let possible = new Set(["EQ"]);
    for (let i = w.A.length - 1; i >= 0; i--) {
      let [a, b] = [read(w.A[i]), read(w.B[i])];
      if (p.signed === "on" && i === w.A.length - 1) [a, b] = [not(a), not(b)];
      const next = new Set();
      for (const result of possible) {
        if (result !== "EQ") { next.add(result); continue; }
        for (const x of a === "X" ? ["0", "1"] : [a]) for (const y of b === "X" ? ["0", "1"] : [b]) next.add(x === y ? "EQ" : x > y ? "GT" : "LT");
      }
      possible = next;
    }
    const level = (k) => (!possible.has(k) ? "0" : possible.size === 1 ? "1" : "X");
    return { GT: [level("GT")], EQ: [level("EQ")], LT: [level("LT")] };
  },
);

// ---- bus helpers ---------------------------------------------------------------
//
// Wires, not logic: a bus helper passes levels through (a Z stays Z), has no
// delay (noDelay), and names its widths in options because the pack's pins carry none.

const WIRE = { noDelay: true };
/** An option's value: params[name], else the pack's default for the type (PACK_DEFAULT_PARAMS), else \`fallback\`. */
const opt = (type, params, name, fallback) => params[name] ?? PACK_DEFAULT_PARAMS[type]?.[name] ?? fallback;

/** Constant source: params.bits, params.value (a whole number, or a string of 0 1 X Z, most significant first). */
function constantBits(e) {
  const p = e.params ?? {};
  const bits = bitsOf("constant", p);
  const v = p.value;
  if (v === undefined) throw new Error(`${e.id}: params.value is required (a whole number, or a string of 0, 1, X and Z, most significant first)`);
  if (typeof v === "string") {
    if (!/^[01XZ]+$/.test(v)) throw new Error(`${e.id}: params.value ${JSON.stringify(v)} may hold only 0, 1, X and Z`);
    if (v.length !== bits) throw new Error(`${e.id}: params.value ${JSON.stringify(v)} must be exactly ${bits} characters (params.bits)`);
    return [...v].reverse();
  }
  if (!Number.isInteger(v)) throw new Error(`${e.id}: params.value must be a whole number or a string, not ${JSON.stringify(v)}`);
  if (bits > 52) throw new Error(`${e.id}: a ${bits}-bit constant needs params.value as a string of 0, 1, X and Z`);
  if (v < -(2 ** (bits - 1)) || v >= 2 ** bits) throw new Error(`${e.id}: params.value ${v} does not fit in ${bits} bits`);
  const u = v < 0 ? v + 2 ** bits : v;
  return range(bits).map((i) => String(Math.floor(u / 2 ** i) % 2));
}
const constant = wordModel(
  "constant",
  (p, type) => ({ in: {}, out: { Y: bitsOf(type, p) } }),
  { noDelay: true, check: (e) => { checkBits(e); constantBits(e); } },
  (_w, p) => ({ Y: constantBits({ id: "constant", params: p }) }),
);

const sliceRange = (e) => {
  const p = e.params ?? {};
  whole(e, "hi", p.hi, 0, MAX_WORD - 1);
  whole(e, "lo", p.lo, 0, MAX_WORD - 1);
  if (p.lo > p.hi) throw new Error(`${e.id}: params.lo must not be above hi (hi ${p.hi}, lo ${p.lo})`);
  const inBits = p.in_bits ?? p.hi + 1;
  whole(e, "in_bits", inBits);
  if (inBits <= p.hi) throw new Error(`${e.id}: params.in_bits ${inBits} is too narrow for hi ${p.hi}`);
  return inBits;
};
/** Y is bits hi down to lo of A. params.in_bits (default hi + 1) is the width of A. */
const bus_slice = wordModel(
  "bus_slice",
  (p) => ({ in: { A: p.in_bits ?? p.hi + 1 }, out: { Y: p.hi - p.lo + 1 } }),
  { ...WIRE, check: sliceRange },
  (w, p) => ({ Y: w.A.slice(p.lo, p.hi + 1) }),
);

const partWidths = (e) => {
  const p = e.params ?? {};
  const n = opt("bus_concat", p, "n");
  whole(e, "n", n, 2, 16);
  const widths = p.widths ?? Array(n).fill(1);
  if (!Array.isArray(widths) || widths.length !== n || widths.some((x) => !Number.isInteger(x) || x < 1)) {
    throw new Error(`${e.id}: params.widths must list ${n} whole numbers of at least 1, not ${JSON.stringify(p.widths)}`);
  }
  if (widths.reduce((a, b) => a + b, 0) > MAX_WORD) throw new Error(`${e.id}: the parts add up to more than ${MAX_WORD} bits`);
  return widths;
};
/** Y is {A0, A1, ...}: A0 the most significant part. params.n parts, params.widths (default all 1). */
const bus_concat = wordModel(
  "bus_concat",
  (p, type) => {
    const widths = partWidths({ id: type, params: p });
    return { in: Object.fromEntries(widths.map((w, i) => [`A${i}`, w])), out: { Y: widths.reduce((a, b) => a + b, 0) } };
  },
  { ...WIRE, check: partWidths },
  (w, p) => {
    const n = opt("bus_concat", p, "n");
    return { Y: range(n).reverse().flatMap((i) => w[`A${i}`]) }; // the last part holds the low bits
  },
);

const replicateShape = (e) => {
  const p = e.params ?? {};
  const n = opt("bus_replicate", p, "n");
  whole(e, "n", n, 1);
  whole(e, "in_bits", p.in_bits ?? 1);
  if (n * (p.in_bits ?? 1) > MAX_WORD) throw new Error(`${e.id}: ${n} copies of ${p.in_bits ?? 1} bits is more than ${MAX_WORD} bits`);
  return { n, inBits: p.in_bits ?? 1 };
};
/** Y is n copies of A (params.n; params.in_bits, default 1, is the width of A). */
const bus_replicate = wordModel(
  "bus_replicate",
  (p, type) => {
    const { n, inBits } = replicateShape({ id: type, params: p });
    return { in: { A: inBits }, out: { Y: n * inBits } };
  },
  { ...WIRE, check: replicateShape },
  (w, p) => ({ Y: range(replicateShape({ id: "bus_replicate", params: p }).n).flatMap(() => w.A) }),
);

const extendWidths = (type) => (e) => {
  const p = e.params ?? {};
  const [i, o] = [opt(type, p, "in_bits"), opt(type, p, "out_bits")];
  whole(e, "in_bits", i);
  whole(e, "out_bits", o);
  if (o < i) throw new Error(`${e.id}: params.out_bits ${o} is narrower than in_bits ${i}`);
  return [i, o];
};
/** Widen A to Y (params.in_bits, out_bits): the new top bits repeat A's top bit (sign) or are 0 (zero). */
const extender = (type, fill) => wordModel(
  type,
  (p) => {
    const [i, o] = extendWidths(type)({ id: type, params: p });
    return { in: { A: i }, out: { Y: o } };
  },
  { ...WIRE, check: (e) => extendWidths(type)(e) },
  (w, p) => {
    const [i, o] = extendWidths(type)({ id: type, params: p });
    return { Y: [...w.A, ...Array(o - i).fill(fill(w.A))] };
  },
);
const sign_extend = extender("sign_extend", (a) => a[a.length - 1]);
const zero_extend = extender("zero_extend", () => "0");

/**
 * A plain buffer (CM4): Y is A, bit by bit. It drives, so a floating (Z) input
 * gives X, as a not_gate does. The symbol pack has no `buffer` (the site draws
 * it from not_gate), so an absent params.bits is 1, not a pack default.
 */
const bufferBits = (p) => p.bits ?? 1;
const buffer = wordModel(
  "buffer",
  (p) => ({ in: { A: bufferBits(p) }, out: { Y: bufferBits(p) } }),
  { check: (e) => whole(e, "bits", bufferBits(e.params ?? {})) },
  (w) => ({ Y: w.A.map(read) }),
);

export const WORD_MODELS = {
  mux, demux, adder, subtractor, adder_subtractor, incrementer, shifter, equality_comparator, magnitude_comparator,
  constant, bus_slice, bus_concat, bus_replicate, sign_extend, zero_extend, buffer,
};
