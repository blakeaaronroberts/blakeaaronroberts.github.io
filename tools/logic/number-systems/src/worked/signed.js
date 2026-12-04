// N1.3: worked steps for the Signed task: write a value as bits in each system, or read a bit pattern, with sign extension and a check
// by weights. No DOM.
//
// signedWorked({ text, base, width, system, extend }) returns { mode, n, source, steps, answer: { lines }, check } or { error } or { empty }.
//   text is a decimal value (base 10, a value that may have a sign) or a bit pattern (base 2 or 16).
//   mode "encode" (decimal in): range check for the four systems, the magnitude in n bits, then the steps each system needs, then the weights.
//   mode "decode" (pattern in): the bits, the sign bit, the steps back to the magnitude, the value, an optional sign extension, the weights.
// A step is { key, params, layout, rows, result } as in worked/convert.js; layouts here: range (a table), bits (lines of bits),
// weights (one line per pattern). Patterns are built with string and BigInt arithmetic of their own; the check adds up each pattern's
// weights, which is a different path from the steps, and tests compare every pattern with numbers.js.

import { SYSTEMS, SYSTEM_NAMES, MAX_WIDTH, checkWidth, parseNumber, rangeFor } from "../numbers.js";
import { UI, FRAME, fill } from "../strings.js";
import { withBase } from "../../../../shared/src/logic/positional.js";

export const SIGNED_SYSTEMS = SYSTEMS;   // unsigned, signmag, ones, twos
const p2 = (k) => 1n << BigInt(k);
const flip = (bits) => [...bits].map((b) => (b === "0" ? "1" : "0")).join("");
const plusOne = (bits) => (BigInt("0b" + bits) + 1n & (p2(bits.length) - 1n)).toString(2).padStart(bits.length, "0");
/** Bits in groups of four from the right: "10110100" -> "1011 0100". */
export const grp = (bits) => bits.replace(/(?<=.)(?=(.{4})+$)/g, " ");

/** The weights of a pattern, written as a hand sum, and its value. */
export function weighed(bits, system) {
  const n = bits.length, top = bits[0] === "1";
  const ones = [...bits].flatMap((b, i) => (b === "1" ? [n - 1 - i] : []));
  let text, value;
  if (system === "signmag") {
    const rest = ones.filter((k) => k !== n - 1).map((k) => p2(k));
    const sum = rest.reduce((a, x) => a + x, 0n);
    const inner = rest.join(" + ") || "0";
    text = top ? `-(${inner})` : inner;
    value = top ? -sum : sum;
  } else {
    const weight = (k) => (k !== n - 1 ? p2(k) : system === "twos" ? -p2(k) : system === "ones" ? -(p2(k) - 1n) : p2(k));
    const parts = ones.map(weight);
    text = parts.join(" + ") || "0";
    value = parts.reduce((a, x) => a + x, 0n);
  }
  return { text: `${text} = ${value}`, value };
}

const bits = (b) => ({ bits: b });
const step = (key, params, layout, rows, result) => ({ key, params, layout, rows, result });
const weightsStep = (list) => {
  const rows = list.map(({ system, bits: b, label }) => ({ system, bits: b, label, ...weighed(b, system) }));
  return { rows, step: step("weights", {}, "sums", rows.map(({ system, bits: b, label, text, value }) => ({ system, bits: b, label, text, value: String(value) })), "") };
};

function encodeWorked(v, n) {
  const neg = v < 0n, mag = neg ? -v : v;
  const ranges = SYSTEMS.map((system) => {
    const r = rangeFor(n, system);
    return { system, min: String(r.min), max: String(r.max), fits: v >= r.min && v <= r.max };
  });
  const fit = ranges.filter((r) => r.fits).map((r) => r.system);
  const no = ranges.filter((r) => !r.fits).map((r) => SYSTEM_NAMES[r.system]);
  const steps = [step("range", { n }, "range", ranges, `${v} ${fit.length ? `fits in ${fit.map((s) => SYSTEM_NAMES[s]).join(", ")}` : "fits in none"}${fit.length && no.length ? `; does not fit in ${no.join(", ")}` : ""}`)];
  const patterns = {};
  if (fit.length) {
    const m = mag.toString(2).padStart(n, "0");
    if (neg) {
      steps.push(step("magnitude", { n }, "bits", [], `${mag} = ${grp(m)}`));
      if (fit.includes("signmag")) { patterns.signmag = "1" + m.slice(1); steps.push(step("signBit", {}, "bits", [bits(m)], `= ${grp(patterns.signmag)}`)); }
      const inv = flip(m);
      steps.push(step("invert", {}, "bits", [bits(m)], `= ${grp(inv)}`));
      if (fit.includes("ones")) patterns.ones = inv;
      if (fit.includes("twos")) { patterns.twos = plusOne(inv); steps.push(step("addOne", {}, "bits", [bits(inv)], `${grp(inv)} + 1 = ${grp(patterns.twos)}`)); }
    } else {
      steps.push(step("magnitude", { n }, "bits", [], `${mag} = ${grp(m)}`));
      for (const s of fit) patterns[s] = m;
      steps.push(step("sameBits", {}, "bits", [], `= ${grp(m)}`));
    }
    const w = weightsStep(fit.map((system) => ({ system, bits: patterns[system] })));
    steps.push(w.step);
    const ok = w.rows.every((r) => r.value === v);
    return { n, steps, patterns, ranges, v, check: { ok, text: String(v) } };
  }
  return { n, steps, patterns, ranges, v, check: null };
}

