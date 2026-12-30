// The timing diagram as data, and every edit the step editor makes. DOM-free.
//
// The source keeps WaveDrom's format ({signal: [{name, wave, data, delay}], config}), so files stay readable by
// WaveDrom, but nobody has to type it: the step editor sets one step at a time. A wave has one character per step:
// 0 1 x z (levels), = (a data value, labelled from `data`), p (a clock) and . (the step before continues).

/** A new diagram: no signals, eight steps. */
export const empty = () => ({ signal: [], config: { steps: 8 } });

/** The value cycle a click steps through. */
export const CYCLE = ["0", "1", "x", "z", "="];
/** What a level is called on buttons. */
export const LABEL = { 0: "0", 1: "1", x: "X", z: "Z", "=": "=", p: "clk" };

const clone = (v) => structuredClone(v);
const lanes = (v) => (Array.isArray(v?.signal) ? v.signal : []);

/** Steps a wave of `len` characters covers when drawn at `period`: one wave character is `period` steps wide (draw.js). */
export const drawnSteps = (len, period = 1) => Math.ceil(len * (Number(period) > 0 ? Number(period) : 1) - 1e-9);

/**
 * TM3: WaveDrom's <...> sub-cycle syntax. Inside < > each wave character is one 20 px brick (half a step, whatever the
 * period); outside, a character is `period` steps. Returns the same lane as plain characters at period 0.5 (which
 * WaveDrom draws brick for brick the same), { wave, period, map } where map[i] is the expanded index of raw character i,
 * or null when the wave has no < >. A period that is not a whole number of half steps cannot be expressed: that comes back as
 * { wave, period, unsupported: true } unchanged, to be reported.
 */
export function subCycleOf(wave, period = 1) {
  if (typeof wave !== "string" || !/[<>]/.test(wave)) return null;
  const p = Number(period) > 0 ? Number(period) : 1, k = Math.round(p * 2);
  if (Math.abs(p * 2 - k) > 1e-9) return { wave, period: p, unsupported: true };
  let out = "", sub = false;
  const map = [];
  for (const ch of wave) {
    map.push(out.length);
    if (ch === "<") { sub = true; continue; }
    if (ch === ">") { sub = false; continue; }
    const n = sub ? 1 : k;
    out += ch === "." ? ".".repeat(n) : ch + ".".repeat(n - 1);
  }
  return { wave: out, period: 0.5, map };
}

/** Rewrite lane `si` without the <...> syntax: period 0.5, one character per half step. Node letters follow their characters. */
export function expandSubCycle(v, si) {
  const sig = lanes(v)[si], sub = subCycleOf(sig?.wave, sig?.period);
  if (!sub || sub.unsupported) return v;
  const d = clone(v), s = lanes(d)[si];
  if (typeof s.node === "string") {
    const node = Array(sub.wave.length).fill(".");
    [...s.node].forEach((c, i) => { if (c !== "." && c !== " " && sub.map[i] !== undefined && !/[<>]/.test(sig.wave[i] ?? "")) node[sub.map[i]] = c; });
    s.node = node.join("");
  }
  s.wave = sub.wave; s.period = sub.period;
  return d;
}

/** The longest wave in characters, or config.steps for a diagram with no waves yet. A lane's cells are indexed by wave character. */
export function charCount(v) {
  const n = Math.max(0, ...lanes(v).map((s) => (typeof s?.wave === "string" ? s.wave.length : 0)));
  return n || Math.max(1, Math.min(MAX_STEPS, Number(v?.config?.steps) || 8));
}

/**
 * BUG1: the diagram's number of steps, the one value the drawing, the end handle, the Edit view's Steps and the frames
 * all use: the steps the longest lane covers as drawn (a period stretches or squeezes a lane's characters). With every
 * period 1 it is the longest wave, as before.
 */
export function stepCount(v) {
  const n = Math.max(0, ...lanes(v).map((s) => { if (typeof s?.wave !== "string") return 0; const x = subCycleOf(s.wave, s.period); return x && !x.unsupported ? drawnSteps(x.wave.length, x.period) : drawnSteps(s.wave.length, s.period); }));
  return n || Math.max(1, Math.min(MAX_STEPS, Number(v?.config?.steps) || 8));
}

/** A signal's steps as the editor shows them: {value, held} per step (held: a "." continuing the step before). */
export function cellsOf(sig, n) {
  const out = [];
  let prev = "x";
  for (let i = 0; i < n; i++) {
    const c = sig.wave?.[i];
    if (c === undefined || c === "." || c === "|") out.push({ value: prev, held: true, gap: c === "|" });
    else { prev = c === "2" ? "=" : c; out.push({ value: prev, held: false }); }
  }
  return out;
}

const pad = (wave, n) => (wave.length >= n ? wave.slice(0, n) : wave + ".".repeat(n - wave.length));
const isClock = (sig) => /^[pPnN]/.test(sig?.wave ?? "");

/** The most steps edits build. A diagram pasted or opened with more keeps them, but takes no more. */
export const MAX_STEPS = 64;
export const stepLimit = (v) => Math.max(MAX_STEPS, stepCount(v));

/**
 * Add a signal (a clock if `clock`): starts low, or as a clock, for every step. Names already present are skipped.
 * `calculated`: the circuit drives this signal, so its steps are marked as calculated, not set by hand.
 */
export function addSignal(v, name, { clock = false, calculated = false } = {}) {
  const d = clone(v ?? empty()), n = stepCount(d);
  d.signal = lanes(d);
  if (d.signal.some((s) => s?.name === name)) return d;
  d.signal.push({ name, wave: clock ? pad("p", n) : calculated ? "0".repeat(n) : pad("0", n) });
  if (calculated && !clock) markCalculated(d.signal.at(-1), 0, n);
  return d;
}

/** Mark steps from..to-1 of a lane as calculated: each holds its own wave character, so an edit beside it leaves it alone. */
function markCalculated(sig, from, to) {
  sig.calculated = { ...(sig.calculated ?? {}) };
  for (let i = from; i < to; i++) sig.calculated[i] = sig.wave[i];
}

