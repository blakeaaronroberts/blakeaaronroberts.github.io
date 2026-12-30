// WAVE2: the waveform view's model and SVG, drawn from a trace/0.1. No DOM.
//
//   defaultSignals(trace)            nets and ports (element outputs like `U1.Q` repeat their net, so hidden by default)
//   createSelection(trace, names?)   { order, shown, toggle(name), move(from, to), visible() } the signal list
//   lanesOf(trace, names)            [{ name, label, kind: "bit"|"bus", segments: [{ from, to, text, level }] }]
//   createView(steps)                zoom and pan over step positions: { start, span, zoomBy, panBy, fit, stepAt, xOf }
//   instantOfStep(instants, step)    the first instant of a scenario step (where a click moves the cursor)
//   waveSvg(lanes, view, { cursor, width, paint })  a standalone SVG string
//   paintFrom(read)                  export colours from the figure tokens (FIG_TOKENS), read by the caller
//
// The trace has no step durations, so every step is one width. Per-bit signals stay per bit; a word whose bits are all
// shown becomes one bus lane (value label in hex, X or Z marks where a bit is unknown or floating).

import { hexOf, isOutputSignal, signalWords, wordText } from "./words.js";

/** The signals shown at first: nets and ports, not element outputs such as U1.Q. */
export const defaultSignals = (trace) => (trace?.signals ?? []).filter((s) => !isOutputSignal(s));

/** Which signals are listed, in what order, and which are shown. Bits of one word stay separate here; lanesOf joins them. */
export function createSelection(trace, names = defaultSignals(trace)) {
  const order = [...(trace?.signals ?? [])];
  const shown = new Set(names.filter((n) => order.includes(n)));
  const sel = {
    order, shown,
    toggle(name) { if (!order.includes(name)) return false; if (shown.has(name)) shown.delete(name); else shown.add(name); return shown.has(name); },
    /** Move the signal at index `from` to index `to` (the list order is the lane order). */
    move(from, to) {
      if (from === to || from < 0 || to < 0 || from >= order.length || to >= order.length) return false;
      order.splice(to, 0, order.splice(from, 1)[0]);
      return true;
    },
    visible: () => order.filter((n) => shown.has(n)),
  };
  return sel;
}

const LEVEL = { 0: "0", 1: "1", X: "X", Z: "Z" };
const levelAt = (trace, name, i) => LEVEL[String(trace.steps[i]?.values?.[name]).toUpperCase()] ?? "X";

/** Runs of equal consecutive values in a list, as segments over step indexes. */
function segmentsOf(values, textOf, levelOf) {
  const out = [];
  values.forEach((v, i) => {
    const last = out[out.length - 1];
    if (last && last.key === v) last.to = i + 1;
    else out.push({ key: v, from: i, to: i + 1, text: textOf(v), level: levelOf(v) });
  });
  return out.map(({ key, ...s }) => s);
}

/** Lanes for the named signals, in order. A word whose every bit is named becomes one bus lane at its first bit's place. */
export function lanesOf(trace, names) {
  const steps = trace?.steps?.length ?? 0;
  const words = signalWords(trace?.signals ?? []);
  const want = new Set(names), used = new Set(), lanes = [];
  for (const name of names) {
    if (used.has(name)) continue;
    const word = words.find((w) => w.bits.includes(name) && w.bits.every((b) => want.has(b)));
    if (word) {
      word.bits.forEach((b) => used.add(b));
      const texts = Array.from({ length: steps }, (_, i) => wordText(word.bits.map((b) => levelAt(trace, b, i))));
      lanes.push({ name: word.name, label: word.label, kind: "bus", bits: word.bits, segments: segmentsOf(texts, hexOf, (t) => (/^[01]+$/.test(t) ? "value" : /^Z+$/.test(t) ? "Z" : "X")) });
    } else {
      used.add(name);
      const levels = Array.from({ length: steps }, (_, i) => levelAt(trace, name, i));
      lanes.push({ name, label: name, kind: "bit", bits: [name], segments: segmentsOf(levels, (v) => v, (v) => v) });
    }
  }
  return lanes;
}

/** Zoom and pan over `steps` step widths: the window is [start, start + span) in step units. */
export function createView(steps) {
  const total = Math.max(1, steps);
  const v = {
    steps: total, start: 0, span: total,
    clamp() { v.span = Math.min(total, Math.max(Math.min(total, 2), v.span)); v.start = Math.min(total - v.span, Math.max(0, v.start)); return v; },
    fit() { v.start = 0; v.span = total; return v; },
    /** Scale the window by `factor` (above 1 zooms out), keeping the step under fraction `anchor` (0 to 1) where it is. */
    zoomBy(factor, anchor = 0.5) { const at = v.start + v.span * anchor; v.span *= factor; v.start = at - v.span * anchor; return v.clamp(); },
    /** Shift by a fraction of the window (positive moves later). */
    panBy(fraction) { v.start += v.span * fraction; return v.clamp(); },
    xOf: (step, width) => ((step - v.start) / v.span) * width,
    /** The step index under an x position of a drawing `width` wide; null outside the steps. */
    stepAt(x, width) { const s = Math.floor(v.start + (x / width) * v.span); return s >= 0 && s < total ? s : null; },
    get zoomed() { return v.span < total; },
  };
  return v;
}

