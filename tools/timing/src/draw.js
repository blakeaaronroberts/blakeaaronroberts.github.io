// Our own timing-diagram drawing: WaveDrom's source format in, a vector SVG out. DOM-free.
//
// The size is a layout input, not a scale: the step width comes from the width and the lane height from the
// height, and every point is recomputed, so lines keep their weight and the shapes keep their slopes.
//
// WaveDrom features drawn:
// - wave characters: 0 1 (levels), h l (levels with sharp edges), u d (weak pull-up and pull-down, dashed),
//   z (high impedance), x (unknown, hatched), = and 2 (data), 3 to 9 (data in colours), p n (clocks), P N (clocks with
//   an arrow on the active edge), . (the step before continues), | (a gap mark; the step before continues);
// - per signal: name, wave, data (labels for the data steps), period, phase, node (letters that edges join);
//   and our own `delay` (a fine offset in steps), `group` (a flat way to write a group), `hidden` (no wave, the row and its arrow nodes stay) and `hideName`;
// - groups (an array whose first item is the group's name) and spacers ({});
// - head and foot: text, tick (numbered step edges), tock (numbered step middles), every (number every Nth);
// - edge: arrows between nodes, straight (-), curved (~) or square (-| |- -|-), with < and > heads and a label;
// - config.hscale (step width in the natural size); our config.slant (how far an edge leans, in px; 0 is square, 5 is WaveDrom's);
// - our optional config.tickSize and config.dataSize (px) and config.grid (a line at each tick) and config.tickAbove (step numbers on those lines).

import { figureRole } from "../../shared/src/roles.js";   // colours are roles (R1.5): the theme's --fig-* properties
import { drawnSteps, subCycleOf } from "./model.js";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n2 = (v) => String(Math.round(v * 100) / 100);
const n4 = (v) => String(Math.round(v * 10000) / 10000);
const r2 = (v) => Math.round(v * 100) / 100;
const FONT = 12, FAMILY = "'STIX Two Text', 'Times New Roman', serif";
const GROUP_W = 18;

/** The lanes of a source, in order: groups flattened (each lane carries its group path), spacers kept. */
export function lanesOf(value) {
  const out = [];
  const lane = (x, path) => {
    const data = Array.isArray(x.data) ? x.data.map(String) : typeof x.data === "string" ? x.data.split(/\s+/).filter(Boolean) : [];
    const groups = typeof x.group === "string" && x.group.trim() ? [...path, x.group.trim()] : path;
    const period = Math.max(0.25, Number(x.period) || 1), sub = subCycleOf(x.wave, period), ok = sub && !sub.unsupported;   // TM3: <...> drawn as period 0.5
    out.push({
      name: typeof x.name === "string" ? x.name : "", wave: ok ? sub.wave : typeof x.wave === "string" ? x.wave : "", data, sub: !!sub,
      phase: Number(x.phase) || 0, delay: Number(x.delay) || 0, period: ok ? sub.period : period,
      node: typeof x.node === "string" ? x.node : "", groups, spacer: !x.name && !x.wave,
      hidden: x.hidden === true, hideName: x.hideName === true,   // our own keys: do not draw the wave, do not draw the name (the row stays)
    });
  };
  const walk = (x, path) => {
    if (Array.isArray(x)) {
      const named = typeof x[0] === "string";
      const p = named ? [...path, x[0]] : path;
      for (const y of named ? x.slice(1) : x) walk(y, p);
    } else if (x && typeof x === "object") lane(x, path);
  };
  for (const x of Array.isArray(value?.signal) ? value.signal : []) walk(x, []);
  return out;
}

/** Each step's state: {c, isNew, gap}; "." and "|" repeat the character before ("|" also marks a gap). */
export function stepsOf(wave) {
  const out = []; let prev = null;
  for (const ch of wave) {
    if ((ch === "." || ch === "|") && prev) out.push({ c: prev, isNew: false, gap: ch === "|" });
    else { prev = ch === "." || ch === "|" ? "x" : ch; out.push({ c: prev, isNew: true, gap: false }); }
  }
  return out;
}

const LEVEL = { 0: "lo", l: "lo", d: "lo", 1: "hi", h: "hi", u: "hi", z: "mid" };
const SHARP = new Set(["h", "l"]), WEAK = new Set(["u", "d"]);
const BOX = /^[=2-9x]$/;
const isHexColour = (value) => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);

// Plain-vector helpers (F28). The export holds only paths, lines, rects and text: no <pattern>, <clipPath>, <filter> or <mask>,
// which PowerPoint turns into bitmaps or drops. Geometry is clipped here in code instead.
const HATCH_STEP = 6 * Math.SQRT2;   // the old pattern: 6 units between lines, turned 45 degrees (lines on x + y = k * HATCH_STEP)

/** `fg` at opacity `alpha` over `paper`, as a solid colour. */
function mixOver(fg, paper, alpha) {
  const ch = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(ch(fg, i) * alpha + ch(paper, i) * (1 - alpha)).toString(16).padStart(2, "0")).join("");
}

/** A polygon clipped to xmin <= x <= xmax (Sutherland-Hodgman, two half-planes). */
function clipPolygon(pts, xmin, xmax) {
  const half = (poly, inside, cut) => {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], pin = inside(p), qin = inside(q);
      if (pin) out.push(p);
      if (pin !== qin) out.push(cut(p, q));
    });
    return out;
  };
  const at = (x) => (p, q) => [x, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])];
  return half(half(pts, (p) => p[0] >= xmin, at(xmin)), (p) => p[0] <= xmax, at(xmax));
}

