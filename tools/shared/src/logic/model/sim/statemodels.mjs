// Stateful word models (CM3): register, shift register, counter, LFSR (this file's first part);
// register file, SRAM and ROM follow below it.
//
// Pin names are the symbol pack's. A word pin of N bits is N bit pins (words.mjs): D_0 ... D_(N-1), least
// significant first; at N = 1 it keeps its name. The design is written up in DECISIONS.md (2026-12-02,
// "Stateful words").
//
// A word of flip-flops keeps `state.q`, an array of N levels (bit 0 first), and `state.clk`, the last known
// clock level, as the one-bit flip-flops do (logic.mjs); the clock rule (C18) is `edgeOf`. The next state is
// worked out for every way the unknown controls (clock edge, enable, load, reset, up/down) could be 0 or 1, and
// a bit is known only if all of them agree: the same rule `lift` gives the one-bit flip-flops, applied per bit.

import { read, not, and, xor, edgeOf } from "./levels.mjs";
import { wordModel, whole, bitsOf, checkBits, oneOf, agree, range, candidates, MAX_WORD } from "./wordmodels.mjs";

/** Work out `rule(b)` (an array of levels) for every way the unknown controls could be 0 or 1; a bit is known only if all agree. */
function overControls(controls, rule) {
  const names = Object.keys(controls);
  let merged = null;
  const go = (i, b) => {
    if (i === names.length) {
      const r = rule(b);
      merged = merged === null ? [...r] : merged.map((v, k) => (v === r[k] ? v : "X"));
      return;
    }
    const v = read(controls[names[i]]);
    for (const x of v === "X" ? ["0", "1"] : [v]) go(i + 1, { ...b, [names[i]]: x });
  };
  go(0, {});
  return merged;
}

/** The stored word: X in every bit until a clock edge says otherwise (or the scenario's `initial` names the element). */
function stored(state, n) {
  return (state.q ??= Array(n).fill(state.fill ?? "X"));
}
/** scenario `initial`: every bit (or word) of the element starts at `level`. */
function setInitial(state, level) {
  state.fill = level;
  state.pending = null;
  state.q = null;
  state.mem = null;
}

const zeros = (n) => Array(n).fill("0");

/** Options every clocked word model takes. */
function clocked(extra) {
  return {
    sequential: true,
    noExport: true,
    timingPin: "CLK", // a late clock can race with the data
    timingRole: "clock",
    init: () => ({ clk: null }),
    setInitial,
    ...extra,
    check: (e) => {
      oneOf(e, "edge", ["rising", "falling"]);
      extra.check(e);
    },
  };
}

// ---- register ---------------------------------------------------------------------

/**
 * N-bit register: D, CLK, Q. params.reset "sync" adds RST (active high, at the clock edge) and "async-low" adds RSTn
 * (immediate); params.ce "on" adds EN (active high). Reset beats the enable and the data; the reset value is all 0.
 */
const register = wordModel(
  "register",
  (p, type) => {
    const n = bitsOf(type, p);
    return {
      in: { D: n, CLK: 1, ...(p.ce === "on" ? { EN: 1 } : {}), ...(p.reset === "sync" ? { RST: 1 } : {}), ...(p.reset === "async-low" ? { RSTn: 1 } : {}) },
      out: { Q: n },
    };
  },
  clocked({
    check: (e) => {
      checkBits(e);
      oneOf(e, "reset", ["none", "sync", "async-low"]);
      oneOf(e, "ce", ["off", "on"]);
    },
  }),
  (w, p, _shape, state) => {
    const n = w.D.length;
    const q = stored(state, n);
    const d = w.D.map(read);
    const controls = { edge: edgeOf(state, w.CLK[0], p.edge === "falling") };
    if (p.ce === "on") controls.EN = w.EN[0];
    if (p.reset === "sync") controls.RST = w.RST[0];
    if (p.reset === "async-low") controls.RSTn = w.RSTn[0];
    const next = overControls(controls, (b) => {
      if (b.RSTn === "0") return zeros(n);
      if (b.edge === "1") {
        if (b.RST === "1") return zeros(n);
        if (p.ce !== "on" || b.EN === "1") return d;
      }
      return q;
    });
    state.q = next;
    return { Q: next };
  },
);

