// BUG15: the codes a digital designer meets beside plain binary: Gray, excess-3 and offset binary, each both ways. No DOM.
//
// codesWorked({ mode, a, w }) returns { mode, value, steps, answer: { lines }, check } or { error } or { empty }.
// w (width in bits) is read by the offset-binary modes only. Steps have the "lines" layout of view/steps.js.

import { ERRORS, TEXT, fill } from "../strings.js";
import { MAX_WIDTH, checkWidth } from "../numbers.js";
import { MAX_DIGITS } from "./bcd.js";

/** To and from each code: Gray, excess-3, offset binary. */
export const CODE_MODES = ["gray", "ungray", "xs3", "unxs3", "offset", "unoffset"];
const step = (key, params, rows, result) => ({ key, params, layout: "lines", rows, result });
const nib = (v) => v.toString(2).padStart(4, "0");
const grayOf = (bits) => [...bits].map((b, i) => (i === 0 ? b : String(Number(b) ^ Number(bits[i - 1])))).join("");
const binaryOf = (gray) => { let prev = 0; return [...gray].map((g) => (prev ^= Number(g))).join(""); };
const done = (mode, input, value, steps, ok, checkText) =>
  ({ mode, value, steps, answer: { lines: [{ label: TEXT.codeOut[mode], text: `${input} = ${value}` }] }, check: { ok, text: checkText } });

function gray(mode, s) {
  if (!/^[01]+$/.test(s)) return { error: ERRORS.bitsOnly };
  if (s.length > MAX_WIDTH) return { error: fill(ERRORS.width, { max: MAX_WIDTH }) };
  const to = mode === "gray", value = (to ? grayOf : binaryOf)(s);
  const rows = [...value].map((v, i) => (i === 0 ? v : `${to ? s[i - 1] : value[i - 1]} XOR ${s[i]} = ${v}`));
  const back = (to ? binaryOf : grayOf)(value);
  return done(mode, s, value, [step(to ? "grayEncode" : "grayDecode", {}, rows, value)], back === s, back);
}

function excess3(mode, s) {
  if (mode === "xs3") {
    if (!/^\d+$/.test(s)) return { error: fill(ERRORS.decimalOnly, { which: TEXT.theNumber }) };
    if (s.length > MAX_DIGITS) return { error: fill(ERRORS.maxDigits, { max: MAX_DIGITS }) };
    const groups = [...s].map((d) => nib(Number(d) + 3)), value = groups.join(" ");
    const back = groups.map((g) => parseInt(g, 2) - 3).join("");
    return done(mode, s, value, [step("xs3Encode", {}, [...s].map((d, i) => `${d} + 3 = ${Number(d) + 3} = ${groups[i]}`), value)], back === s, back);
  }
  if (!/^[01]+$/.test(s) || s.length % 4) return { error: ERRORS.groupsOf4 };
  if (s.length / 4 > MAX_DIGITS) return { error: fill(ERRORS.maxDigits, { max: MAX_DIGITS }) };
  const groups = s.match(/.{4}/g);
  const bad = groups.find((g) => parseInt(g, 2) < 3 || parseInt(g, 2) > 12);
  if (bad) return { error: fill(ERRORS.notXs3, { group: bad }) };
  const value = groups.map((g) => parseInt(g, 2) - 3).join("");
  const back = [...value].map((d) => nib(Number(d) + 3)).join("");
  const rows = groups.map((g) => `${g} = ${parseInt(g, 2)}, ${parseInt(g, 2)} - 3 = ${parseInt(g, 2) - 3}`);
  return done(mode, groups.join(" "), value, [step("xs3Decode", {}, rows, value)], back === s, groups.join(" "));
}

function offset(mode, s, w) {
  const width = w === "" || w === undefined || w === null ? 8 : Number(w);
  const badWidth = checkWidth(width);
  if (badWidth) return { error: badWidth };
  const bias = 1n << BigInt(width - 1);
  const head = step("offsetBias", { n: width }, [`2^${width - 1} = ${bias}`], String(bias));
  if (mode === "offset") {
    if (!/^[+-]?\d+$/.test(s)) return { error: ERRORS.integerOnly };
    const v = BigInt(s);
    if (v < -bias || v >= bias) return { error: fill(ERRORS.offsetRange, { min: -bias, max: bias - 1n }) };
    const raw = v + bias, value = raw.toString(2).padStart(width, "0");
    const back = BigInt("0b" + value) - bias;
    return done(mode, s, value, [head, step("offsetAdd", {}, [`${v} + ${bias} = ${raw}`], String(raw)), step("pattern", { n: width }, [value], value)], back === v, String(back));
  }
  if (!/^[01]+$/.test(s)) return { error: ERRORS.bitsOnly };
  if (s.length > width) return { error: fill(ERRORS.tooManyBits, { n: width }) };
  const bits = s.padStart(width, "0"), raw = BigInt("0b" + bits), v = raw - bias;
  const back = (v + bias).toString(2).padStart(width, "0");
  return done(mode, bits, String(v), [head, step("offsetSubtract", {}, [`${bits} = ${raw}`, `${raw} - ${bias} = ${v}`], String(v))], back === bits, back);
}

/** See the header. */
export function codesWorked({ mode = "gray", a = "", w } = {}) {
  const s = String(a).replace(/[\s_]/g, "");
  if (s === "") return { empty: true };
  if (mode === "gray" || mode === "ungray") return gray(mode, s);
  if (mode === "xs3" || mode === "unxs3") return excess3(mode, s);
  return offset(mode, s, w);
}