/** A polyline clipped to xmin <= x <= xmax, as separate runs of points. */
function clipPolyline(pts, xmin, xmax) {
  const runs = [];
  let run = null;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[i + 1];
    if (!q) { if (i === 0 && p[0] >= xmin && p[0] <= xmax) runs.push([p]); break; }
    const dx = q[0] - p[0];
    let t0 = 0, t1 = 1;
    if (dx === 0) { if (p[0] < xmin || p[0] > xmax) { run = null; continue; } }
    else {
      const a = (xmin - p[0]) / dx, b = (xmax - p[0]) / dx;
      t0 = Math.max(0, Math.min(a, b)); t1 = Math.min(1, Math.max(a, b));
      if (t0 > t1) { run = null; continue; }
    }
    const s = [p[0] + dx * t0, p[1] + (q[1] - p[1]) * t0], e = [p[0] + dx * t1, p[1] + (q[1] - p[1]) * t1];
    if (!run || t0 > 0) { run = [s]; runs.push(run); }
    run.push(e);
    if (t1 < 1) run = null;
  }
  return runs;
}

/** The 45 degree hatch lines (x + y = k * HATCH_STEP) inside a convex polygon, as [from, to] pairs, upper right to lower left. */
function hatchSegments(poly) {
  const sums = poly.map((p) => p[0] + p[1]), out = [];
  for (let k = Math.ceil(Math.min(...sums) / HATCH_STEP); k * HATCH_STEP <= Math.max(...sums); k++) {
    const c = k * HATCH_STEP, hits = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], fa = a[0] + a[1] - c, fb = b[0] + b[1] - c;
      if (fa === fb) return;
      if ((fa <= 0 && fb >= 0) || (fa >= 0 && fb <= 0)) { const t = fa / (fa - fb); hits.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    });
    if (hits.length < 2) continue;
    hits.sort((p, q) => q[0] - p[0]);
    const from = hits[0], to = hits[hits.length - 1];
    if (Math.hypot(from[0] - to[0], from[1] - to[1]) > 0.5) out.push([from, to]);
  }
  return out;
}

