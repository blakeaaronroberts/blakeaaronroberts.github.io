// The logic model of each element type.
//
// The four-valued functions (read, not, and, or, xor, majority, choose) live in
// levels.mjs and are re-exported here. Word models (mux, demux, adders,
// comparators, shifter, bus helpers) are in wordmodels.mjs and join MODELS below.

import { read, not, and, or, xor, majority, choose, lift, edgeOf } from "./levels.mjs";
import { WORD_MODELS, oneOf } from "./wordmodels.mjs";
import { STATE_MODELS } from "./statemodels.mjs";
export { read, not, and, or, xor, majority, choose, lift, edgeOf };


// An element model says which pins are inputs and outputs and how outputs
// follow from inputs. `evaluate(inputs, state, params)` gets { pin: level },
// the element's own state object and its params, and returns { pin: level }
// for every output. Sequential models keep what they remember in `state`.
//
// Optional fields: `timingPin` and `timingRole` ("clock" or "enable") name the pin whose late arrival
// can race with the data, for the `derived_clock` warning; `inputs` may be a function of the element (n-input gates);
// `optional` gives the inactive level of a control pin, used when that pin is
// not connected; `check(element)` rejects bad params before a run.

const LETTERS = "ABCDEFGH";

/** A gate with n inputs A, B, C, ... (params.n, 2 to 8, default 2), as in the symbol pack. */
const gateN = (fn) => ({
  inputs: (e) => LETTERS.slice(0, e.params?.n ?? 2).split(""),
  outputs: ["Y"],
  check: (e) => {
    const n = e.params?.n ?? 2;
    if (!Number.isInteger(n) || n < 2 || n > 8) {
      throw new Error(`${e.id}: params.n must be a whole number from 2 to 8, not ${JSON.stringify(n)}`);
    }
  },
  evaluate: (inputs) => ({ Y: fn(...Object.values(inputs)) }),
});

// ---- sequential models ----------------------------------------------------
//
// Each sequential model is written for known levels only: a rule that takes
// binary inputs and a binary stored state q, and returns the new state q and
// the outputs Q and Qn. `lift` makes the rule four-valued: every input (and the
// state) that is X or Z is tried as both 0 and 1, and a result is known only if
// every try agrees. So an uncertain clock edge, enable or control gives X
// exactly when the result depends on it, and never otherwise.

const inv = (b) => (b === "0" ? "1" : "0");
const qOut = (q) => ({ q, Q: q, Qn: inv(q) });
const UNKNOWN = { q: "X", Q: "X", Qn: "X" };

/** Asynchronous active-low PREn and CLRn first (both active gives X), else `otherwise()`. */
function asyncLow(b, otherwise) {
  if (b.PREn === "0" && b.CLRn === "0") return UNKNOWN;
  if (b.CLRn === "0") return qOut("0");
  if (b.PREn === "0") return qOut("1");
  return otherwise();
}

/** Asynchronous active-high SET and RST (d_flipflop_sr; both active gives X). */
function asyncHigh(b, otherwise) {
  if (b.SET === "1" && b.RST === "1") return UNKNOWN;
  if (b.RST === "1") return qOut("0");
  if (b.SET === "1") return qOut("1");
  return otherwise();
}

/** Store the state a lifted rule gave (a merged "X" state stays X) and return the outputs. */
function keep(state, out) {
  state.q = out.q;
  return { Q: out.Q, Qn: out.Qn };
}

const LOW_CONTROLS = { pins: ["PREn", "CLRn"], idle: { PREn: "1", CLRn: "1" }, apply: asyncLow };
const HIGH_CONTROLS = { pins: ["SET", "RST"], idle: { SET: "0", RST: "0" }, apply: asyncHigh };

/**
 * An edge-triggered flip-flop. `next(b)` is the new state on an active edge
 * (b holds the binary inputs and b.q, the stored state). Options, all
 * backward compatible: params.edge "falling" (default "rising"); CE, a clock
 * enable (active-high); asynchronous controls over the clock (PREn and CLRn,
 * active-low, unless `controls` says otherwise). Unconnected option pins are
 * inactive.
 */