/** Remove the arrows that name a letter in `gone` which no lane has any more. */
function dropArrows(d, gone) {
  const kept = new Set(nodeLetters(d)), lost = (c) => gone.has(c) && !kept.has(c);
  if (!gone.size || !Array.isArray(d.edge)) return;
  d.edge = d.edge.filter((raw) => { const x = edgesOf({ edge: [raw] })[0]; return !lost(x.from) && !lost(x.to); });
  if (!d.edge.length) delete d.edge;
}

/** Remove lane i, with the arrows that start or end on it. */
export function removeSignal(v, i) {
  const d = clone(v), gone = new Set(nodeLetters({ signal: lanes(d).slice(i, i + 1) }));
  d.signal = lanes(d).filter((_, k) => k !== i);
  dropArrows(d, gone);
  return d;
}

/** Move lane i to place `to` (the others close up behind it). Out of range or in place: the same value. */
export function moveLane(v, i, to) {
  const s = lanes(v), j = Math.round(Number(to));
  if (!Number.isInteger(i) || i < 0 || i >= s.length || !(j >= 0 && j < s.length) || j === i) return v;
  const d = clone(v), [lane] = d.signal.splice(i, 1);
  d.signal.splice(j, 0, lane);
  return d;
}

/**
 * The levels a schematic frame pushes into the diagram: step `step` of each named signal set to 0, 1, X or Z (as the
 * Workbench's frames have always set them, setCell). A step past the end adds steps,
 * up to the step limit; past that nothing changes. Names with no lane are `missing`;
 * levels that are not 0, 1, X or Z are skipped. Nothing matched: the same value.
 */
export function setLevelsAt(v, step, levels) {
  const entries = Object.entries(levels ?? {}).filter(([, level]) => ["0", "1", "X", "Z"].includes(level));
  const missing = [], wave = { "0": "0", "1": "1", X: "x", Z: "z" };
  let next = step >= stepCount(v) ? setSteps(v, step + 1) : v, updated = 0;
  if (step >= stepCount(next)) return { value: v, updated, missing };
  for (const [name, level] of entries) {
    const index = lanes(next).findIndex((signal) => signal?.name === name);
    if (index < 0) { missing.push(name); continue; }
    next = setCell(next, index, step, wave[level]);
    updated++;
  }
  return { value: updated ? next : v, updated, missing };
}

/** Move lane i up or down by `by` places. */
export function moveSignal(v, i, by) {
  const d = clone(v), s = lanes(d), j = i + by;
  if (s[i] && j >= 0 && j < s.length) [s[i], s[j]] = [s[j], s[i]];
  return d;
}

/**
 * Change the diagram's number of steps (the shared count, stepCount): every lane is padded with "." or cut to cover `n`
 * drawn steps (a lane of period 2 needs half as many characters). A cut takes with it the node letters, arrows, data
 * labels and calculated steps beyond the new end. Steps added to a calculated lane are calculated too, not set by hand.
 * 1 to 64; a diagram that already has more keeps them and takes no more (the same value comes back).
 */
export function setSteps(v, n) {
  const max = stepLimit(v), m = Math.max(1, Math.min(max, Math.round(n))), gone = new Set();
  if (n > max && m === stepCount(v)) return v;
  let d = clone(v);
  lanes(v).forEach((s, i) => { const x = subCycleOf(s?.wave, s?.period); if (x && !x.unsupported && drawnSteps(x.wave.length, x.period) !== m) d = expandSubCycle(d, i); });   // a <...> lane is counted, and cut, as plain characters
  d.config = { ...(d.config ?? {}), steps: m };
  for (const s of lanes(d)) if (typeof s.wave === "string" && !/[<>]/.test(s.wave)) {
    const period = Number(s.period) > 0 ? Number(s.period) : 1, now = drawnSteps(s.wave.length, period);
    const len = m > now ? Math.ceil(m / period - 1e-9) : m < now ? Math.max(1, Math.floor(m / period + 1e-9)) : s.wave.length;
    if (len > s.wave.length && s.calculated) {
      const from = s.wave.length, ch = charAt(cellsFor(s).cells, from - 1);
      s.wave += (/[01xz]/.test(ch) ? ch : "x").repeat(len - from);
      markCalculated(s, from, len);
    }
    else if (len > s.wave.length) s.wave = pad(s.wave, len);
    else if (len < s.wave.length) {
      const { cells, extras } = cellsFor(s);
      cells.length = len;
      writeBack(s, cells, extras);
      if (typeof s.node === "string" && s.node.length > len) {
        for (const ch of s.node.slice(len)) if (ch !== "." && ch !== " ") gone.add(ch);
        const node = s.node.slice(0, len).replace(/\.+$/, "");
        if (node) s.node = node; else delete s.node;
      }
    }
    if (s.calculated) {
      s.calculated = Object.fromEntries(Object.entries(s.calculated).filter(([step]) => Number(step) < len));
      if (!Object.keys(s.calculated).length) delete s.calculated;
    }
  }
  dropArrows(d, gone);
  return d;
}

/** The index into `data` of the data value that step i shows (or starts), for a signal. */
function dataIndex(sig, i) {
  let k = -1;
  for (let j = 0; j <= i && j < sig.wave.length; j++) if (/[=2-9]/.test(sig.wave[j])) k++;
  return k;
}