// ---- shift register ----------------------------------------------------------------

/**
 * N-bit shift register: SIN, CLK, Q (N bits), SOUT. params.dir "right" (default): bits move toward bit 0, SIN enters at the
 * top bit, SOUT is bit 0. "left": bits move toward the top bit, SIN enters at bit 0, SOUT is the top bit. params.load "on"
 * adds D and LOAD: at an edge LOAD = 1 loads D instead of shifting. SOUT is the end bit after the edge (the same level as that bit of Q).
 */
const shift_register = wordModel(
  "shift_register",
  (p, type) => {
    const n = bitsOf(type, p);
    return { in: { SIN: 1, CLK: 1, ...(p.load === "on" ? { D: n, LOAD: 1 } : {}) }, out: { Q: n, SOUT: 1 } };
  },
  clocked({
    check: (e) => {
      checkBits(e);
      oneOf(e, "dir", ["right", "left"]);
      oneOf(e, "load", ["off", "on"]);
    },
  }),
  (w, p, shape, state) => {
    const n = shape.out.Q;
    const q = stored(state, n);
    const sin = read(w.SIN[0]);
    const left = p.dir === "left";
    const shifted = left ? [sin, ...q.slice(0, n - 1)] : [...q.slice(1), sin];
    const controls = { edge: edgeOf(state, w.CLK[0], p.edge === "falling") };
    if (p.load === "on") controls.LOAD = w.LOAD[0];
    const d = p.load === "on" ? w.D.map(read) : null;
    const next = overControls(controls, (b) => (b.edge !== "1" ? q : b.LOAD === "1" ? d : shifted));
    state.q = next;
    return { Q: next, SOUT: [left ? next[n - 1] : next[0]] };
  },
);

// ---- counter ---------------------------------------------------------------------

/** q + 1 modulo 2^n, bit by bit with a ripple carry through the four-valued functions (an X spreads only where a carry can reach). */
function increment(q) {
  let carry = "1";
  return q.map((bit) => {
    const sum = xor(bit, carry);
    carry = and(bit, carry);
    return sum;
  });
}
/** q - 1 modulo 2^n, with a ripple borrow. */
function decrement(q) {
  let borrow = "1";
  return q.map((bit) => {
    const diff = xor(bit, borrow);
    borrow = and(not(bit), borrow);
    return diff;
  });
}

/**
 * N-bit binary counter: CLK, EN, Q and a reset: RST (synchronous, the default) or RSTn (params.reset "async-low", immediate).
 * params.load "on" adds D and LOAD; params.updown "on" adds UP (1 counts up, 0 down). At an edge: reset, else load, else
 * (EN = 1) count; it wraps modulo 2^N. The pack has no modulus option, so params.modulus is refused.
 */
const counter = wordModel(
  "counter",
  (p, type) => {
    const n = bitsOf(type, p);
    return {
      in: {
        ...(p.load === "on" ? { D: n, LOAD: 1 } : {}), ...(p.updown === "on" ? { UP: 1 } : {}),
        ...(p.reset === "async-low" ? { RSTn: 1 } : { RST: 1 }), EN: 1, CLK: 1,
      },
      out: { Q: n },
    };
  },
  clocked({
    check: (e) => {
      checkBits(e);
      if (e.params?.modulus !== undefined) {
        throw new Error(`${e.id}: params.modulus is not defined: the symbol pack gives the counter no modulus, so it wraps at 2^bits`);
      }
      oneOf(e, "reset", ["sync", "async-low"]);
      oneOf(e, "load", ["off", "on"]);
      oneOf(e, "updown", ["off", "on"]);
    },
  }),
  (w, p, shape, state) => {
    const n = shape.out.Q;
    const q = stored(state, n);
    const controls = { edge: edgeOf(state, w.CLK[0], p.edge === "falling"), EN: w.EN[0] };
    if (p.reset === "async-low") controls.RSTn = w.RSTn[0];
    else controls.RST = w.RST[0];
    if (p.load === "on") controls.LOAD = w.LOAD[0];
    if (p.updown === "on") controls.UP = w.UP[0];
    const d = p.load === "on" ? w.D.map(read) : null;
    const next = overControls(controls, (b) => {
      if (b.RSTn === "0") return zeros(n);
      if (b.edge !== "1") return q;
      if (b.RST === "1") return zeros(n);
      if (b.LOAD === "1") return d;
      if (b.EN !== "1") return q;
      return b.UP === "0" ? decrement(q) : increment(q);
    });
    state.q = next;
    return { Q: next };
  },
);

