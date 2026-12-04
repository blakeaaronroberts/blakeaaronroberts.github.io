// The word layer: per-bit signals for pins that carry a word (CM2).
//
// The circuit, scenario and trace formats are unchanged. A pin whose width is
// above 1 (a `bits` option, see the models in wordmodels.mjs) is simulated as
// one signal per bit:
//
//   - net `sum` that joins word pins of width N becomes the nets `sum.0` to
//     `sum.N-1`; bit 0 is the least significant.
//   - the element's pin `S` becomes the pins `S_0` to `S_N-1` (inside the
//     simulator; the circuit file still says `U1.S`). An element output that
//     is a word appears in the trace as `U1.S_0` ... `U1.S_N-1`.
//   - a pin of width 1 is not renamed: bits 1 behaves exactly as before.
//
// Plain JavaScript, no dependencies, no imports: the model table is passed in,
// so this file does not depend on logic.mjs.

/** The bit pins of pin `pin` that is `width` bits wide: [pin] at 1, else pin_0 ... pin_(width-1), least significant first. */
export function bitPins(pin, width) {
  return width === 1 ? [pin] : Array.from({ length: width }, (_, i) => `${pin}_${i}`);
}

/** The pin widths of an element, or null when its type has no model or no word pins. Runs the model's `check` first. */
function widthsOf(e, models) {
  const model = models[e.type];
  if (!model) return null;
  if (!model.words) {
    const bits = e.params?.bits;
    if (bits !== undefined && bits !== 1) {
      throw new Error(`${e.id}: ${e.type} has no word model, so params.bits ${JSON.stringify(bits)} is not simulated`);
    }
    return null;
  }
  model.check?.(e);
  return model.words(e);
}

const plural = (n) => `${n} bit${n === 1 ? "" : "s"}`;

/**
 * Rewrite a flat circuit so that every net is one bit wide, ready for the
 * engine. Returns the circuit itself when no pin is wider than 1 bit (so every
 * circuit that worked before is simulated by the same code with the same trace).
 *
 * Throws, naming the net and the pins, when:
 * - the pins on one net are not all the same width (an element without
 *   params.bits has the symbol pack's default width, not 1: say params.bits 1);
 * - a port (always 1 bit) is on a word net;
 * - a word net's bit id would collide with an element output signal.
 *
 * Elements of a type with no model are drawn only and are ignored here.
 * The result carries `wordNets` (net id -> width) as a non-enumerable property.
 */
export function expandWords(circuit, models) {
  const widths = new Map(); // element id -> { pin: width }
  let anyWide = false;
  for (const e of circuit.elements ?? []) {
    const w = widthsOf(e, models);
    if (!w) continue;
    widths.set(e.id, w);
    if (Object.values(w).some((x) => x > 1)) anyWide = true;
  }
  if (!anyWide) return circuit;

  const ports = new Set((circuit.ports ?? []).map((p) => p.id));
  const nets = {};
  const wordNets = new Map();
  for (const [net, refs] of Object.entries(circuit.nets ?? {})) {
    // The width of each pin on the net (null: no model, or a junction: no say).
    const sized = refs.map((ref) => {
      const dot = ref.indexOf(".");
      if (dot < 0) return { ref, width: ports.has(ref) ? 1 : null };
      const w = widths.get(ref.slice(0, dot));
      return { ref, width: w ? w[ref.slice(dot + 1)] ?? 1 : null };
    });
    const known = sized.filter((s) => s.width !== null);
    const width = known.length ? known[0].width : 1;
    for (const s of known) {
      if (s.width !== width) {
        throw new Error(
          `net "${net}" joins ${known[0].ref} (${plural(width)}) and ${s.ref} (${plural(s.width)}): every pin on a net must be the same width ` +
          `(an element without params.bits has the symbol pack's default width, which is not always 1; ports are always 1 bit)`);
      }
    }
    if (width === 1) {
      nets[net] = refs;
      continue;
    }
    wordNets.set(net, width);
    for (let i = 0; i < width; i++) {
      nets[`${net}.${i}`] = known
        .filter((s) => s.ref.includes("."))
        .map((s) => {
          const dot = s.ref.indexOf(".");
          return `${s.ref.slice(0, dot)}.${s.ref.slice(dot + 1)}_${i}`;
        });
    }
  }

  // A bit net `bus.1` must not be the name of an element output (`bus.1` of a vdd named bus).
  const outputs = new Set();
  for (const e of circuit.elements ?? []) {
    const model = models[e.type];
    if (!model) continue;
    for (const pin of typeof model.outputs === "function" ? model.outputs(e) : model.outputs) outputs.add(`${e.id}.${pin}`);
  }
  for (const id of Object.keys(nets)) {
    if (outputs.has(id)) throw new Error(`word net bit "${id}" has the same name as an element output; rename the net or the element`);
  }

  const expanded = { ...circuit, nets };
  Object.defineProperty(expanded, "wordNets", { value: wordNets });
  return expanded;
}

/** True when the element has a pin wider than 1 bit (the analysis and the SystemVerilog export refuse these for now). */
export function isWide(model, e) {
  if (!model?.words) return false;
  model.check?.(e);
  return Object.values(model.words(e)).some((w) => w > 1);
}

// ---- reading words back from a trace ---------------------------------------

const NET_BIT = /^([A-Za-z][A-Za-z0-9_]*)\.(\d+)$/;
const PIN_BIT = /^([A-Za-z][A-Za-z0-9_]*\.[A-Za-z][A-Za-z0-9]*)_(\d+)$/;

/**
 * The words in a list of trace signals: [{ name, width, bits }] where `bits`
 * holds the signal names, least significant first. A word is a net `n` with
 * signals `n.0` to `n.N-1`, or an element output `U1.S` with signals `U1.S_0`
 * to `U1.S_N-1`; at least two bits, contiguous from 0. A signal that is not
 * part of a word is not listed (a scalar net, or one `vdd1.1`).
 */
export function wordSignals(signals) {
  const groups = new Map();
  for (const s of signals) {
    const m = NET_BIT.exec(s) ?? PIN_BIT.exec(s);
    if (!m) continue;
    if (!groups.has(m[1])) groups.set(m[1], new Map());
    groups.get(m[1]).set(Number(m[2]), s);
  }
  const words = [];
  for (const [name, byBit] of groups) {
    const width = byBit.size;
    if (width < 2 || !Array.from({ length: width }, (_, i) => byBit.has(i)).every(Boolean)) continue;
    words.push({ name, width, bits: Array.from({ length: width }, (_, i) => byBit.get(i)) });
  }
  return words;
}

/**
 * Read one word from a step's `values`: { text, value }. `text` is the levels,
 * most significant first (like "01XZ"); `value` is the unsigned number, or
 * null when any bit is X or Z, or the word is wider than 52 bits.
 */
export function readWord(values, word) {
  const text = [...word.bits].reverse().map((s) => values[s]).join("");
  const known = /^[01]+$/.test(text) && word.width <= 52;
  return { text, value: known ? parseInt(text, 2) : null };
}