function flipflop(dataPins, next, controls = LOW_CONTROLS) {
  return {
    inputs: [...dataPins, "CLK", "CE", ...controls.pins],
    outputs: ["Q", "Qn"],
    optional: { CE: "1", ...controls.idle },
    sequential: true,
    timingPin: "CLK", // its clock reacts to edges, so a late clock can race with the data
    timingRole: "clock",
    check: (e) => oneOf(e, "edge", ["rising", "falling"]),
    init: () => ({ q: "X", clk: null }),
    evaluate: (inputs, state, params) => {
      const edge = edgeOf(state, inputs.CLK, params.edge === "falling");
      const levels = { q: state.q, edge, CE: inputs.CE };
      for (const p of [...dataPins, ...controls.pins]) levels[p] = inputs[p];
      const rule = (b) => controls.apply(b, () => qOut(b.edge === "1" && b.CE === "1" ? next(b) : b.q));
      return keep(state, lift(rule, levels));
    },
  };
}

// ---- narrow (single-bit) blocks (CM1) ----------------------------------------
//
// These follow the symbol pack's variants at bits 1 (pins are the pack's pins
// exactly). Types with word versions (mux, comparators) are in wordmodels.mjs;
// these two have no word model yet, so `bits` above 1 is refused.

function bitsOne(e) {
  const bits = e.params?.bits ?? 1;
  if (bits !== 1) throw new Error(`${e.id}: params.bits ${JSON.stringify(bits)} is not simulated yet; only 1 bit is`);
}

/** k-to-2^k decoder (params.k 1 to 3, default 2; params.en "on" adds EN, active-high; disabled outputs are 0). */
const decoderK = {
  inputs: (e) => {
    const k = e.params?.k ?? 2;
    return [...Array.from({ length: k }, (_, i) => `A${k - 1 - i}`), ...(e.params?.en === "on" ? ["EN"] : [])];
  },
  outputs: (e) => Array.from({ length: 2 ** (e.params?.k ?? 2) }, (_, i) => `Y${i}`),
  optional: { EN: "1" },
  check: (e) => {
    bitsOne(e);
    const k = e.params?.k ?? 2;
    if (![1, 2, 3].includes(k)) throw new Error(`${e.id}: params.k must be 1, 2 or 3, not ${JSON.stringify(k)}`);
    oneOf(e, "en", ["off", "on"]);
  },
  evaluate: (inputs, _state, params) => {
    const k = params.k ?? 2;
    const out = {};
    for (let n = 0; n < 2 ** k; n++) {
      const terms = [params.en === "on" ? inputs.EN : "1"];
      for (let b = 0; b < k; b++) terms.push((n >> b) & 1 ? inputs[`A${b}`] : not(inputs[`A${b}`]));
      out[`Y${n}`] = and(...terms);
    }
    return out;
  },
};

/** A model's output pins for one element (a model may list them or compute them from the element). */
export const outputPins = (model, e) => (typeof model.outputs === "function" ? model.outputs(e) : model.outputs);