// ---- LFSR --------------------------------------------------------------------------

/** A whole word given as a number or as a string of 0 and 1 (most significant first), as an array of "0" and "1", least significant first. */
function seedBits(e, n) {
  const v = e.params?.seed;
  if (v === undefined) throw new Error(`${e.id}: params.seed is required (the symbol pack gives the LFSR no seed): a nonzero whole number, or a string of 0 and 1`);
  let bits;
  if (typeof v === "string") {
    if (!/^[01]+$/.test(v) || v.length !== n) throw new Error(`${e.id}: params.seed ${JSON.stringify(v)} must be exactly ${n} characters, each 0 or 1`);
    bits = [...v].reverse();
  } else {
    if (!Number.isInteger(v) || v < 1 || n > 52 || v >= 2 ** n) {
      throw new Error(`${e.id}: params.seed ${JSON.stringify(v)} must be a whole number from 1 to ${n > 52 ? "(use a string for more than 52 bits)" : 2 ** n - 1} or a string of 0 and 1`);
    }
    bits = range(n).map((i) => String(Math.floor(v / 2 ** i) % 2));
  }
  if (!bits.includes("1")) throw new Error(`${e.id}: params.seed must not be zero: an all-zero state never leaves itself in an XOR feedback register`);
  return bits;
}
function tapList(e, n) {
  const t = e.params?.taps;
  if (!Array.isArray(t) || t.length === 0) {
    throw new Error(`${e.id}: params.taps is required (the symbol pack gives the LFSR no taps): a list of the bit numbers (0 to ${n - 1}) that are XORed`);
  }
  for (const x of t) {
    if (!Number.isInteger(x) || x < 0 || x >= n) throw new Error(`${e.id}: params.taps has ${JSON.stringify(x)}, which is not a bit number from 0 to ${n - 1}`);
  }
  if (new Set(t).size !== t.length) throw new Error(`${e.id}: params.taps lists a bit twice`);
  return t;
}

/**
 * Linear-feedback shift register (Fibonacci form): CLK, RST, Q. params.taps (required): the bit numbers XORed; params.seed (required,
 * not zero). At an edge the new bit 0 is the XOR of the tapped bits and every other bit moves up one place (bit i takes bit i-1;
 * the top bit is dropped). RST is synchronous and loads the seed; until then the state is X.
 */
const lfsr = wordModel(
  "lfsr",
  (p, type) => ({ in: { CLK: 1, RST: 1 }, out: { Q: bitsOf(type, p) } }),
  clocked({
    check: (e) => {
      checkBits(e);
      const n = bitsOf("lfsr", e.params);
      tapList(e, n);
      seedBits(e, n);
    },
  }),
  (w, p, shape, state) => {
    const n = shape.out.Q;
    const q = stored(state, n);
    const e = { id: "lfsr", params: p };
    const taps = tapList(e, n);
    const seed = seedBits(e, n);
    const stepped = [xor(...taps.map((t) => q[t])), ...q.slice(0, n - 1)];
    const controls = { edge: edgeOf(state, w.CLK[0], p.edge === "falling"), RST: w.RST[0] };
    const next = overControls(controls, (b) => (b.edge !== "1" ? q : b.RST === "1" ? seed : stepped));
    state.q = next;
    return { Q: next };
  },
);


// ---- memories: register file, SRAM, ROM ------------------------------------------------
//
// `state.mem` is an array of 2^addr_bits words, each a string of 0, 1 and X, most significant bit first (built on first use).
// An unknown address bit leaves several words possible: a read gives a bit only where they all agree, and a write may land on any
// of them, so each becomes the merge of its old and new value (X where they differ).

/** The pack's default `addr_bits` (sram and rom; the pack gives the register file none, so it is required there). */
export const PACK_DEFAULT_ADDR_BITS = { sram: 4, rom: 4 };
const MAX_ADDR = 16;
const MAX_TRACED_WORDS = 1024;
const MAX_TRACED_BITS = 4096;