const groupDepth = (lanes) => Math.max(0, ...lanes.map((l) => l.groups.length));
const labelWidth = (lanes, nameTypeset = null, fontSize = FONT) => Math.ceil(Math.max(0, ...lanes.filter((l) => !l.hideName).map((l) => {
  const parsed = nameTypeset?.get(l.name);
  return parsed?.ok ? parsed.width * fontSize : l.name.length * fontSize * 0.6;
}))) + 8 + groupDepth(lanes) * GROUP_W;
const stepCount = (lanes) => Math.max(1, ...lanes.map((l) => drawnSteps(l.wave.length, l.period)));   // the same count as model.stepCount
const textOf = (t) => (typeof t === "string" ? t : Array.isArray(t) ? t.filter((x) => typeof x === "string" || Array.isArray(x)).map(textOf).join(" ") : "");
const bandHeight = (b, fontSize = FONT, tickSize = fontSize * 10 / FONT) => (b && textOf(b.text) ? (b.textSize ?? fontSize) * 1.5 : 0) + (b && (b.tick !== undefined || b.tock !== undefined) ? tickSize * 1.4 : 0);
const tickSizeIn = (value, fontSize) => Number(value?.config?.tickSize) || 18;
const dataSizeIn = (value, fontSize) => Number(value?.config?.dataSize) || 24;
const headSizeIn = (value) => Number(value?.config?.headSize) || 48;
const footSizeIn = (value) => Number(value?.config?.footSize) || 18;
const colourIn = (value, key, ink) => { const c = value?.config?.textColours?.[key]; return typeof c === "string" && /^#[\da-f]{6}$/i.test(c) ? c : ink; };
const bandOf = (value, which) => value?.[which] ? { ...value[which], textSize: which === "head" ? headSizeIn(value) : footSizeIn(value) } : value?.[which];

const textLayout = (value, lanes, { nameTypeset, edgeLabelTypeset, showNames, fontSize, signalNameSize, arrowLabelSize, fitText }) => {
  const normalLabelW = showNames ? labelWidth(lanes, nameTypeset, signalNameSize) : groupDepth(lanes) * GROUP_W;
  if (!fitText) return { labelW: normalLabelW, right: 10, plotMin: 4 * stepCount(lanes), topExtra: 0, laneMin: 12 };
  const arrowWidth = Math.max(0, ...(Array.isArray(value?.edge) ? value.edge : []).map((raw) => {
    const label = parseEdge(raw)?.label ?? "", parsed = edgeLabelTypeset?.get(label);
    return parsed?.ok ? parsed.width * arrowLabelSize : label.length * arrowLabelSize * 0.7;
  }));
  const tickSize = tickSizeIn(value, fontSize), dataSize = dataSizeIn(value, fontSize);
  let tickPlot = 0;   // numbered ticks never run into each other
  const tickWidth = Math.max(0, ...[value?.head, value?.foot].flatMap((band) => ["tick", "tock"].map((key) => {
    const v = band?.[key];
    if (v === undefined) return 0;
    const labels = typeof v === "string" && /\s/.test(v.trim()) ? v.trim().split(/\s+/) : [String(Number(v) || 0), String((Number(v) || 0) + stepCount(lanes))];
    const widest = Math.max(...labels.map((label) => label.length)) * tickSize * 0.7;
    tickPlot = Math.max(tickPlot, ((widest + 4) * stepCount(lanes)) / Math.max(1, Number(band.every) || 1));
    return widest;
  })));
  const sidePad = Math.max(arrowWidth, tickWidth) / 2 + 4;
  const titleWidth = Math.max(textOf(value?.head?.text).length * headSizeIn(value), textOf(value?.foot?.text).length * footSizeIn(value)) * 0.7;
  const dataWidth = Math.max(0, ...lanes.flatMap((lane) => lane.data.map((label) => label.length * dataSize * 0.7)));
  return {
    labelW: Math.max(normalLabelW, sidePad - 12),
    right: Math.max(10, sidePad),
    plotMin: Math.max(4 * stepCount(lanes), tickPlot, titleWidth + 4, (dataWidth + 4) * stepCount(lanes)),
    topExtra: Math.max(0, arrowLabelSize - 10),
    laneMin: Math.max(12, fontSize * 1.3, showNames ? signalNameSize * 1.3 : 0, arrowLabelSize * 1.3, dataSize * 1.9),
  };
};

/** The size a source gets by default: 40 px a step (times hscale), 30 px a lane, plus the head and foot. */
export function naturalSize(value, hscale = Number(value?.config?.hscale) || 1, { nameTypeset = null, edgeLabelTypeset = nameTypeset, showNames = true, fontSize = FONT, signalNameSize = fontSize, arrowLabelSize = fontSize * 10 / FONT, fitText = false } = {}) {
  const lanes = lanesOf(value);
  const baseLabelW = showNames ? labelWidth(lanes, nameTypeset) : groupDepth(lanes) * GROUP_W;
  const tickSize = tickSizeIn(value, fontSize), ticks = tickSize;
  const base = { w: Math.round(baseLabelW + 12 + stepCount(lanes) * 40 * hscale + 10), h: Math.max(1, lanes.length) * 30 + 10 + bandHeight(value?.head, FONT, ticks) + bandHeight(value?.foot, FONT, ticks) };
  if (!fitText || Math.max(fontSize, signalNameSize, arrowLabelSize, tickSize, dataSizeIn(value, fontSize), value?.head ? headSizeIn(value) : 0, value?.foot ? footSizeIn(value) : 0) <= 24) return base;
  const t = textLayout(value, lanes, { nameTypeset, edgeLabelTypeset, showNames, fontSize, signalNameSize, arrowLabelSize, fitText });
  return {
    w: Math.ceil(Math.max(base.w, t.labelW + 12 + Math.max(t.plotMin, stepCount(lanes) * 40 * hscale) + t.right)),
    h: Math.ceil(Math.max(base.h, 10 + t.topExtra + bandHeight(bandOf(value, "head"), fontSize, tickSize) + bandHeight(bandOf(value, "foot"), fontSize, tickSize) + Math.max(1, lanes.length) * t.laneMin)),
  };
}

/** Parse one edge string: "a->b label". Returns {from, to, op, label} or null. */
export function parseEdge(s) {
  const m = /^\s*([^\s<>\-~|])([<>\-~|]+)([^\s<>\-~|])\s*(.*)$/.exec(String(s ?? ""));
  return m ? { from: m[1], op: m[2], to: m[3], label: m[4] } : null;
}

/**
 * The SVG for a source at width x height px. Options include ink, accent (the step marker), marker (a step index or null),
 * levelColour (lines coloured by level, like the schematic nets), dataFills (theme fills for data 3 to 9), levelFills
 * (theme backgrounds for X and Z), signalLineColour, edge-line and arrowhead styles, nameTypeset and edgeLabelTypeset
 * (outlined TeX), independent signalNameSize and arrowLabelSize, fitText (reserve room for large text),
 * paper (behind edge labels; none if not given), 
 * idPrefix (isolate SVG definitions when embedding several diagrams), and scale (the size of the whole image: the
 * SVG's width and height are multiplied by it; the layout and the geometry are not).
 * A source's config.dataColours can override the seven data fills.
 * Returns {svg, natural, geometry: {x0, stepW, laneH, steps, top, ...}}. For hit testing (E3.1) the geometry also has
 * plotEnd, lanesTop, lanesBottom, slope, lanes (per lane: top, bottom, yh, yl, ym, w, xs = each step's x after
 * period, phase and delay, slope, wave, data, node, spacer, hidden), nodes (letter to [x, y]) and edges (index, from, to,
 * op, type, points, label box). Coordinates are rounded to 0.01 px; the SVG does not change.
 */
export function drawTiming(value, { width, height, ink = figureRole("ink") ?? "currentColor", accent = figureRole("accent") ?? "currentColor", marker = null, levelColour = null, dataFills = [], levelFills = {}, signalLineColour = ink, paper = null, fontSize = FONT, signalNameSize = fontSize, arrowLabelSize = fontSize * 10 / FONT, fitText = false, lineWidth = 1.6, edgeLineWidth = lineWidth / 1.6, edgeLineColour = null, arrowHeadSize = 6, arrowHeadMax = 16, arrowHeadColour = null, edgeStyles = value?.config?.edgeStyles ?? {}, nameTypeset = null, edgeLabelTypeset = nameTypeset, showNames = true, idPrefix = "", scale = 1 } = {}) {
  if (typeof idPrefix !== "string" || !/^[A-Za-z0-9_-]*$/.test(idPrefix)) throw new Error("invalid timing diagram ID prefix");
  const lanes = lanesOf(value);
  const textOptions = { nameTypeset, edgeLabelTypeset, showNames, fontSize, signalNameSize, arrowLabelSize, fitText };
  const nat = naturalSize(value, Number(value?.config?.hscale) || 1, textOptions);
  const t = textLayout(value, lanes, textOptions);
  const tickSize = tickSizeIn(value, fontSize), dataSize = dataSizeIn(value, fontSize), numH = tickSize * 1.4;
  const headH = bandHeight(bandOf(value, "head"), fontSize, tickSize), footH = bandHeight(bandOf(value, "foot"), fontSize, tickSize);
  const W = Math.max(100, width ?? nat.w, fitText ? t.labelW + 12 + t.plotMin + t.right : 0);
  const H = Math.max(40, height ?? nat.h, fitText ? 10 + t.topExtra + headH + footH + Math.max(1, lanes.length) * t.laneMin : 0);
  const labelW = t.labelW, x0 = labelW + 12, gw = groupDepth(lanes) * GROUP_W;
  // A fill at `alpha` over the paper colour as one solid colour (PowerPoint handles that better than translucency); without a paper colour it stays translucent.
  const fillOf = (colour, alpha) => isHexColour(colour) && isHexColour(paper) ? `fill="${mixOver(colour, paper, alpha)}"` : `fill="${colour}" fill-opacity="${alpha}"`;
  const steps = stepCount(lanes);
  const stepW = Math.max(4, (W - x0 - t.right) / steps);
  // The plot area: waves are cut exactly at the end of the last step and at x0, the 0 tick, in code (no clipPath in the export).
  const clipX0 = x0, clipX1 = x0 + steps * stepW;
  const inPlot = (x) => x >= clipX0 - 0.01 && x <= clipX1 + 0.01;
  const top0 = 5 + headH + t.topExtra;
  const laneH = Math.max(12, (H - 10 - t.topExtra - headH - footH) / Math.max(1, lanes.length));
  const cfgSlant = value?.config?.slant, slant = cfgSlant === undefined ? 5 : Math.min(12, Math.max(0, Number(cfgSlant) || 0));   // config.slant: 0 is square edges, 5 is WaveDrom's look
  const baseSlope = Math.min(slant, stepW * 0.15), lw = lineWidth, small = fontSize * 10 / FONT;
  const edgeWidth = Math.max(0.25, Math.min(4, Number(value?.config?.edgeLineWidth) || Number(edgeLineWidth) || lw / 1.6));
  const defaultEdgeColour = isHexColour(value?.config?.edgeLineColour) ? value.config.edgeLineColour : edgeLineColour ?? ink;
  const defaultHeadColour = isHexColour(value?.config?.arrowHeadColour) ? value.config.arrowHeadColour : arrowHeadColour ?? ink;
  const signalColour = isHexColour(signalLineColour) ? signalLineColour : ink;
  const headSize = Math.max(2, Math.min(arrowHeadMax, Number(value?.config?.arrowHeadSize) || Number(arrowHeadSize) || 6));
  const stroke = `fill="none" stroke="${signalColour}" stroke-width="${n2(lw)}" stroke-linecap="round" stroke-linejoin="round"`;
  const out = [], nodes = new Map();
  const text = (x, y, s, anchor = "middle", size = fontSize, extra = "", fill = ink) => `<text x="${n2(x)}" y="${n2(y)}" text-anchor="${anchor}" font-size="${n2(size)}" font-family="${FAMILY}" fill="${fill}"${extra}>${esc(s)}</text>`;
  const mathText = (x, y, parsed, anchor = "end", size = fontSize, className = "td-name-math", ariaLabel = "typeset label", fill = ink) => {
    const width = parsed.width * size, left = anchor === "end" ? x - width : anchor === "middle" ? x - width / 2 : x;
    const nodesSvg = (nodes) => nodes.map((node) => `<${node.tag}${node.attrs.map(([k, v]) => ` ${k}="${esc(v)}"`).join("")}>${nodesSvg(node.children)}</${node.tag}>`).join("");
    return `<g class="${className}" aria-label="${esc(ariaLabel)}" color="${fill}" transform="translate(${n2(left)} ${n2(y)}) scale(${n4(size / 1000)}) translate(${n2(-parsed.left * 1000)} 0)">${nodesSvg(parsed.nodes)}</g>`;
  };

  // Head and foot: text, then numbered step edges (tick) or step middles (tock), every Nth. config.tickAbove puts the
  // step numbers on the lines too; the numbers are outside the lanes, so no line crosses them.
  const above = value?.config?.tickAbove === true;
  const band = (b, yText, yNum, which) => {
    const titleSize = which === "head" ? headSizeIn(value) : footSizeIn(value), titleFill = colourIn(value, which, ink), tickFill = colourIn(value, "tick", ink);
    if (!b) return;
    if (textOf(b.text)) out.push(text(x0 + (steps * stepW) / 2, yText, textOf(b.text), "middle", titleSize, ' font-weight="bold"', titleFill));
    const every = Math.max(1, Number(b.every) || 1);
    const labels = (v, n) => (typeof v === "string" && /\s/.test(v.trim()) ? v.trim().split(/\s+/) : Array.from({ length: n }, (_, i) => String((Number(v) || 0) + i)));
    if (b.tick !== undefined) {
      const ls = labels(b.tick, steps + 1);
      for (let i = 0; i <= steps; i += every) {
        out.push(text(x0 + i * stepW, yNum, ls[i] ?? "", "middle", tickSize, "", tickFill));
        out.push(`<line x1="${n2(x0 + i * stepW)}" y1="${n2(top0)}" x2="${n2(x0 + i * stepW)}" y2="${n2(top0 + lanes.length * laneH)}" stroke="${ink}" stroke-opacity="0.18" stroke-width="${n2(lw * 0.5 * tickSize / 10)}" stroke-dasharray="${n2(tickSize / 5)} ${n2(tickSize * 0.3)}"/>`);
      }
    }
    if (b.tock !== undefined && !(above && b.tick !== undefined)) {   // above: on the lines, where tick numbers (if any) already are
      const n = above ? steps + 1 : steps, ls = labels(b.tock, n);
      for (let i = 0; i < n; i += every) out.push(text(x0 + (above ? i : i + 0.5) * stepW, yNum, ls[i] ?? "", "middle", tickSize, "", tickFill));
    }
  };
  // config.grid: a line at each tick, behind everything else.
  if (value?.config?.grid === true) for (let i = 0; i <= steps; i++) {
    out.push(`<line class="td-gridline" x1="${n2(x0 + i * stepW)}" y1="${n2(top0)}" x2="${n2(x0 + i * stepW)}" y2="${n2(top0 + lanes.length * laneH)}" stroke="${ink}" stroke-opacity="0.3" stroke-width="${n2(lw * 0.5)}"/>`);
  }
  if (value?.head) band(value.head, headSizeIn(value) * 1.5, 5 + (textOf(value.head.text) ? headSizeIn(value) * 1.5 : 0) + tickSize, "head");
  const lanesBottom = top0 + lanes.length * laneH;
  if (value?.foot) band(value.foot, lanesBottom + (value.foot.tick !== undefined || value.foot.tock !== undefined ? numH : 0) + footSizeIn(value) * 14 / FONT, lanesBottom + tickSize * 1.1, "foot");

  // Group brackets, outermost at the left, with the group's name turned up the bracket.
  for (let depth = 0; depth < groupDepth(lanes); depth++) {
    let i = 0;
    while (i < lanes.length) {
      const key = lanes[i].groups.slice(0, depth + 1).join("\u0001");
      if (lanes[i].groups.length <= depth) { i++; continue; }
      let j = i;
      while (j + 1 < lanes.length && lanes[j + 1].groups.slice(0, depth + 1).join("\u0001") === key) j++;
      const x = 14 + depth * GROUP_W, y1 = top0 + i * laneH + 3, y2 = top0 + (j + 1) * laneH - 3;
      out.push(`<path d="M ${n2(x + 4)} ${n2(y1)} L ${n2(x)} ${n2(y1)} L ${n2(x)} ${n2(y2)} L ${n2(x + 4)} ${n2(y2)}" fill="none" stroke="${ink}" stroke-width="${n2(lw / 1.6)}"/>`);
      out.push(text(x - 5, (y1 + y2) / 2, lanes[i].groups[depth], "middle", small, ` transform="rotate(-90 ${n2(x - 5)} ${n2((y1 + y2) / 2)})"`));
      i = j + 1;
    }
  }

  const geoLanes = [];   // E3.1: what the editing overlay hit-tests against, computed here once so it cannot drift from the drawing
  lanes.forEach((lane, li) => {
    const top = top0 + li * laneH, yh = top + laneH * 0.17, yl = top + laneH * 0.83, ym = (yh + yl) / 2;
    const bottom = top + laneH;
    const yOf = { hi: yh, lo: yl, mid: ym };
    {
      const w = stepW * lane.period;
      geoLanes.push({
        top: r2(top), bottom: r2(bottom), yh: r2(yh), yl: r2(yl), ym: r2(ym), w: r2(w), period: lane.period, phase: lane.phase, delay: lane.delay,
        xs: Array.from({ length: lane.wave.length + 1 }, (_, i) => r2(x0 + (i - lane.phase + lane.delay) * w)),
        slope: r2(Math.min(baseSlope, w / 4)),
        name: lane.name, wave: lane.wave, data: lane.data, node: lane.node, spacer: lane.spacer, hidden: lane.hidden,
      });
    }
    if (showNames && lane.name && !lane.hideName) {
      const parsed = nameTypeset?.get(lane.name);
      out.push(parsed?.ok ? mathText(labelW, ym + signalNameSize * 0.35, parsed, "end", signalNameSize, "td-name-math", "typeset label", colourIn(value, "name", ink)) : text(labelW, ym + signalNameSize * 0.35, lane.name, "end", signalNameSize, "", colourIn(value, "name", ink)));
    }
    if (lane.spacer) return;
    const base = stepsOf(lane.wave), w = stepW * lane.period;
    const slope = Math.min(baseSlope, w / 4);   // short periods: edges stay in order
    const xAt = (i) => x0 + (i - lane.phase + lane.delay) * w;   // phase shifts left, delay (fine, in steps) shifts right
    // Always edge to edge (F29): the wave is extended by whole steps, in the same way as its ends, until it covers the plot.
    // Before the first step it repeats the first value (delay), after the last it repeats the last (phase), and one step
    // always runs past the edge so the cut at the edge is straight. A clock's arrow letters (P, N) become plain p, n there.
    const plain = (c) => (c === "P" ? "p" : c === "N" ? "n" : c);
    const nb = base.length && xAt(0) > x0 + 1e-6 ? Math.ceil((xAt(0) - x0) / w - 1e-6) : 0;
    const na = base.length ? Math.ceil((clipX1 - xAt(base.length)) / w - 1e-6) + 1 : 0;
    const S = (i) => {   // the step at original index i, which may be before the first or after the last
      if (!base.length) return undefined;
      if (i < 0) return i >= -nb ? { c: plain(base[0].c), isNew: i === -nb, gap: false } : undefined;
      if (i >= base.length) return i - base.length < Math.max(na, 1) ? { c: plain(base.at(-1).c), isNew: false, gap: false } : undefined;
      return i === 0 && nb ? { ...base[0], isNew: false } : base[i];
    };
    // TM1, one rule for every change: edges all lean the same way (the lean is for a whole swing, so half of it to or
    // from Z) and start at the step's tick line (so they are centred half a lean after it).
    // A bar is two rails (high and low); a clock step begins at its first level.
    const stateAt = (i) => { const c = S(i)?.c ?? ""; return LEVEL[c] ?? (/^[pP]$/.test(c) ? "hi" : /^[nN]$/.test(c) ? "lo" : BOX.test(c) ? "box" : null); };
    const leanAt = (i) => { const c = S(i)?.c; return SHARP.has(c) ? 0 : WEAK.has(c) ? slope * 2 : slope; };
    const centreAt = (i) => xAt(i) + leanAt(i) / 2;   // an edge starts at the tick line
    const halfAt = (i, from, to) => (leanAt(i) * Math.abs(yOf[to] - yOf[from])) / (2 * (yl - yh));
    // How far each side of the centre a change between a bar and a level reaches.
    const barReach = (i, level) => leanAt(i) / (level === "mid" ? 4 : 2);
    for (let i = 0; i < lane.node.length; i++) {
      const ch = lane.node[i];
      if (ch !== "." && ch !== " " && !nodes.has(ch)) {
        const from = i > 0 ? yOf[stateAt(i - 1)] : undefined, to = S(i)?.isNew || /^[pPnN]$/.test(S(i)?.c ?? "") ? yOf[stateAt(i)] : undefined;
        const nodeY = from !== undefined && to !== undefined && from !== to ? (from + to) / 2 : ym;   // on the edge itself
        nodes.set(ch, [i > 0 && (S(i)?.isNew || /^[pn]$/i.test(S(i)?.c)) ? centreAt(i) : xAt(i), nodeY]);
      }
    }
    if (lane.hidden) return;   // the wave is not drawn; the row, its name and every node above stay where they are
    // Where the level `k` of step i stops: where the change into the next step begins.
    const levelEnd = (i, k, xr) => {
      const n = stateAt(i + 1);
      if (n === null) return xr;
      if (n === "box") return centreAt(i + 1) - barReach(i + 1, k);
      return yOf[n] === yOf[k] ? xr : centreAt(i + 1) - halfAt(i + 1, k, n);
    };
    const d = [];
    let level = null, run = null, di = 0, prevBox = false;
    let cur = null, dashed = false, last = [0, 0];   // the colour and dash of the path being built
    const line = (x, y) => { last = [x, y]; d.push([x, y]); };
    const endPath = () => {
      const runs = clipPolyline(d, clipX0, clipX1).filter((r) => r.length > 1 || d.length === 1);
      if (runs.length) out.push(`<path d="${runs.map((r) => r.map((p, i) => `${i ? "L" : "M"} ${n2(p[0])} ${n2(p[1])}`).join(" ")).join(" ")}" ${cur ? stroke.replace(`stroke="${signalColour}"`, `stroke="${cur}"`) : stroke}${dashed ? ` stroke-dasharray="${n2(lw * 2)} ${n2(lw * 2)}"` : ""}/>`);
      d.length = 0;
    };
    const paint = (k, weak = false) => {   // start a new path when the colour (levelColour option) or the dash (u, d) changes
      const c = levelColour && k ? levelColour({ lo: "0", hi: "1", mid: "Z" }[k]) ?? null : null;
      if (c === cur && weak === dashed) return;
      const p = last, had = d.length;
      endPath(); cur = c; dashed = weak;
      if (had) line(p[0], p[1]);
    };
    const flush = () => {
      if (!run) return;
      const xr = xAt(run.to), hatch = run.c === "x", start = Math.max(x0, xAt(run.from));
      // The start: from a 0 or 1 one edge runs the full height; from Z or another bar the two edges open from mid level.
      // A bar that began before the plot (delay or phase fills the edge) is cut square at the left edge, with no start shape.
      const cutLeft = run.from < 0 || xAt(run.from) < x0 - 1e-6;
      const c = centreAt(run.from), lean = leanAt(run.from), e = run.entry;
      let left;   // the top edge's start, then round the left end to the bottom edge's start
      if (cutLeft) left = [[x0, yh], [x0, yl]];
      else if (e === "lo") left = [[c + lean / 2, yh], [c - lean / 2, yl]];
      else if (e === "hi") left = [[c - lean / 2, yh], [c + lean / 2, yl]];
      else {
        const point = e === "mid" ? c - lean / 4 : e === "box" ? c : start;
        left = [[point + lean / 2, yh], [point + lean / 2, yl], [point, ym]];
      }
      // The end (F28): before a 0 the top edge runs down to the low level and the bottom edge stays on it; before a 1 the
      // bottom edge runs up to the high level and the top edge stays on it. Before Z or another bar they close at mid level.
      const next = stateAt(run.to), cr = centreAt(run.to), s = leanAt(run.to);
      const end = next === "lo" ? [[cr - s / 2, yh], [cr + s / 2, yl]]
        : next === "hi" ? [[cr + s / 2, yh], [cr - s / 2, yl]]
        : next === "mid" ? [[cr - s / 4, yh], [cr + s / 4, ym], [cr - s / 4, yl]]
        : [[cr - s / 2, yh], [cr, ym], [cr - s / 2, yl]];
      const pts = clipPolygon([left[0], ...end, ...left.slice(1)], clipX0, clipX1);
      const colourIndex = /[3-9]/.test(run.c) ? +run.c - 3 : -1;
      const colour = colourIndex >= 0
        ? (isHexColour(value?.config?.dataColours?.[colourIndex]) ? value.config.dataColours[colourIndex] : dataFills[colourIndex])
        : null;
      if (pts.length >= 3) {
        const shape = `M ${pts.map((p) => `${n2(p[0])} ${n2(p[1])}`).join(" L ")} Z`;
        const outline = `stroke="${signalColour}" stroke-width="${lw}" stroke-linejoin="round"`;
        if (hatch) {
          // X: an optional tint, then the hatch as plain 45 degree line segments in one stroke-only path, then the outline.
          if (isHexColour(levelFills.unknown)) out.push(`<path d="${shape}" ${fillOf(levelFills.unknown, 0.35)}/>`);
          const lines = hatchSegments(pts);
          if (lines.length) out.push(`<path d="${lines.map(([a, b]) => `M ${n2(a[0])} ${n2(a[1])} L ${n2(b[0])} ${n2(b[1])}`).join(" ")}" fill="none" stroke="${signalColour}" stroke-width="${n2(lw / 1.6)}"/>`);
          out.push(`<path d="${shape}" fill="none" ${outline}/>`);
        } else {
          out.push(`<path d="${shape}" ${fillOf(colour ?? signalColour, colour ? 0.35 : 0.08)} ${outline}/>`);
        }
      }
      if (!hatch && run.label) out.push(text((start + xr) / 2 + slope / 2, ym + dataSize * 0.35, run.label, "middle", dataSize, "", colourIn(value, "data", ink)));
      run = null;
    };
    const gapMark = (x) => inPlot(x - 3) && inPlot(x + 5) && out.push(`<path d="M ${n2(x - 3)} ${n2(yl + 2)} L ${n2(x + 1)} ${n2(yh - 2)} M ${n2(x + 1)} ${n2(yl + 2)} L ${n2(x + 5)} ${n2(yh - 2)}" fill="none" stroke="${ink}" stroke-width="${n2(lw / 1.6)}"/>`);
    const arrow = (x, y, up) => inPlot(x - 3.5) && inPlot(x + 3.5) && out.push(`<path d="M ${n2(x - 3.5)} ${n2(y + (up ? 4 : -4))} L ${n2(x)} ${n2(y)} L ${n2(x + 3.5)} ${n2(y + (up ? 4 : -4))} Z" fill="${ink}"/>`);
    for (let i = -nb; S(i); i++) {
      const { c, isNew, gap } = S(i), xl = xAt(i), xr = xAt(i + 1);
      if (xl > clipX1 + 1e-6) break;   // a step that starts past the edge cannot show
      if (gap) gapMark(xl);
      if (xr <= x0) continue;
      const wasBox = prevBox; prevBox = BOX.test(c);
      const a = Math.max(xl, x0);
      // Where a level begins: after a bar, where the bar's edge arrives; otherwise at the step edge.
      const begin = (k) => (wasBox ? centreAt(i) + barReach(i, k) : a);
      // The Z tint: one shape for a whole run of Z, between the changes at its two ends.
      if (c === "z" && isHexColour(levelFills.floating) && (isNew || S(i - 1)?.c !== "z" || xl <= x0)) {
        let j = i;
        while (S(j + 1)?.c === "z" && xAt(j + 1) <= clipX1) j++;
        const from = !wasBox && level && level !== "mid" ? centreAt(i) + halfAt(i, level, "mid") : begin("mid");
        const to = levelEnd(j, "mid", xAt(j + 1)), t = Math.max(0, Math.min(slope / 2, (to - from) / 4));
        const zShape = clipPolygon([[from, ym], [from + t, yh], [to - t, yh], [to, ym], [to - t, yl], [from + t, yl]], clipX0, clipX1);
        if (zShape.length >= 3) out.push(`<path d="M ${zShape.map((p) => `${n2(p[0])} ${n2(p[1])}`).join(" L ")} Z" ${fillOf(levelFills.floating, 0.35)}/>`);
      }
      if (/^[pPnN]$/.test(c)) {
        flush();
        paint(null);
        const hi = c === "p" || c === "P", first = hi ? "hi" : "lo", y1 = yOf[first], y2 = hi ? yl : yh, mid = (xl + xr) / 2;
        const at = centreAt(i);
        const from = level ?? (hi ? "lo" : "hi");   // a clock that opens the wave begins with its edge
        if (wasBox) line(at + slope / 2, y1);
        else if (yOf[from] !== y1) { const h = halfAt(i, from, first); line(at - h, yOf[from]); line(at + h, y1); }
        else if (!d.length) line(a, y1);
        line(mid, y1); line(mid + slope, y2); line(levelEnd(i, hi ? "lo" : "hi", xr), y2);
        if (c === "P") arrow(xl + slope / 2, ym, true);
        if (c === "N") arrow(xl + slope / 2, ym, false);
        level = hi ? "lo" : "hi";
      } else if (LEVEL[c]) {
        flush();
        const k = LEVEL[c], y = yOf[k];
        if (isNew && level && yOf[level] !== y) {
          paint(level, dashed);
          const h = halfAt(i, level, k);
          line(centreAt(i) - h, yOf[level]); paint(k, WEAK.has(c)); line(centreAt(i) + h, y);
        }
        else { paint(k, WEAK.has(c)); if (isNew || !d.length) line(begin(k), y); }
        line(levelEnd(i, k, xr), y); level = k;
      } else if (BOX.test(c)) {
        if (isNew || !run) {
          flush();
          const entry = level ?? (wasBox ? "box" : null);
          if (level && d.length) endPath();
          cur = null; dashed = false;
          run = { from: i, to: i + 1, c, entry, label: c === "x" ? "" : lane.data[di++] ?? "" };
        } else run.to = i + 1;
        level = null;
      } else level = null;
    }
    flush();
    endPath();
  });

  // Edges between nodes: straight, curved or square, with heads and a label.
  const head = (p, q, colour) => {   // an arrowhead at p, pointing away from q
    const dx = p[0] - q[0], dy = p[1] - q[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, s = headSize;
    return `<path d="M ${n2(p[0])} ${n2(p[1])} L ${n2(p[0] - ux * s - uy * s * 0.45)} ${n2(p[1] - uy * s + ux * s * 0.45)} L ${n2(p[0] - ux * s + uy * s * 0.45)} ${n2(p[1] - uy * s - ux * s * 0.45)} Z" fill="${colour}"/>`;
  };
  const pendingLabels = [], geoEdges = [];
  for (const [edgeIndex, raw] of (Array.isArray(value?.edge) ? value.edge : []).entries()) {
    const e = parseEdge(raw), a = e && nodes.get(e.from), b = e && nodes.get(e.to);
    if (!a || !b) continue;
    if (!inPlot(a[0]) || !inPlot(b[0])) continue;   // an arrow never leaves the plot: a node cut off by the edge draws no arrow
    const op = e.op.replace(/[<>]/g, "");
    const type = op.includes("~") ? "curved" : op.includes("|") ? "square" : "straight";
    const style = edgeStyles?.[type] ?? {};
    const edgeColour = isHexColour(style.colour) ? style.colour : defaultEdgeColour;
    const headColour = isHexColour(style.headColour) ? style.headColour : isHexColour(style.colour) ? style.colour : defaultHeadColour;
    const dash = style.dotted === true ? ` stroke-dasharray="${n2(edgeWidth * 2)} ${n2(edgeWidth * 2)}"` : "";
    let dpath, mid, aDir = b, bDir = a;
    if (op.includes("~")) {
      const dx = Math.max(20, Math.abs(b[0] - a[0]) * 0.5);
      const c1 = [a[0] + dx, a[1]], c2 = [b[0] - dx, b[1]];
      dpath = `M ${n2(a[0])} ${n2(a[1])} C ${n2(c1[0])} ${n2(c1[1])} ${n2(c2[0])} ${n2(c2[1])} ${n2(b[0])} ${n2(b[1])}`;
      mid = [(a[0] + 3 * c1[0] + 3 * c2[0] + b[0]) / 8, (a[1] + 3 * c1[1] + 3 * c2[1] + b[1]) / 8];
      aDir = c1; bDir = c2;
    } else if (op === "-|-") {
      const mx = (a[0] + b[0]) / 2;
      dpath = `M ${n2(a[0])} ${n2(a[1])} L ${n2(mx)} ${n2(a[1])} L ${n2(mx)} ${n2(b[1])} L ${n2(b[0])} ${n2(b[1])}`;
      mid = [mx, (a[1] + b[1]) / 2]; aDir = [mx, a[1]]; bDir = [mx, b[1]];
    } else if (op === "-|") {
      dpath = `M ${n2(a[0])} ${n2(a[1])} L ${n2(b[0])} ${n2(a[1])} L ${n2(b[0])} ${n2(b[1])}`;
      mid = [b[0], (a[1] + b[1]) / 2]; aDir = [b[0], a[1]]; bDir = [b[0], a[1]];
    } else if (op === "|-") {
      dpath = `M ${n2(a[0])} ${n2(a[1])} L ${n2(a[0])} ${n2(b[1])} L ${n2(b[0])} ${n2(b[1])}`;
      mid = [a[0], (a[1] + b[1]) / 2]; aDir = [a[0], b[1]]; bDir = [a[0], b[1]];
    } else {
      dpath = `M ${n2(a[0])} ${n2(a[1])} L ${n2(b[0])} ${n2(b[1])}`;
      mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }
    out.push(`<path d="${dpath}" fill="none" stroke="${edgeColour}" stroke-width="${n2(edgeWidth)}"${dash}/>`);
    {   // E3.1: the arrow as a polyline for hit testing (a curve sampled at 17 points)
      let points;
      if (op.includes("~")) {
        const dx = Math.max(20, Math.abs(b[0] - a[0]) * 0.5), c1 = [a[0] + dx, a[1]], c2 = [b[0] - dx, b[1]];
        points = Array.from({ length: 17 }, (_, k) => { const t = k / 16, s = 1 - t; return [0, 1].map((j) => s * s * s * a[j] + 3 * s * s * t * c1[j] + 3 * s * t * t * c2[j] + t * t * t * b[j]); });
      } else if (op === "-|-") { const mx = (a[0] + b[0]) / 2; points = [a, [mx, a[1]], [mx, b[1]], b]; }
      else if (op === "-|") points = [a, [b[0], a[1]], b];
      else if (op === "|-") points = [a, [a[0], b[1]], b];
      else points = [a, b];
      geoEdges.push({ index: edgeIndex, from: e.from, to: e.to, op: e.op, type, points: points.map((p) => p.map(r2)), label: null });
    }
    if (e.op.endsWith(">")) out.push(head(b, bDir, headColour));
    if (e.op.startsWith("<")) out.push(head(a, aDir, headColour));
    if (e.label) {   // placed after all the arrows, nudged clear of the other labels
      const parsed = edgeLabelTypeset?.get(e.label);
      const tw = (parsed?.ok ? parsed.width * arrowLabelSize : e.label.length * arrowLabelSize * 0.55) + 4;
      pendingLabels.push({ e, parsed, mid, x: mid[0], y: mid[1] - 2.5 - arrowLabelSize / 2, w: tw, h: arrowLabelSize + 3, geo: geoEdges.at(-1) });
    }
  }
  // Labels never overlap (hotfix): overlapping labels push each other apart, each moving half the overlap, so every label stays as near as it can to where its arrow put it.
  const placed = spreadLabels(pendingLabels, { x0: 0, y0: 0, x1: W, y1: H });
  pendingLabels.forEach((l, i) => {
    const { e, parsed } = l, p = placed[i], mx = p.x, my = p.y + 2.5 + arrowLabelSize / 2;   // the label's base point, as `mid` was
    l.geo.label = { x: r2(p.x), y: r2(p.y), w: r2(p.w), h: r2(p.h) };
    if (paper) out.push(`<rect x="${n2(p.x - p.w / 2)}" y="${n2(p.y - p.h / 2)}" width="${n2(p.w)}" height="${n2(p.h)}" fill="${paper}"/>`);   // a small patch of the paper colour, so it reads over the lines
    out.push(parsed?.ok
      ? mathText(mx, my - 4, parsed, "middle", arrowLabelSize, "td-edge-label-math", e.label, colourIn(value, "arrow", ink))
      : text(mx, my - 4, e.label, "middle", arrowLabelSize, "", colourIn(value, "arrow", ink)));
  });

  if (marker !== null && marker >= 0 && marker < steps) {
    out.push(`<rect class="td-marker" x="${n2(x0 + marker * stepW)}" y="2" width="${n2(stepW)}" height="${n2(H - 4)}" rx="6" ry="6" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-width="${n2(lw * 0.75)}"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${n2(W * scale)}" height="${n2(H * scale)}" viewBox="0 0 ${n2(W)} ${n2(H)}">` +
    out.join("") + `</svg>`;
  return {
    svg, natural: nat,
    geometry: {
      x0, stepW, laneH, steps, top: top0, groupWidth: gw, width: W, height: H,
      // E3.1, for hit.js: where the plot ends, the lanes' band, the slope of a change, each lane's y and step x, arrows.
      labelW, plotEnd: r2(clipX1), lanesTop: r2(top0), lanesBottom: r2(lanesBottom), slope: r2(baseSlope),
      lanes: geoLanes, nodes: Object.fromEntries([...nodes].map(([k, p]) => [k, p.map(r2)])), edges: geoEdges,
    },
  };
}

/**
 * Push overlapping labels apart. Each is { x, y, w, h } (centre and size); returns new boxes in the same order. For every
 * overlapping pair the two move away from each other along the axis that needs the smaller move, each by half the overlap
 * (plus a small gap), so the difference is split; labels that do not overlap do not move. `bounds` keeps them on the canvas.
 */
export function spreadLabels(boxes, bounds = null, gap = 1) {
  const b = boxes.map((l) => ({ ...l }));
  for (let pass = 0; pass < 100; pass++) {
    let moved = false;
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i], q = b[j];
      const ox = (p.w + q.w) / 2 + gap - Math.abs(p.x - q.x), oy = (p.h + q.h) / 2 + gap - Math.abs(p.y - q.y);
      if (ox <= 0 || oy <= 0) continue;
      moved = true;
      if (oy <= ox) { const s = p.y <= q.y ? -1 : 1; p.y += (s * oy) / 2; q.y -= (s * oy) / 2; }
      else { const s = p.x <= q.x ? -1 : 1; p.x += (s * ox) / 2; q.x -= (s * ox) / 2; }
    }
    if (bounds) for (const l of b) { l.x = Math.min(Math.max(l.x, bounds.x0 + l.w / 2), bounds.x1 - l.w / 2); l.y = Math.min(Math.max(l.y, bounds.y0 + l.h / 2), bounds.y1 - l.h / 2); }
    if (!moved) break;
  }
  return b;
}