/** The index of a step's first instant. */
export function instantOfStep(instants, step) {
  const i = instants.findIndex((n) => n.step === step);
  return i;
}

const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Paint for the screen: page roles, resolved by CSS. */
export const THEME_PAINT = { ink: "var(--role-ink)", muted: "var(--role-muted)", rule: "var(--role-rule)", accent: "var(--role-accent)", background: "var(--role-background)" };
/** Paint role -> the universal figure token it reads (themes/okabe-ito/figures.scss, published on :root by custom.scss). */
export const FIG_TOKENS = { ink: "--fig-ink", muted: "--fig-muted", rule: "--fig-rule", accent: "--fig-high", background: "--fig-background" };

/**
 * Export paint from the page's figure tokens. `read(name)` returns a token's value (the pane reads computed style).
 * A standalone SVG file cannot hold var(), so the values are resolved here; an unset token is an error, not black.
 */
export function paintFrom(read) {
  return Object.fromEntries(Object.entries(FIG_TOKENS).map(([key, name]) => {
    const value = String(read(name) ?? "").trim();
    if (!value) throw new Error(`figure token ${name} is not set`);
    return [key, value];
  }));
}

const LABEL_W = 110, LANE_H = 28, PAD = 4, TOP = 16;

/** The lanes and cursor as one SVG. `cursor` is a step index or null; `paint` gives the colours (theme variables on the page, or resolved values for a file). */
export function waveSvg(lanes, view, { cursor = null, width = 640, paint = THEME_PAINT, title = "Waveforms", labels = true } = {}) {
  const x0 = labels ? LABEL_W : 0, w = Math.max(20, width - x0), h = TOP + lanes.length * LANE_H + PAD;
  const X = (s) => x0 + view.xOf(s, w);
  const clipId = "wave-clip";
  let body = "";
  const first = Math.floor(view.start), last = Math.ceil(view.start + view.span);
  for (let s = first; s <= last; s++) body += `<line x1="${X(s)}" x2="${X(s)}" y1="${TOP}" y2="${h - PAD}" stroke="${paint.rule}" stroke-width="0.5"/>`;
  lanes.forEach((lane, k) => {
    const top = TOP + k * LANE_H + 4, bot = top + LANE_H - 8, mid = (top + bot) / 2;
    if (labels) body += `<text x="${x0 - 6}" y="${mid + 4}" text-anchor="end" font-size="11" fill="${paint.ink}">${xml(lane.label)}</text>`;
    let g = "";
    lane.segments.forEach((seg, i) => {
      const a = X(seg.from), b = X(seg.to);
      if (b < x0 || a > x0 + w) return;
      if (lane.kind === "bit") {
        const y = seg.level === "1" ? top : seg.level === "0" ? bot : mid;
        const prev = lane.segments[i - 1];
        if (prev) { const py = prev.level === "1" ? top : prev.level === "0" ? bot : mid; if (py !== y) g += `<line x1="${a}" x2="${a}" y1="${py}" y2="${y}" stroke="${paint.ink}" stroke-width="1.5"/>`; }
        const dash = seg.level === "X" ? ` stroke-dasharray="3 2"` : seg.level === "Z" ? ` stroke-dasharray="1 3"` : "";
        g += `<line x1="${a}" x2="${b}" y1="${y}" y2="${y}" stroke="${paint.ink}" stroke-width="1.5"${dash}/>`;
        if (seg.level === "X" || seg.level === "Z") g += `<text x="${(a + b) / 2}" y="${mid - 6}" text-anchor="middle" font-size="9" fill="${paint.ink}">${seg.level}</text>`;
      } else {
        const d = Math.min(4, (b - a) / 3), dash = seg.level === "value" ? "" : ` stroke-dasharray="3 2"`;
        g += `<path d="M${a + d} ${top} H${b - d} L${b} ${mid} L${b - d} ${bot} H${a + d} L${a} ${mid} Z" fill="none" stroke="${paint.ink}" stroke-width="1.2"${dash}/>`;
        g += `<text x="${(a + b) / 2}" y="${mid + 4}" text-anchor="middle" font-size="10" fill="${paint.ink}">${xml(seg.level === "value" ? seg.text : seg.level === "Z" ? "Z" : seg.text)}</text>`;
      }
    });
    body += `<g clip-path="url(#${clipId})">${g}</g>`;
  });
  if (Number.isInteger(cursor) && cursor >= 0) {
    const a = X(cursor), b = X(cursor + 1);
    body += `<rect x="${a}" y="${TOP}" width="${Math.max(1, b - a)}" height="${h - TOP - PAD}" fill="${paint.accent}" opacity="0.15" data-wave="cursor"/>`;
    body += `<line x1="${a}" x2="${a}" y1="${TOP - 4}" y2="${h - PAD}" stroke="${paint.accent}" stroke-width="1.5"/>`;
  }
  const desc = lanes.map((l) => `${l.label}: ${l.segments.map((s) => s.text).join(" ")}`).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}" role="img" aria-labelledby="wt wd" font-family="'Fira Mono', ui-monospace, monospace">` +
    `<title id="wt">${xml(title)}</title><desc id="wd">${xml(desc)}</desc><defs><clipPath id="${clipId}"><rect x="${x0}" y="0" width="${w}" height="${h}"/></clipPath></defs>` +
    `<rect width="${width}" height="${h}" fill="${paint.background}"/>${body}</svg>\n`;
}