/** Set one step of a signal to any wave character (see WAVE), or "." to continue the step before. */
export function setCell(v, si, step, value, label) {
  const d = clone(v), sig = lanes(d)[si];
  if (!sig) return d;
  const n = charCount(d);
  const before = labelsOf(sig);
  if (typeof sig.wave !== "string") sig.wave = "";   // a named lane may have no wave yet
  const wasData = dataIndex(sig, step), startedData = /[=2-9]/.test(sig.wave[step] ?? "");
  const w = pad(sig.wave, n).split("");
  w[step] = value;
  sig.wave = w.join("");
  if (sig.calculated) {
    delete sig.calculated[step];
    if (!Object.keys(sig.calculated).length) delete sig.calculated;
  }
  // Keep `data` in step with the "=" characters: insert or remove this step's label.
  const isData = /^[=2-9]$/.test(value);
  if (startedData && !isData) before.splice(wasData, 1);
  if (isData && !startedData) before.splice(dataIndex(sig, step), 0, label ?? "");
  else if (isData && label !== undefined) before[dataIndex(sig, step)] = label;
  storeLabels(sig, before);
  return d;
}

/** The next value in the click cycle after a step's current one (backwards with `back`). */
export function nextValue(current, back = false) {
  const i = CYCLE.indexOf(current);
  return CYCLE[(i + (back ? CYCLE.length - 1 : 1) + CYCLE.length) % CYCLE.length] ?? "0";
}

/** Make lane si a clock, or a plain lane of 0s. Its data labels go. */
export function setClock(v, si, on) {
  const d = clone(v), sig = lanes(d)[si], n = charCount(d);
  if (!sig) return d;
  sig.wave = on ? pad("p", n) : pad("0", n);
  delete sig.data;
  delete sig.calculated;
  return d;
}

/** Whether a cell still contains the value previously written by calculation. */
export function isCalculatedCell(signal, step) {
  const saved = signal?.calculated?.[step];
  return typeof saved === "string" && signal?.wave?.[step] === saved;
}

/** Fill calculated cells without replacing existing manual cells. */
export function setCalculatedLevels(v, updates) {
  let d = clone(v), n = charCount(d);
  for (const [name, levels] of Object.entries(updates)) {
    let si = lanes(d).findIndex((signal) => signal?.name === name);
    if (si < 0) {
      d.signal.push({ name, wave: "x".repeat(n), calculated: Object.fromEntries(Array.from({ length: n }, (_, i) => [i, "x"])) });
      si = d.signal.length - 1;
    }
    for (const [stepText, level] of Object.entries(levels)) {
      const step = Number(stepText), sig = d.signal[si], wave = { "0": "0", "1": "1", X: "x", Z: "z" }[level];
      if (!Number.isInteger(step) || step < 0 || step >= n || !wave) throw new Error("Invalid calculated timing cell.");
      if (!isCalculatedCell(sig, step)) continue;
      d = setCell(d, si, step, wave);
      d.signal[si].calculated = { ...(d.signal[si].calculated ?? {}), [step]: wave };
    }
  }
  return d;
}

/** Shift a lane right by `delay` of its own periods. */
export function setDelay(v, si, delay) {
  const d = clone(v), sig = lanes(d)[si], x = Number(delay) || 0;
  if (!sig) return d;
  delete sig.calculated;
  if (x) sig.delay = Math.round(x * 100) / 100; else delete sig.delay;
  return d;
}

/** The label of the data value at a step (or ""). */
export function dataAt(sig, step) {
  const k = dataIndex(sig, step);
  return k >= 0 ? (labelsOf(sig)[k] ?? "") : "";
}

export { isClock };