const addrOf = (type, p) => {
  const a = p.addr_bits ?? PACK_DEFAULT_ADDR_BITS[type];
  if (a === undefined) {
    throw new Error(`${type}: params.addr_bits is required (the symbol pack gives the ${type.replace("_", " ")} no address width): a whole number from 1 to ${MAX_ADDR}`);
  }
  return a;
};

/** One entry of params.contents as a string of 0, 1 and X, most significant bit first. */
function wordText(e, v, n, i) {
  if (typeof v === "string") {
    if (!/^[01X]+$/.test(v) || v.length !== n) throw new Error(`${e.id}: params.contents[${i}] ${JSON.stringify(v)} must be exactly ${n} characters (params.bits), each 0, 1 or X`);
    return v;
  }
  if (!Number.isInteger(v) || n > 52 || v < -(2 ** (n - 1)) || v >= 2 ** n) {
    throw new Error(`${e.id}: params.contents[${i}] ${JSON.stringify(v)} must be a whole number that fits in ${n} bits (a negative number is two's complement), or a string of 0, 1 and X`);
  }
  const u = v < 0 ? v + 2 ** n : v;
  return range(n).map((b) => String(Math.floor(u / 2 ** (n - 1 - b)) % 2)).join("");
}

function checkMemory(e, { needContents, canTrace }) {
  const p = e.params ?? {};
  checkBits(e);
  const type = e.type;
  const a = addrOf(type, p);
  whole(e, "addr_bits", a, 1, MAX_ADDR);
  const n = bitsOf(type, p);
  if (p.contents === undefined) {
    if (needContents) throw new Error(`${e.id}: params.contents is required (an array of the words, address 0 first)`);
  } else {
    if (!Array.isArray(p.contents)) throw new Error(`${e.id}: params.contents must be an array of words`);
    if (p.contents.length > 2 ** a) throw new Error(`${e.id}: params.contents has ${p.contents.length} words, more than the 2^${a} the address holds`);
    p.contents.forEach((v, i) => wordText(e, v, n, i));
  }
  if (canTrace) {
    oneOf(e, "trace", ["off", "words"]);
    if (p.trace === "words" && (2 ** a > MAX_TRACED_WORDS || 2 ** a * n > MAX_TRACED_BITS)) {
      throw new Error(`${e.id}: params.trace "words" is limited to ${MAX_TRACED_WORDS} words and ${MAX_TRACED_BITS} bits; this memory has ${2 ** a} words of ${n} bits`);
    }
  }
}

/** The words: X, or the scenario's `initial` level, with params.contents on top unless `initial` named the element. */
function memory(state, p, type) {
  if (!state.mem) {
    const n = bitsOf(type, p);
    const mem = Array(2 ** addrOf(type, p)).fill((state.fill ?? "X").repeat(n));
    if (state.fill === undefined) (p.contents ?? []).forEach((v, i) => { mem[i] = wordText({ id: type }, v, n, i); });
    state.mem = mem;
  }
  return state.mem;
}

const toText = (bits) => [...bits].reverse().map(read).join("");
const mergeText = (a, b) => [...a].map((c, i) => (c === b[i] ? c : "X")).join("");

/** The word at an address (bits, least significant first): a bit is known only where every word the address could mean agrees. */
function readMemory(mem, addr, n) {
  const words = candidates(mem.length, addr).map((i) => mem[i]);
  return range(n).map((b) => agree(words.map((w) => w[n - 1 - b])));
}

/** Write `data` (bits, least significant first). A certain write to a known address replaces the word; otherwise each word it might reach merges. */
function writeMemory(mem, addr, data, certain) {
  const text = toText(data);
  const hit = candidates(mem.length, addr);
  if (certain && hit.length === 1) mem[hit[0]] = text;
  else for (const i of hit) mem[i] = mergeText(mem[i], text);
}

