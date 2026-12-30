// Words in the simulator's display (SIM1.5). The engine simulates one signal per bit (model-v0.17.0: `net.0`, `U1.S_0`); this
// module finds those bits, and the scenario's `name_0`, `name_1` ... ports and nets, and shows each run as one word. Display
// only: the trace and the scenario stay per bit. No DOM.
//
//   signalWords(signals)      -> [{ name, label, width, bits }]   bits are signal names, least significant first
//   inputWords(inputs)        -> [{ name, label, width, bits, last }]  runs of consecutive input names `X_0` `X_1` ...
//   wordText(levels)          the levels, most significant first, as "0101"
//   showWord(text)            "0101 (0x5)": binary, then hex (a digit is X where a bit of it is unknown, Z where all four float)
//   isOutputSignal(signal)    true for an element output `U1.Q` or `U1.S_0`, false for a net, including a bit net `sum.0`

import { wordSignals } from "../../shared/src/sim/words.mjs";

const NAME_BIT = /^([A-Za-z][A-Za-z0-9]*(?:_[A-Za-z][A-Za-z0-9]*)*)_(\d+)$/;
const labelOf = (name, width) => `${name}[${width - 1}:0]`;

/** An element output such as `U1.Q`; a word's bit such as `sum.0` is not one. */
export const isOutputSignal = (signal) => signal.includes(".") && !/\.\d+$/.test(signal);

/** Runs of names `X_0`, `X_1` ... in the given order: at least two bits, contiguous from 0. */
function runs(names) {
  const groups = new Map();
  for (const s of names) {
    const m = NAME_BIT.exec(s);
    if (!m) continue;
    if (!groups.has(m[1])) groups.set(m[1], new Map());
    groups.get(m[1]).set(Number(m[2]), s);
  }
  const words = [];
  for (const [name, byBit] of groups) {
    const width = byBit.size;
    if (width < 2 || !Array.from({ length: width }, (_, i) => byBit.has(i)).every(Boolean)) continue;
    words.push({ name, label: labelOf(name, width), width, bits: Array.from({ length: width }, (_, i) => byBit.get(i)) });
  }
  return words;
}

/** Every word among a trace's signals: the engine's net bits and element-output bits, and ports or nets named `X_0` ... */
export function signalWords(signals) {
  const engine = wordSignals(signals).map((w) => ({ ...w, label: labelOf(w.name, w.width) }));
  const taken = new Set(engine.flatMap((w) => w.bits));
  return [...engine, ...runs(signals.filter((s) => !s.includes(".") && !taken.has(s)))];
}

/** Input words: only when the bits are next to each other in the input list, in order 0, 1, 2 ... (the grid shows them together). */
export function inputWords(inputs) {
  const found = [];
  for (const w of runs(inputs)) {
    const at = inputs.indexOf(w.bits[0]);
    if (w.bits.every((b, i) => inputs[at + i] === b)) found.push({ ...w, last: at + w.width - 1 });
  }
  return found;
}

/** Bits given least significant first, as text with the most significant first. */
export const wordText = (levels) => [...levels].reverse().join("");

function hexDigit(four) {
  if (/^[01]+$/.test(four)) return parseInt(four, 2).toString(16).toUpperCase();
  return /^Z+$/.test(four) ? "Z" : "X";
}

/** The hex digits of a word given most significant bit first: "0101" gives "0x5". */
export function hexOf(text) {
  let hex = "";
  for (let end = text.length; end > 0; end -= 4) hex = hexDigit(text.slice(Math.max(0, end - 4), end).padStart(4, "0")) + hex;
  return `0x${hex}`;
}

/** "0101 (0x5)": the word most significant bit first, then its hex digits. */
export const showWord = (text) => `${text} (${hexOf(text)})`;

/** A word's change as one line of text: "0011 -> 0101  (0x3 -> 0x5)". */
export const showChange = (was, is) => `${was} -> ${is}  (${hexOf(was)} -> ${hexOf(is)})`;