export const MODELS = {
  and_gate: gateN(and),
  or_gate: gateN(or),
  nand_gate: gateN((...v) => not(and(...v))),
  nor_gate: gateN((...v) => not(or(...v))),
  xor_gate: gateN(xor),
  // XNOR of n inputs is NOT of the n-input XOR (1 when an even number of inputs are 1).
  xnor_gate: gateN((...v) => not(xor(...v))),
  not_gate: { inputs: ["A"], outputs: ["Y"], evaluate: ({ A }) => ({ Y: not(A) }) },

  mux2: {
    inputs: ["I0", "I1", "S"],
    outputs: ["Y"],
    evaluate: ({ I0, I1, S }) => ({ Y: choose(S, I0, I1) }),
  },

  // Output Yn is 1 when (A1 A0) is n. With an unknown address bit, an output
  // whose index the known bits rule out is still 0; the others are X.
  decoder2to4: {
    inputs: ["A1", "A0"],
    outputs: ["Y0", "Y1", "Y2", "Y3"],
    evaluate: ({ A1, A0 }) => {
      const out = {};
      for (let n = 0; n < 4; n++) {
        const bit1 = n >> 1 ? A1 : not(A1);
        const bit0 = n & 1 ? A0 : not(A0);
        out[`Y${n}`] = and(bit1, bit0);
      }
      return out;
    },
  },

  decoder: decoderK,

  half_adder: {
    inputs: ["A", "B"],
    outputs: ["S", "Cout"],
    evaluate: ({ A, B }) => ({ S: xor(A, B), Cout: and(A, B) }),
  },

  // Output Y follows A while EN is active (params.active "high", default, or
  // "low"), else floats (Z). An unknown enable gives X: Y is either A or Z.
  // A Z on A is read as X when driven through. A tri-state output is not combinational.
  tristate_buffer: {
    inputs: ["A", "EN"],
    outputs: ["Y"],
    tristate: true,
    check: (e) => { bitsOne(e); oneOf(e, "active", ["high", "low"]); },
    evaluate: ({ A, EN }, _state, params) => {
      const en = read(EN);
      if (en === "X") return { Y: "X" };
      return { Y: (en === "1") === (params.active !== "low") ? read(A) : "Z" };
    },
  },

  ...WORD_MODELS,
  ...STATE_MODELS,

  full_adder: {
    inputs: ["A", "B", "Cin"],
    outputs: ["S", "Cout"],
    evaluate: ({ A, B, Cin }) => ({ S: xor(A, B, Cin), Cout: majority(A, B, Cin) }),
  },

  // Power symbols: a constant 1 and a constant 0 on pin 1 (so a pin tied to
  // VCC or GND in an imported schematic simulates as tied).
  vdd: { inputs: [], outputs: ["1"], evaluate: () => ({ 1: "1" }) },
  ground: { inputs: [], outputs: ["1"], evaluate: () => ({ 1: "0" }) },

  // SR latch. params.active "high" (default, the NOR latch: S and R are
  // active-high) or "low" (the NAND latch: S and R are active-low). Optional EN
  // (active-high) makes it a gated SR latch. With S and R both active the
  // outputs are what the gates give (Q = Qn = 0 for NOR, 1 for NAND) and the
  // stored state is lost: releasing both together leaves Q at X.
  sr_latch: {
    inputs: ["S", "R", "EN"],
    outputs: ["Q", "Qn"],
    optional: { EN: "1" },
    sequential: true,
    timingPin: "EN", // its enable is level-sensitive, but a late enable can still let new data through
    timingRole: "enable",
    check: (e) => oneOf(e, "active", ["high", "low"]),
    init: () => ({ q: "X" }),
    evaluate: ({ S, R, EN }, state, params) => {
      const low = params.active === "low";
      const on = low ? "0" : "1";
      const both = low ? "1" : "0";
      const rule = (b) => {
        const s = b.EN === "1" && b.S === on;
        const r = b.EN === "1" && b.R === on;
        if (s && r) return { q: "X", Q: both, Qn: both };
        return qOut(s ? "1" : r ? "0" : b.q);
      };
      return keep(state, lift(rule, { q: state.q, S, R, EN }));
    },
  },

  // Gated D latch: transparent while CLK (its enable) is 1, holds while it is
  // 0. Optional PREn and CLRn (asynchronous, active-low) override it.
  d_latch: {
    inputs: ["D", "CLK", "PREn", "CLRn"],
    outputs: ["Q", "Qn"],
    optional: { PREn: "1", CLRn: "1" },
    sequential: true,
    timingPin: "CLK", // the enable: a late enable can let new data through
    timingRole: "enable",
    init: () => ({ q: "X" }),
    evaluate: ({ D, CLK, PREn, CLRn }, state) => {
      const rule = (b) => asyncLow(b, () => qOut(b.CLK === "1" ? b.D : b.q));
      return keep(state, lift(rule, { q: state.q, D, CLK, PREn, CLRn }));
    },
  },

  // Edge-triggered: Q takes D on a rising edge of CLK. A change that might be
  // an edge (0 to X, X to 1) gives X unless Q already equals D.
  d_flipflop: flipflop(["D"], (b) => b.D),

  // D flip-flop with asynchronous SET and RST, active-high, as the toolbox symbol.
  d_flipflop_sr: flipflop(["D"], (b) => b.D, HIGH_CONTROLS),

  // On an edge: J K = 1 0 sets, 0 1 resets, 0 0 holds, 1 1 toggles.
  jk_flipflop: flipflop(["J", "K"], (b) =>
    b.J === "1" && b.K === "1" ? inv(b.q) : b.J === "1" ? "1" : b.K === "1" ? "0" : b.q),

  // On an edge: T = 1 toggles, 0 holds.
  t_flipflop: flipflop(["T"], (b) => (b.T === "1" ? inv(b.q) : b.q)),
};

/**
 * Element types that are not logic: they are drawn but not simulated. A switch
 * is handled by the simulator itself (a closed switch joins its two nets).
 */
export const CONNECTORS = new Set(["switch"]);