function decodeWorked(parsed, text, base, n, system, extend) {
  const b = parsed.toString(2).padStart(n, "0");
  const typed = text.replace(/[\s_]/g, "").replace(/^0[bBxX]/, "").toUpperCase();
  const steps = base === 2 && typed.length === n ? [] : [step("pattern", { n }, "bits", [], `${withBase(typed, base)} = ${grp(b)}`)];
  let magnitudeBits = b;
  if (system !== "unsigned") {
    const neg = b[0] === "1";
    steps.push(step("lookSign", {}, "bits", [bits(b)], `${b[0]}, so the number is ${neg ? "negative" : "not negative"}`));
    if (neg) {
      if (system === "signmag") { magnitudeBits = "0" + b.slice(1); steps.push(step("clearSign", {}, "bits", [bits(b)], `= ${grp(magnitudeBits)}`)); }
      else {
        magnitudeBits = flip(b); steps.push(step("invertAll", {}, "bits", [bits(b)], `= ${grp(magnitudeBits)}`));
        if (system === "twos") { const t = magnitudeBits; magnitudeBits = plusOne(t); steps.push(step("addOne", {}, "bits", [bits(t)], `${grp(t)} + 1 = ${grp(magnitudeBits)}`)); }
      }
      const mag = BigInt("0b" + magnitudeBits);
      const value = mag === 0n ? 0n : -mag;
      steps.push(step("readMagnitude", {}, "bits", [bits(magnitudeBits)], `${grp(magnitudeBits)} = ${mag}, so the value is ${value}${mag === 0n ? " (negative zero)" : ""}`));
    } else {
      steps.push(step("readValue", {}, "bits", [bits(b)], `${grp(b)} = ${BigInt("0b" + b)}`));
    }
  } else {
    steps.push(step("readValue", {}, "bits", [bits(b)], `${grp(b)} = ${BigInt("0b" + b)}`));
  }
  const list = [{ system, bits: b }];
  let wide = null;
  if (extend) {
    wide = system === "signmag" ? b[0] + "0".repeat(extend - n) + b.slice(1) : (system === "unsigned" ? "0" : b[0]).repeat(extend - n) + b;
    steps.push(step(system === "signmag" ? "extendMag" : system === "unsigned" ? "extendZero" : "extendSign", { k: extend - n }, "bits", [bits(b)], `${grp(b)} → ${grp(wide)}`));
    list.push({ system, bits: wide, label: fill(FRAME.extendedTo, { k: extend }) });
  }
  const w = weightsStep(list);
  steps.push(w.step);
  const value = w.rows[0].value;
  const stepValue = system === "unsigned" ? BigInt("0b" + b) : b[0] === "1" ? (BigInt("0b" + magnitudeBits) === 0n ? 0n : -BigInt("0b" + magnitudeBits)) : BigInt("0b" + b);
  const ok = w.rows.every((r) => r.value === value) && value === stepValue;
  return { n, steps, bits: b, wide, value, system, extend, check: { ok, text: String(value) } };
}

/** See the header. `extend` is a width or null. */
export function signedWorked({ text, base, width, system = "twos", extend = null }) {
  const bad = checkWidth(width);
  if (bad) return { error: bad };
  const p = parseNumber(text, base);
  if (p.empty) return { empty: true };
  if (p.error) return { error: p.error };
  const n = width;
  const source = String(text).trim();
  if (base === 10) {
    const r = encodeWorked(p.value, n);
    const lines = SYSTEMS.map((s) => ({ system: s, label: SYSTEM_NAMES[s], fits: s in r.patterns, text: s in r.patterns ? grp(r.patterns[s]) : "" }));
    return { mode: "encode", n, source, steps: r.steps, answer: { value: String(p.value), lines }, check: r.check };
  }
  if (!SYSTEMS.includes(system)) return { error: "Choose a system." };
  if (p.value >= p2(n)) {
    return { error: `${source} needs ${p.value.toString(2).length} bits, but the width is ${n}. The largest pattern is ${"1".repeat(n)}.` };
  }
  let ext = null;
  if (extend !== null && extend !== undefined) {
    if (!Number.isInteger(extend) || extend <= n || extend > MAX_WIDTH) return { error: `The new width must be a whole number larger than ${n}, up to ${MAX_WIDTH}.` };
    ext = extend;
  }
  const r = decodeWorked(p.value, source, base, n, system, ext);
  const lines = [{ label: UI.value, text: String(r.value) + (r.value === 0n && r.bits !== "0".repeat(n) && (system === "signmag" || system === "ones") ? " (negative zero)" : "") }];
  if (r.wide) lines.push({ label: fill(FRAME.extendedTo, { k: ext }), text: grp(r.wide), extended: true });
  return { mode: "decode", n, system, source, steps: r.steps, bits: r.bits, answer: { value: String(r.value), lines }, check: r.check };
}