/** Every wave character the editor offers, with what it means (WaveDrom's set). */
export const WAVE = [
  ["0", "low"], ["1", "high"], ["x", "unknown"], ["z", "high impedance"],
  ["h", "high, sharp edges"], ["l", "low, sharp edges"], ["u", "weak pull-up"], ["d", "weak pull-down"],
  ["=", "data"], ["3", "data, colour 3"], ["4", "data, colour 4"], ["5", "data, colour 5"], ["6", "data, colour 6"], ["7", "data, colour 7"], ["8", "data, colour 8"], ["9", "data, colour 9"],
  ["p", "clock, rising first"], ["n", "clock, falling first"], ["P", "clock with rising-edge arrow"], ["N", "clock with falling-edge arrow"],
  ["|", "gap (the step before continues)"], [".", "hold (the step before continues)"],
];
Object.assign(LABEL, { h: "H", l: "L", u: "U", d: "D", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", n: "nclk", P: "clk↑", N: "clk↓", "|": "‖" });

/** Set a signal's period, phase, group or delay (empty or zero removes it), or turn its hidden wave or hidden name on or off. */
export function setProp(v, si, key, val) {
  const d = clone(v), sig = lanes(d)[si];
  if (!sig || !["period", "phase", "group", "delay", "hidden", "hideName"].includes(key)) return d;
  if (key === "hidden" || key === "hideName") { if (val) sig[key] = true; else delete sig[key]; return d; }   // F29: our own on/off keys
  if (key === "group") { const g = String(val ?? "").trim().slice(0, 40); if (g) sig.group = g; else delete sig.group; return d; }
  delete sig.calculated;
  const x = Math.round((Number(val) || 0) * 100) / 100;
  if (key === "period" ? x > 0 && x !== 1 : x !== 0) sig[key] = key === "period" ? Math.min(8, Math.max(0.25, x)) : x; else delete sig[key];
  if (key === "period" && sig.period) {   // TM3: WaveDrom draws 2 x period x hscale bricks a character; keep that a whole number
    const now = Number(d.config?.hscale) > 0 ? Number(d.config.hscale) : 1;
    const whole = (h) => { const bricks = 2 * sig.period * h; return bricks > 1 - 1e-9 && Math.abs(bricks - Math.round(bricks)) <= 1e-9; };
    // The next whole step width that fits (WaveDrom rounds hscale). None up to 8 (the largest offered): it stays as it is.
    if (!whole(now)) for (let h = Math.floor(now) + 1; h <= 8; h++) if (whole(h)) { d.config = { ...(d.config ?? {}), hscale: h }; break; }
  }
  return d;
}

/** Put a node letter on a step of a signal (null removes it). Edges join nodes by letter. */
export function setNode(v, si, step, letter) {
  const d = clone(v), sig = lanes(d)[si];
  if (!sig) return d;
  const n = Math.max(charCount(d), step + 1), node = (sig.node ?? "").padEnd(n, ".").split("");
  node[step] = letter ?? ".";
  const s = node.join("").replace(/\.+$/, "");
  if (s) sig.node = s; else delete sig.node;
  return d;
}

/** Every node letter in use, in order. */
export const nodeLetters = (v) => lanes(v).flatMap((s) => [...(s.node ?? "")].filter((c) => c !== "." && c !== " "));

/** The first letter no node and no arrow uses (a to z, then A to Z): a leftover arrow must not come back on the new node. */
export function nextLetter(v) {
  const used = new Set([...nodeLetters(v), ...edgesOf(v).flatMap((e) => [e.from, e.to])]);
  return [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((c) => !used.has(c)) ?? null;
}

/** Edge shapes WaveDrom draws: straight, curved, square, with heads at either end. */
export const EDGE_OPS = [["->", "straight, arrow"], ["<->", "straight, both"], ["-", "straight, no head"], ["~>", "curve, arrow"], ["<~>", "curve, both"], ["~", "curve, no head"], ["-|>", "square (across, then up or down)"], ["|->", "square (up or down, then across)"], ["-|->", "square (across, up or down, across)"]];
const OP_DRAW = { "->": "->", "<->": "<->", "-": "-", "~>": "~>", "<~>": "<~>", "~": "~", "-|>": "-|>", "|->": "|->", "-|->": "-|->" };

/** The arrows of a diagram, parsed from WaveDrom's `edge` strings. */
export const edgesOf = (v) => (Array.isArray(v?.edge) ? v.edge : []).map((s) => {
  const m = /^\s*([^\s<>\-~|])([<>\-~|]+)([^\s<>\-~|])\s*(.*)$/.exec(String(s));
  return m ? { from: m[1], op: m[2], to: m[3], label: m[4] } : { from: "", op: "->", to: "", label: "" };
});
const edgeText = (e) => `${e.from}${OP_DRAW[e.op] ?? e.op}${e.to}${e.label ? ` ${e.label}` : ""}`;

export function addEdge(v, e) { const d = clone(v); d.edge = [...(d.edge ?? []), edgeText(e)]; return d; }
export function setEdge(v, i, patch) { const d = clone(v), es = edgesOf(d); if (!es[i]) return d; es[i] = { ...es[i], ...patch }; d.edge = es.map(edgeText); return d; }
export function removeEdge(v, i) { const d = clone(v); d.edge = (d.edge ?? []).filter((_, k) => k !== i); if (!d.edge.length) delete d.edge; return d; }

/** Add an empty lane (a spacer). */
export function addSpacer(v) { const d = clone(v ?? empty()); d.signal = [...lanes(d), {}]; return d; }

// ---- E3.1: the edits the drawn diagram makes ----------------------------------------------------------------------
// Each takes a value and returns the next one; one call is one Undo step. They write only WaveDrom characters and keys
// (wave, data, node, edge, config.steps), always as compact waves ("1..." not "1111"), and an edit that would change
// nothing returns the same value it was given, so an unchanged diagram saves byte-identical. Steps are wave characters,
// as setSteps counts them (a lane's period stretches its characters when drawn, not here).

const DATA = /^[=2-9]$/, CLOCK = /^[pPnN]$/, HOLD = /^[.|]$/;
const WAVE_CHARS = new Set(WAVE.map(([c]) => c).concat("2"));
const labelsOf = (sig) => (Array.isArray(sig?.data) ? [...sig.data] : typeof sig?.data === "string" ? sig.data.split(/\s+/).filter(Boolean) : []);

/** A lane as cells: {ch, start, label}; start is false for "." and "|" (they hold). Labels beyond the data cells are `extras`. */
function cellsFor(sig, minLength = 0) {
  const labels = labelsOf(sig);
  let k = 0;
  const w = typeof sig?.wave === "string" ? sig.wave : "";
  const cells = [...w.padEnd(minLength, ".")].map((ch) => (HOLD.test(ch) ? { ch, start: false } : DATA.test(ch) ? { ch, start: true, label: labels[k++] ?? "" } : { ch, start: true }));
  return { cells, extras: labels.slice(k) };
}
const startOf = (cells, i) => { for (let j = Math.min(i, cells.length - 1); j >= 0; j--) if (cells[j].start) return j; return -1; };
const charAt = (cells, i) => { const j = startOf(cells, i); return j < 0 ? "x" : cells[j].ch; };
function writeBack(sig, cells, extras) {
  sig.wave = cells.map((c) => c.ch).join("");
  storeLabels(sig, [...cells.filter((c) => c.start && DATA.test(c.ch)).map((c) => c.label ?? ""), ...extras]);
}
function storeLabels(sig, labels) {
  if (!labels.some((x) => x !== "" && x !== null && x !== undefined)) delete sig.data;
  else if (typeof sig.data === "string" && labels.every((x) => typeof x === "string" && x && !/\s/.test(x))) sig.data = labels.join(" ");   // WaveDrom's one-string form stays one string
  else sig.data = labels;
}
function dropCalculated(sig, keep) {
  if (!sig.calculated) return;
  sig.calculated = Object.fromEntries(Object.entries(sig.calculated).flatMap(([k, c]) => { const m = keep(Number(k)); return m === null ? [] : [[m, c]]; }));
  if (!Object.keys(sig.calculated).length) delete sig.calculated;
}

/** Where a new value starts and differs from the one before, or a new data or X value starts; never inside a clock. */
export function transitionsOf(sig) {
  const w = typeof sig?.wave === "string" ? sig.wave : "", out = [];
  let prev = "x";
  for (let i = 0; i < w.length; i++) {
    const c = w[i];
    if (HOLD.test(c)) continue;
    if (i > 0 && (c !== prev || /^[=2-9x]$/.test(c)) && !(CLOCK.test(c) && c === prev)) out.push(i);
    prev = c;
  }
  return out;
}

/** The value step `step` shows: {start, end, ch, held, dataIndex, label}. Past the end of the wave the last value holds. */
export function segmentAt(sig, step) {
  const { cells } = cellsFor(sig), labels = labelsOf(sig);
  const start = startOf(cells, step), ch = start < 0 ? "x" : cells[start].ch;
  let end = step;
  while (end + 1 < cells.length && !cells[end + 1].start) end++;
  const dataIndex = DATA.test(ch) ? cells.slice(0, start + 1).filter((c) => c.start && DATA.test(c.ch)).length - 1 : -1;
  return { start, end, ch, held: start !== step, dataIndex, label: dataIndex >= 0 ? String(labels[dataIndex] ?? "") : "" };
}

/** How far the change at `step` may move: it stays after the change before it and before the one after it. */
export function transitionLimits(sig, step) {
  const ts = transitionsOf(sig), k = ts.indexOf(step), len = typeof sig?.wave === "string" ? sig.wave.length : 0;
  if (k < 0) return null;
  return { min: (k > 0 ? ts[k - 1] : 0) + 1, max: (k + 1 < ts.length ? ts[k + 1] : len) - 1 };
}

/**
 * Paint `value` (any wave character, or "." to hold) over steps from..to of a lane. The step after the range keeps the
 * value it had (written out if it was held); a data value painted gets `label` (or ""); painting inside one data value
 * with a new label relabels it. Next to the same level the paint merges into it.
 */
export function paintRange(v, si, from, to, value, label) {
  const sig = lanes(v)[si];
  if (!sig || (!sig.name && !sig.wave) || !WAVE_CHARS.has(value)) return v;
  const n = charCount(v);
  const a = Math.max(0, Math.round(Math.min(from, to))), b = Math.min(n - 1, Math.round(Math.max(from, to)));
  if (a > b) return v;
  const { cells } = cellsFor(sig, b + 1), range = cells.slice(a, b + 1);
  const hold = HOLD.test(value), data = DATA.test(value);
  const unchanged = hold
    ? range.every((c) => !c.start && c.ch === value)
    : range.every((_, k) => charAt(cells, a + k) === value) && !(data && range.some((c, k) => k > 0 && c.start));
  if (unchanged) return data && label !== undefined ? setDataLabel(v, si, a, label) : v;
  const d = clone(v), s = lanes(d)[si], { cells: c, extras } = cellsFor(s, b + 1);
  const next = b + 1 < c.length && !c[b + 1].start ? { j: startOf(c, b + 1) } : null;
  if (next) { next.ch = next.j < 0 ? "x" : c[next.j].ch; next.label = next.j < 0 ? undefined : c[next.j].label; }
  for (let i = a; i <= b; i++) c[i] = hold ? { ch: value, start: false } : i === a ? (data ? { ch: value, start: true, label: label ?? "" } : { ch: value, start: true }) : { ch: ".", start: false };
  if (!hold && !data && a > 0 && charAt(c, a - 1) === value) c[a] = { ch: ".", start: false };   // merge with the same level before
  if (next) {   // the held step after the range keeps its value
    if (DATA.test(next.ch)) c[b + 1] = { ch: next.ch, start: true, label: next.label ?? "" };
    else if (charAt(c, b + 1) !== next.ch) c[b + 1] = { ch: next.ch, start: true };
  } else if (b + 1 < c.length && !DATA.test(c[b + 1].ch) && c[b + 1].ch === charAt(c, b) && !isCalculatedCell(s, b + 1)) {
    c[b + 1] = { ch: ".", start: false };   // the same level written again after the range: compact it
  }
  dropCalculated(s, (k) => (k >= a && k <= b ? null : k));
  writeBack(s, c, extras);
  return d;
}

/** Move the change at `step` of a lane to step `to`, kept between its neighbours. A node letter on it moves with it. */
export function moveTransition(v, si, step, to) {
  const sig = lanes(v)[si], lim = sig && transitionLimits(sig, step);
  if (!lim) return v;
  const t = Math.max(lim.min, Math.min(lim.max, Math.round(to)));
  if (t === step) return v;
  const d = clone(v), s = lanes(d)[si], { cells: c, extras } = cellsFor(s), moved = c[step];
  const held = { ch: ".", start: false };
  if (t > step) { c[step] = held; for (let i = step + 1; i < t; i++) if (c[i].start) c[i] = held; c[t] = moved; }
  else { c[t] = moved; for (let i = t + 1; i <= step; i++) if (c[i].start || i === step) c[i] = held; }
  const lo = Math.min(step, t), hi = Math.max(step, t);
  dropCalculated(s, (k) => (k >= lo && k <= hi ? null : k));
  writeBack(s, c, extras);
  const letter = s.node?.[step];
  if (letter && letter !== "." && letter !== " " && !/[^. ]/.test(s.node[t] ?? ".")) {
    const node = s.node.padEnd(t + 1, ".").split("");
    node[step] = "."; node[t] = letter;
    s.node = node.join("").replace(/\.+$/, "");
  }
  return d;
}

/** Insert `count` held steps at step `at` in every lane (at 0: after the first step, holding its value); after a calculated step they are calculated. 64 steps at most. */
export function insertSteps(v, at, count = 1) {
  const n = charCount(v), k = Math.min(Math.round(count), MAX_STEPS - n);
  if (!(k > 0)) return v;
  const p = Math.max(1, Math.min(n, Math.round(at))), d = clone(v);
  for (const s of lanes(d)) {
    if (typeof s.wave !== "string" || !s.wave.length || p > s.wave.length) continue;
    const calculated = isCalculatedCell(s, p - 1);
    s.wave = s.wave.slice(0, p) + (calculated ? s.wave[p - 1] : ".").repeat(k) + s.wave.slice(p);
    if (typeof s.node === "string" && s.node.length > p) s.node = s.node.slice(0, p) + ".".repeat(k) + s.node.slice(p);
    dropCalculated(s, (i) => (i >= p ? i + k : i));
    if (calculated) markCalculated(s, p, p + k);
  }
  if (d.config && "steps" in d.config) d.config.steps = Math.min(64, (Number(d.config.steps) || n) + k);
  return d;
}

/** Remove `count` steps from step `at` in every lane. Later steps keep their values; the node letters removed lose their arrows. */
export function deleteSteps(v, at, count = 1) {
  const n = charCount(v), p = Math.max(0, Math.round(at)), k = Math.min(Math.round(count), n - p, n - 1);
  if (!(k > 0) || p >= n) return v;
  const d = clone(v), e = p + k, gone = new Set();
  for (const s of lanes(d)) {
    if (typeof s.wave !== "string" || p >= s.wave.length) continue;
    const { cells: c, extras } = cellsFor(s);
    if (e < c.length && !c[e].start) {
      const j = startOf(c, e);
      if (j >= p && (DATA.test(c[j].ch) || p === 0 || charAt(c, p - 1) !== c[j].ch)) c[e] = { ...c[j] };
    }
    c.splice(p, k);
    writeBack(s, c, extras);
    if (typeof s.node === "string" && s.node.length > p) {
      for (const ch of s.node.slice(p, e)) if (ch !== "." && ch !== " ") gone.add(ch);
      const node = (s.node.slice(0, p) + s.node.slice(e)).replace(/\.+$/, "");
      if (node) s.node = node; else delete s.node;
    }
    dropCalculated(s, (i) => (i < p ? i : i < e ? null : i - k));
  }
  dropArrows(d, gone);
  if (d.config && "steps" in d.config) d.config.steps = Math.max(1, (Number(d.config.steps) || n) - k);
  return d;
}

/** Rename a lane (trimmed). A name another lane already has is refused: the value comes back unchanged. */
export function renameSignal(v, si, name) {
  const sig = lanes(v)[si], s = String(name ?? "").trim();
  if (!sig || (sig.name ?? "") === s || (s && lanes(v).some((x, k) => k !== si && x?.name === s))) return v;
  const d = clone(v), t = lanes(d)[si];
  if (s) t.name = s; else delete t.name;
  return d;
}

/** Set the label of the data value that step `step` of a lane shows. */
export function setDataLabel(v, si, step, label) {
  const sig = lanes(v)[si];
  if (!sig) return v;
  const { cells } = cellsFor(sig), j = startOf(cells, step), text = String(label ?? "");
  if (j < 0 || !DATA.test(cells[j].ch) || (cells[j].label ?? "") === text) return v;
  const d = clone(v), s = lanes(d)[si], { cells: c, extras } = cellsFor(s);
  c[j] = { ...c[j], label: text };
  writeBack(s, c, extras);
  return d;
}

/**
 * Draw an arrow from {lane, step} to {lane, step}: a node letter already on a step is used, otherwise the next free one
 * (a to z, then A to Z). With all 52 letters in use, or from a spacer, the value comes back unchanged.
 */
export function connect(v, from, to, { op = "->", label = "" } = {}) {
  const ok = (p) => { const s = lanes(v)[p?.lane]; return s && (s.name || s.wave) && Number.isInteger(p.step) && p.step >= 0; };
  if (!ok(from) || !ok(to) || (from.lane === to.lane && from.step === to.step)) return v;
  const letterAt = (d, p) => { const c = lanes(d)[p.lane].node?.[p.step]; return c && c !== "." && c !== " " ? c : null; };
  let d = v;
  const place = (p) => {
    const have = letterAt(d, p);
    if (have) return have;
    const l = nextLetter(d);
    if (l) d = setNode(d, p.lane, p.step, l);
    return l;
  };
  const a = place(from), b = a && place(to);
  if (!a || !b) return v;
  return addEdge(d, { from: a, op: OP_DRAW[op] ? op : "->", to: b, label: String(label ?? "").trim() });
}

/** Set the head or the foot: text, tick (the first step-edge number, or blank for none), tock (yes or no), every. */
export function setBand(v, which, patch) {
  const d = clone(v), b = { ...(d[which] ?? {}), ...patch };
  if (!b.text) delete b.text;
  if (b.tick === "" || b.tick === null || b.tick === undefined) delete b.tick; else b.tick = Number(b.tick) || 0;
  if (b.tock === true) b.tock = 0; else if (b.tock === false || b.tock === undefined) delete b.tock;
  if (!(Number(b.every) > 1)) delete b.every; else b.every = Math.round(Number(b.every));
  if (Object.keys(b).length) d[which] = b; else delete d[which];
  return d;
}

/** WaveDrom's horizontal scale, kept to hundredths and at most 8. */
export function setHscale(v, x) {
  const d = clone(v), k = Math.round((Number(x) || 1) * 100) / 100;
  d.config = { ...(d.config ?? {}) };
  if (k > 0 && k !== 1) d.config.hscale = Math.min(8, k); else delete d.config.hscale;
  return d;
}

// Each look setting below is a pair: xOf(v) reads it from `config`, clamped or defaulted, and setX(v, x) returns a changed copy.
export const textSizeOf = (v) => Math.min(64, Math.max(8, Number(v?.config?.fontSize) || 12));
export function setTextSize(v, x) {
  const d = clone(v), k = Math.round(Math.max(8, Math.min(64, Number(x) || 12)));
  d.config = { ...(d.config ?? {}) };
  if (k === 12) delete d.config.fontSize; else d.config.fontSize = k;
  return d;
}

export const signalNameSizeOf = (v) => Math.min(64, Math.max(8, Number(v?.config?.signalNameSize) || 32));
export const arrowLabelSizeOf = (v) => Math.min(64, Math.max(6, Number(v?.config?.arrowLabelSize) || 24));
const setLabelSize = (v, key, x, min) => {
  const d = clone(v);
  d.config = { ...(d.config ?? {}) };
  if (x === "" || x === null) delete d.config[key];
  else d.config[key] = Math.round(Math.max(min, Math.min(64, Number(x) || 12)));
  return d;
};
export const setSignalNameSize = (v, x) => setLabelSize(v, "signalNameSize", x, 8);
export const setArrowLabelSize = (v, x) => setLabelSize(v, "arrowLabelSize", x, 6);

// TM1: optional settings. Data labels follow Text size until set. NB3: the tick size defaults to 24.
export const DEFAULT_TICK_SIZE = 18;
export const tickSizeOf = (v) => Math.min(64, Math.max(6, Number(v?.config?.tickSize) || DEFAULT_TICK_SIZE));
export const dataSizeOf = (v) => Math.min(64, Math.max(6, Number(v?.config?.dataSize) || 24));
export const setTickSize = (v, x) => setLabelSize(v, "tickSize", x, 6);
export const setDataSize = (v, x) => setLabelSize(v, "dataSize", x, 6);
// TM7a: title sizes (top 48, bottom 18) and one colour per text field (config.textColours: head, foot, name, arrow, tick, data).
export const headSizeOf = (v) => Math.min(96, Math.max(6, Number(v?.config?.headSize) || 48));
export const footSizeOf = (v) => Math.min(96, Math.max(6, Number(v?.config?.footSize) || 18));
export const setHeadSize = (v, x) => setLabelSize(v, "headSize", x, 6);
export const setFootSize = (v, x) => setLabelSize(v, "footSize", x, 6);
/** The texts that can have a colour of their own. */
export const TEXT_COLOUR_KEYS = ["head", "foot", "name", "arrow", "tick", "data"];
export const textColourOf = (v, key) => { const c = v?.config?.textColours?.[key]; return typeof c === "string" && /^#[\da-f]{6}$/i.test(c) ? c : null; };
export function setTextColour(v, key, colour) {
  const d = clone(v);
  if (!TEXT_COLOUR_KEYS.includes(key)) return d;
  const map = { ...(d.config?.textColours ?? {}) };
  if (/^#[\da-f]{6}$/i.test(colour ?? "")) map[key] = colour; else delete map[key];
  d.config = { ...(d.config ?? {}) };
  if (Object.keys(map).length) d.config.textColours = map; else delete d.config.textColours;
  if (!Object.keys(d.config).length && !v.config) delete d.config;
  return d;
}
/** The size of the whole image, on screen and in exports, as a factor. */
export const imageScaleOf = (v) => Math.min(4, Math.max(0.25, Number(v?.config?.imageScale) || 1));
export function setImageScale(v, x) {
  const d = clone(v), k = imageScaleOf({ config: { imageScale: x } });
  d.config = { ...(d.config ?? {}) };
  if (k === 1) delete d.config.imageScale; else d.config.imageScale = k;
  return d;
}
export const gridOf = (v) => v?.config?.grid === true;
export function setGrid(v, on) {
  const d = clone(v);
  d.config = { ...(d.config ?? {}) };
  if (on) d.config.grid = true; else delete d.config.grid;
  return d;
}
/** TM2: numbers sit on the grid lines (above them), step numbers included. */
export const tickAboveOf = (v) => v?.config?.tickAbove === true;
export function setTickAbove(v, on) {
  const d = clone(v);
  d.config = { ...(d.config ?? {}) };
  if (on) d.config.tickAbove = true; else delete d.config.tickAbove;
  return d;
}
const SIZE_KEYS = ["headSize", "footSize", "tickAbove", "fontSize", "signalNameSize", "arrowLabelSize", "tickSize", "dataSize", "imageScale", "grid"];

export const lineWidthOf = (v) => Math.min(4, Math.max(0.5, Number(v?.config?.lineWidth) || 3));
export function setLineWidth(v, x) {
  const d = clone(v), k = Math.round(Math.max(0.5, Math.min(4, Number(x) || 3)) * 10) / 10;
  d.config = { ...(d.config ?? {}) };
  if (k === 3) delete d.config.lineWidth; else d.config.lineWidth = k;
  return d;
}

const isHexColour = (value) => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
const setColour = (v, key, colour) => {
  const d = clone(v);
  d.config = { ...(d.config ?? {}) };
  if (isHexColour(colour)) d.config[key] = colour.toUpperCase(); else delete d.config[key];
  if (!Object.keys(d.config).length) delete d.config;
  return d;
};
export const signalLineColourOf = (v, fallback) =>
  isHexColour(v?.config?.signalLineColour) ? v.config.signalLineColour : fallback;
export const setSignalLineColour = (v, colour) => setColour(v, "signalLineColour", colour);
/** The seven user-overridable fills for WaveDrom's data values 3 through 9. */
export const dataColoursOf = (v, defaults = []) => Array.from({ length: 7 }, (_, i) =>
  isHexColour(v?.config?.dataColours?.[i]) ? v.config.dataColours[i] : defaults[i] ?? null);
export function setDataColour(v, index, colour) {
  const d = clone(v);
  if (!Number.isInteger(index) || index < 0 || index > 6) return d;
  const colours = [...(d.config?.dataColours ?? [])];
  if (isHexColour(colour)) colours[index] = colour.toUpperCase(); else delete colours[index];
  if (colours.some(isHexColour)) d.config = { ...(d.config ?? {}), dataColours: colours };
  else if (d.config) { delete d.config.dataColours; }
  return d;
}
export const edgeLineWidthOf = (v) => {
  const width = Number(v?.config?.edgeLineWidth);
  return Number.isFinite(width) ? Math.min(4, Math.max(0.25, width)) : 3;
};
export function setEdgeLineWidth(v, x) {
  const d = clone(v), k = Math.round(Math.max(0.25, Math.min(4, Number(x) || 3)) * 100) / 100;
  d.config = { ...(d.config ?? {}) };
  if (k === 3) delete d.config.edgeLineWidth; else d.config.edgeLineWidth = k;
  return d;
}
export const arrowHeadSizeOf = (v) => Math.min(32, Math.max(2, Number(v?.config?.arrowHeadSize) || 16));
export function setArrowHeadSize(v, x) {
  const d = clone(v), k = Math.round(Math.max(2, Math.min(32, Number(x) || 16)) * 10) / 10;
  d.config = { ...(d.config ?? {}) };
  if (k === 16) delete d.config.arrowHeadSize; else d.config.arrowHeadSize = k;
  return d;
}
export const edgeLineColourOf = (v, fallback) =>
  isHexColour(v?.config?.edgeLineColour) ? v.config.edgeLineColour : fallback;
export const arrowHeadColourOf = (v, fallback) =>
  isHexColour(v?.config?.arrowHeadColour) ? v.config.arrowHeadColour : fallback;
export const setEdgeLineColour = (v, colour) => setColour(v, "edgeLineColour", colour);
export const setArrowHeadColour = (v, colour) => setColour(v, "arrowHeadColour", colour);
/** Arrow shapes that can have a style of their own. */
export const EDGE_TYPES = ["straight", "curved", "square"];
export const edgeStyleOf = (v, type) => {
  const style = EDGE_TYPES.includes(type) ? v?.config?.edgeStyles?.[type] : null;
  return {
    colour: isHexColour(style?.colour) ? style.colour : null,
    dotted: typeof style?.dotted === "boolean" ? style.dotted : type === "straight",
  };
};
/** The style of each arrow shape, with missing colours filled in from `accent`. */
export const edgeStylesFor = (v, accent) => {
  const straight = edgeStyleOf(v, "straight"), colour = straight.colour ?? edgeLineColourOf(v, accent);
  return { ...(v?.config?.edgeStyles ?? {}), straight: { ...straight, colour, headColour: straight.colour ?? arrowHeadColourOf(v, colour) } };
};
export function setEdgeStyle(v, type, patch) {
  if (!EDGE_TYPES.includes(type)) throw new Error("arrow type must be straight, curved or square");
  const d = clone(v);
  d.config = { ...(d.config ?? {}) };
  const styles = { ...(d.config.edgeStyles ?? {}) }, style = { ...(styles[type] ?? {}) };
  if (patch.colour !== undefined) {
    if (isHexColour(patch.colour)) style.colour = patch.colour.toUpperCase();
    else delete style.colour;
  }
  if (patch.dotted !== undefined) {
    if (patch.dotted === (type === "straight")) delete style.dotted;
    else style.dotted = patch.dotted === true;
  }
  if (Object.keys(style).length) styles[type] = style; else delete styles[type];
  if (Object.keys(styles).length) d.config.edgeStyles = styles; else delete d.config.edgeStyles;
  if (!Object.keys(d.config).length) delete d.config;
  return d;
}
/** Drop every chosen colour, so the theme's are used again. */
export function resetTimingColours(v) {
  const d = clone(v);
  if (d.config) {
    delete d.config.dataColours;
    delete d.config.signalLineColour;
    delete d.config.edgeLineColour;
    delete d.config.arrowHeadColour;
    if (d.config.edgeStyles) {
      for (const type of EDGE_TYPES) {
        const style = { ...d.config.edgeStyles[type] };
        delete style.colour;
        if (Object.keys(style).length) d.config.edgeStyles[type] = style; else delete d.config.edgeStyles[type];
      }
      if (!Object.keys(d.config.edgeStyles).length) delete d.config.edgeStyles;
    }
    if (!Object.keys(d.config).length) delete d.config;
  }
  return d;
}

/** Back to the default look. `keepSizes` (a load) keeps the sizes and the grid, which are saved with the diagram. */
export function resetTimingLook(v, { keepSizes = false } = {}) {
  const d = clone(v);
  if (d.config) {
    for (const key of ["hscale", "slant", ...(keepSizes ? [] : SIZE_KEYS), "lineWidth", "showNames", "signalLineColour", "dataColours", "textColours", "edgeLineWidth", "edgeLineColour", "arrowHeadSize", "arrowHeadColour", "edgeStyles"]) {
      delete d.config[key];
    }
    if (!Object.keys(d.config).length) delete d.config;
  }
  return d;
}

export const showNamesOf = (v) => v?.config?.showNames !== false;
export function setShowNames(v, show) {
  const d = clone(v);
  d.config = { ...(d.config ?? {}) };
  if (show) delete d.config.showNames; else d.config.showNames = false;
  return d;
}

/** The diagram as WaveDrom writes it: signals with the same `group` side by side become a named group array. */
export function toWaveDrom(v) {
  const out = [];
  for (const s of lanes(v)) {
    const { group, ...rest } = s;
    const lastItem = out[out.length - 1];
    if (group && Array.isArray(lastItem) && lastItem[0] === group) lastItem.push(rest);
    else out.push(group ? [group, rest] : rest);
  }
  const w = { ...clone(v), signal: out };
  return w;
}

/** A WaveDrom source made flat for the editor: a signal inside a named group array gets that group's name as `group`. */
export function fromWaveDrom(v) {
  const flat = [];
  const walk = (x, path) => {
    if (Array.isArray(x)) {
      const named = typeof x[0] === "string";
      for (const y of named ? x.slice(1) : x) walk(y, named ? [...path, x[0]] : path);
    } else if (x && typeof x === "object") flat.push(path.length && !x.group ? { ...x, group: path.join(" / ") } : { ...x });
  };
  for (const x of lanes(v)) walk(x, []);
  return { ...clone(v), signal: flat };
}

/** How far an edge leans, in px: 0 draws square, vertical edges; 5 is WaveDrom's slanted look (the default). */
export function setSlant(v, x) {
  const d = clone(v), k = Math.round(Math.max(0, Math.min(12, Number(x) || 0)) * 10) / 10;
  d.config = { ...(d.config ?? {}) };
  if (x === "" || x === null || k === 5) delete d.config.slant; else d.config.slant = k;
  return d;
}
/** The slant of level changes, in px (default 5; 0 is vertical). */
export const slantOf = (v) => (v?.config?.slant === undefined ? 5 : Number(v.config.slant) || 0);