/** The extra outputs that expose the words in the trace (params.trace "words"): M0, M1 ... one word each. */
const tracedWords = (p, type) => (p.trace === "words" ? Object.fromEntries(range(2 ** addrOf(type, p)).map((i) => [`M${i}`, bitsOf(type, p)])) : {});
const traced = (mem, p) => (p.trace === "words" ? Object.fromEntries(mem.map((w, i) => [`M${i}`, [...w].reverse()])) : {});

/**
 * Register file: RA1, RA2, WA, WD, WE, RD1, RD2, CLK. A write at a clock edge when WE = 1; the two read ports are
 * combinational from the stored words (no bypass). params.addr_bits is required (the pack gives none).
 */
const register_file = wordModel(
  "register_file",
  (p, type) => {
    const n = bitsOf(type, p);
    const a = addrOf(type, p);
    return { in: { RA1: a, RA2: a, WA: a, WD: n, WE: 1, CLK: 1 }, out: { RD1: n, RD2: n, ...tracedWords(p, type) } };
  },
  clocked({ check: (e) => checkMemory(e, { needContents: false, canTrace: true }) }),
  (w, p, shape, state) => {
    const n = shape.out.RD1;
    const mem = memory(state, p, "register_file");
    const edge = edgeOf(state, w.CLK[0], p.edge === "falling");
    const we = read(w.WE[0]);
    if (edge !== "0" && we !== "0") writeMemory(mem, w.WA, w.WD, edge === "1" && we === "1");
    return { RD1: readMemory(mem, w.RA1, n), RD2: readMemory(mem, w.RA2, n), ...traced(mem, p) };
  },
);

/**
 * Static RAM: ADDR, DIN, WE, CE, DOUT, with no clock. A write is a stretch of time with CE and WE both 1; the word at ADDR takes
 * DIN when the stretch ends (with the address and data it last saw), and not before. DOUT is the word at ADDR while CE = 1 and WE = 0; it floats (Z) when CE = 0 or WE = 1; X otherwise.
 */
const sram = wordModel(
  "sram",
  (p, type) => {
    const n = bitsOf(type, p);
    return { in: { ADDR: addrOf(type, p), DIN: n, WE: 1, CE: 1 }, out: { DOUT: n, ...tracedWords(p, type) } };
  },
  {
    sequential: true,
    noExport: true,
    tristate: true,
    timingPin: "WE", // a late write enable can let a write through
    timingRole: "enable",
    init: () => ({}),
    setInitial,
    check: (e) => checkMemory(e, { needContents: false, canTrace: true }),
  },
  (w, p, shape, state) => {
    const n = shape.out.DOUT;
    const mem = memory(state, p, "sram");
    const [ce, we] = [read(w.CE[0]), read(w.WE[0])];
    // The write is made when it ends, with the address and data of its last evaluation: inputs that arrive in
    // different rounds of one instant (a bus_concat's bits, say) can never write a half-updated word.
    if (ce !== "0" && we !== "0") state.pending = { addr: [...w.ADDR], data: [...w.DIN], certain: ce === "1" && we === "1" };
    else if (state.pending) {
      writeMemory(mem, state.pending.addr, state.pending.data, state.pending.certain);
      state.pending = null;
    }
    const dout = ce === "0" || we === "1" ? Array(n).fill("Z") : ce === "1" && we === "0" ? readMemory(mem, w.ADDR, n) : Array(n).fill("X");
    return { DOUT: dout, ...traced(mem, p) };
  },
);

/** Read-only memory: ADDR, EN, DATA. params.contents (required) gives the words. EN = 1 reads, EN = 0 floats (Z), unknown EN gives X. */
const rom = wordModel(
  "rom",
  (p, type) => ({ in: { ADDR: addrOf(type, p), EN: 1 }, out: { DATA: bitsOf(type, p) } }),
  {
    noExport: true,
    tristate: true,
    check: (e) => checkMemory(e, { needContents: true, canTrace: false }),
  },
  (w, p, shape, state) => {
    const n = shape.out.DATA;
    const en = read(w.EN[0]);
    if (en === "0") return { DATA: Array(n).fill("Z") };
    if (en !== "1") return { DATA: Array(n).fill("X") };
    return { DATA: readMemory(memory(state, p, "rom"), w.ADDR, n) };
  },
);

export const STATE_MODELS = { register, shift_register, counter, lfsr, register_file, sram, rom };
