// Slide layout geometry (M2.1): the slide formats, the 73 layouts, dividers, the content area and `layoutThumb`. No DOM.
// Moved unchanged from figure-editor/src/slide.js so the Slides page and the Workbench read one set of layouts.
// tools/shared imports nothing outside itself, so the two constants it needs (the 0.5 cm module and `fmt`) are
// repeated here; tools/shared/test/slide-layout.test.js checks they equal the Schematic Editor's.
//
// A slide has a size (16:9 or 4:3, PowerPoint's own), a header and a footer band, and regions in the content area
// between them, on the module grid (0.5 cm), in modules from the slide's top-left corner.

export const MODULE_CM = 0.5;

/** Slide sizes in cm: PowerPoint's own 13.333 x 7.5 in (16:9) and 10 x 7.5 in (4:3). */
export const FORMATS = {
  "16:9": { widthCm: 33.867, heightCm: 19.05, name: "16:9 (33.87 x 19.05 cm)" },
  "4:3": { widthCm: 25.4, heightCm: 19.05, name: "4:3 (25.4 x 19.05 cm)" },
};

/** A number as SVG text: five decimals at most, no trailing zeros, never "-0". */
export function fmt(v) {
  const s = (Math.round(v * 1e5) / 1e5).toFixed(5).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
}

export const KINDS = { schematic: "Schematic", timing: "Timing diagram", truth: "Truth table", kmap: "K-map", text: "Text (PowerPoint)" };

/** Size of a slide format in modules (not whole numbers: PowerPoint's 13.333 in is 67.73 modules). */
export const slideSize = (format) => ({ w: FORMATS[format].widthCm / MODULE_CM, h: FORMATS[format].heightCm / MODULE_CM });

/** The content area between the header and the footer, inset one module at the sides, in whole modules. */
export function contentArea(s) {
  const { w, h } = slideSize(s.format);
  const top = Math.ceil(s.headerCm / MODULE_CM), bottom = Math.floor(h - s.footerCm / MODULE_CM);
  return { x: 1, y: top, w: Math.floor(w) - 2, h: Math.max(4, bottom - top) };
}

const R = (id, kind, x, y, w, h, extra = {}) => ({ id, kind, label: KINDS[kind], x, y, w, h, ...extra });

/**
 * Layouts from common slide practice. Each fills the content area with a one-module gap. The dividers are percentages that
 * every layout gives a default (`defaults`) and the user can change (saved in the slide's `splits`):
 * h is the height of the top part, v the width of the left part, c the height of a caption strip.
 */
export const LAYOUTS = {
  over: { name: "Schematic over timing diagram", defaults: { h: 60 }, uses: ["h"], make: (a, p) => { const t = Math.round(a.h * p.h / 100); return [R("r1", "schematic", a.x, a.y, a.w, t - 1), R("r2", "timing", a.x, a.y + t, a.w, a.h - t)]; } },
  side: { name: "Schematic and timing diagram side by side", defaults: { v: 55 }, uses: ["v"], make: (a, p) => { const l = Math.round(a.w * p.v / 100); return [R("r1", "schematic", a.x, a.y, l - 1, a.h), R("r2", "timing", a.x + l, a.y, a.w - l, a.h)]; } },
  textover: {
    name: "Text and schematic on top, timing diagram across the bottom", defaults: { h: 62, v: 40 }, uses: ["h", "v"],
    make: (a, p) => { const t = Math.round(a.h * p.h / 100), l = Math.round(a.w * p.v / 100); return [R("r1", "text", a.x, a.y, l - 1, t - 1, { label: "Text" }), R("r2", "schematic", a.x + l, a.y, a.w - l, t - 1), R("r3", "timing", a.x, a.y + t, a.w, a.h - t)]; },
  },
  schemover: {
    name: "Schematic and text on top, timing diagram across the bottom", defaults: { h: 62, v: 60 }, uses: ["h", "v"],
    make: (a, p) => { const t = Math.round(a.h * p.h / 100), l = Math.round(a.w * p.v / 100); return [R("r1", "schematic", a.x, a.y, l - 1, t - 1), R("r2", "text", a.x + l, a.y, a.w - l, t - 1, { label: "Text" }), R("r3", "timing", a.x, a.y + t, a.w, a.h - t)]; },
  },
  caption: { name: "Large schematic with a caption strip", defaults: { c: 18 }, uses: ["c"], make: (a, p) => { const c = Math.max(3, Math.round(a.h * p.c / 100)); return [R("r1", "schematic", a.x, a.y, a.w, a.h - c - 1), R("r2", "text", a.x, a.y + a.h - c, a.w, c, { label: "Caption" })]; } },
  diagram: { name: "Timing diagram only", defaults: {}, uses: [], make: (a) => [R("r1", "timing", a.x, a.y, a.w, a.h)] },
  grid: {
    name: "Four frames, 2 by 2", defaults: {}, uses: [], make: (a) => {
      const w = Math.floor((a.w - 1) / 2), h = Math.floor((a.h - 1) / 2);
      return [0, 1, 2, 3].map((i) => R(`r${i + 1}`, "schematic", a.x + (i % 2) * (w + 1), a.y + Math.floor(i / 2) * (h + 1), w, h, { label: `Frame ${i + 1}`, frame: i }));
    },
  },
  textleft: { name: "Text left, figure right", defaults: { v: 40 }, uses: ["v"], make: (a, p) => { const l = Math.round(a.w * p.v / 100); return [R("r1", "text", a.x, a.y, l - 1, a.h, { label: "Text" }), R("r2", "schematic", a.x + l, a.y, a.w - l, a.h)]; } },
  schematicOnly: { name: "Schematic only", defaults: {}, uses: [], make: (a) => [R("r1", "schematic", a.x, a.y, a.w, a.h)] },
  textOnly: { name: "Text placeholder only", defaults: {}, uses: [], make: (a) => [R("r1", "text", a.x, a.y, a.w, a.h, { label: "Text" })] },
  timingOver: { name: "Timing diagram over schematic", defaults: { h: 45 }, uses: ["h"], make: (a, p) => { const t = Math.round(a.h * p.h / 100); return [R("r1", "timing", a.x, a.y, a.w, t - 1), R("r2", "schematic", a.x, a.y + t, a.w, a.h - t)]; } },
  figureText: { name: "Schematic left, text right", defaults: { v: 62 }, uses: ["v"], make: (a, p) => { const l = Math.round(a.w * p.v / 100); return [R("r1", "schematic", a.x, a.y, l - 1, a.h), R("r2", "text", a.x + l, a.y, a.w - l, a.h, { label: "Text" })]; } },
  timingText: { name: "Timing diagram left, text right", defaults: { v: 62 }, uses: ["v"], make: (a, p) => { const l = Math.round(a.w * p.v / 100); return [R("r1", "timing", a.x, a.y, l - 1, a.h), R("r2", "text", a.x + l, a.y, a.w - l, a.h, { label: "Text" })]; } },
  threeColumns: {
    name: "Text, schematic and timing in three columns", defaults: {}, uses: [], make: (a) => {
      const w = Math.floor((a.w - 2) / 3), last = a.w - 2 * w - 2;
      return [R("r1", "text", a.x, a.y, w, a.h, { label: "Text" }), R("r2", "schematic", a.x + w + 1, a.y, w, a.h), R("r3", "timing", a.x + 2 * (w + 1), a.y, last, a.h)];
    },
  },
  threeRows: {
    name: "Schematic, timing and text stacked", defaults: {}, uses: [], make: (a) => {
      const top = Math.round(a.h * 0.45), middle = Math.round(a.h * 0.3);
      return [R("r1", "schematic", a.x, a.y, a.w, top - 1), R("r2", "timing", a.x, a.y + top, a.w, middle - 1), R("r3", "text", a.x, a.y + top + middle, a.w, a.h - top - middle, { label: "Text" })];
    },
  },
  captionTop: { name: "Caption above schematic", defaults: { c: 20 }, uses: ["c"], make: (a, p) => { const c = Math.max(3, Math.round(a.h * p.c / 100)); return [R("r1", "text", a.x, a.y, a.w, c - 1, { label: "Caption" }), R("r2", "schematic", a.x, a.y + c, a.w, a.h - c)]; } },
  timingCaption: { name: "Timing diagram with caption", defaults: { c: 20 }, uses: ["c"], make: (a, p) => { const c = Math.max(3, Math.round(a.h * p.c / 100)); return [R("r1", "timing", a.x, a.y, a.w, a.h - c - 1), R("r2", "text", a.x, a.y + a.h - c, a.w, c, { label: "Caption" })]; } },
  twoSchematics: {
    name: "Two schematic frames side by side", defaults: { v: 50 }, uses: ["v"], make: (a, p) => {
      const l = Math.round(a.w * p.v / 100);
      return [R("r1", "schematic", a.x, a.y, l - 1, a.h, { label: "Frame 0", frame: 0 }), R("r2", "schematic", a.x + l, a.y, a.w - l, a.h, { label: "Frame 1", frame: 1 })];
    },
  },
};

// ---- W3 (Blake, 2026-11-29): every combination of circuit, timing diagram, truth table and K-map -------------------
// A "mix" layout is named by its panes and its arrangement: side by side, stacked, a 2 by 2 grid (all four), or one
// pane large (left at 60 %, the rest stacked on the right; a large timing diagram goes on top, the rest side by side
// below). Single panes: the truth table or the K-maps alone (schematic and timing alone are the layouts above).
export const MIX_KINDS = ["schematic", "timing", "truth", "kmap"];
export const MIX_NAMES = { schematic: "Circuit", timing: "Timing diagram", truth: "Truth table", kmap: "K-maps" };
const cols = (a, kinds, x = a.x, y = a.y, w = a.w, h = a.h) => {
  const n = kinds.length, each = Math.floor((w - (n - 1)) / n);
  return kinds.map((k, i) => [k, x + i * (each + 1), y, i === n - 1 ? w - (n - 1) * (each + 1) : each, h]);
};
const rows = (a, kinds, x = a.x, y = a.y, w = a.w, h = a.h) => {
  const n = kinds.length, each = Math.floor((h - (n - 1)) / n);
  return kinds.map((k, i) => [k, x, y + i * (each + 1), w, i === n - 1 ? h - (n - 1) * (each + 1) : each]);
};
function mixRects(a, kinds, arrangement) {
  if (kinds.length === 1 || arrangement === "side") return cols(a, kinds);
  if (arrangement === "stacked") return rows(a, kinds);
  if (arrangement === "grid") { const t = Math.floor((a.h - 1) / 2); return [...cols(a, kinds.slice(0, 2), a.x, a.y, a.w, t), ...cols(a, kinds.slice(2), a.x, a.y + t + 1, a.w, a.h - t - 1)]; }
  const big = arrangement.slice("large-".length), rest = kinds.filter((k) => k !== big);
  if (big === "timing") { const t = Math.round(a.h * 0.6); return [[big, a.x, a.y, a.w, t - 1], ...cols(a, rest, a.x, a.y + t, a.w, a.h - t)]; }
  const l = Math.round(a.w * 0.6);
  return [[big, a.x, a.y, l - 1, a.h], ...rows(a, rest, a.x + l, a.y, a.w - l, a.h)];
}
const listed = (kinds) => kinds.map((k) => MIX_NAMES[k]).join(kinds.length === 2 ? " and " : ", ").replace(/, ([^,]*)$/, " and $1");
/** The arrangements a set of panes can take: [id, name]. */
export function mixArrangements(kinds) {
  if (kinds.length < 2) return [["side", "One pane"]];
  return [["side", "Side by side"], ["stacked", "Stacked"], ...(kinds.length === 4 ? [["grid", "2 by 2"]] : []), ...kinds.map((k) => [`large-${k}`, `One large pane: ${MIX_NAMES[k]}`])];
}
/** The layout id for a set of panes in an arrangement (panes in the order circuit, timing, truth table, K-map). */
export const mixId = (kinds, arrangement) => `mix-${MIX_KINDS.filter((k) => kinds.includes(k)).join("+")}-${kinds.length < 2 ? "side" : arrangement}`;
/** The panes and arrangement of a mix layout id, or null. */
export function mixOf(id) {
  const m = /^mix-([a-z+]+)-([a-z-]+)$/.exec(String(id));
  return m ? { kinds: m[1].split("+"), arrangement: m[2] } : null;
}
for (let mask = 1; mask < 16; mask++) {
  const kinds = MIX_KINDS.filter((_, i) => mask & (1 << i));
  for (const [arr, arrName] of mixArrangements(kinds)) {
    LAYOUTS[mixId(kinds, arr)] = { name: kinds.length < 2 ? `${listed(kinds)} only` : `${listed(kinds)}: ${arrName.replace(/^One large pane: (.*)$/, (_, n) => `large ${n.toLowerCase()}`).toLowerCase()}`, mix: true, defaults: {}, uses: [],
      make: (a) => mixRects(a, kinds, arr).map(([k, x, y, w, h], i) => R(`r${i + 1}`, k, x, y, w, h, { label: k === "kmap" ? "K-maps" : KINDS[k] })) };
  }
}

/** What each divider is called, its allowed range (percent) and what it measures. */
export const SPLITS = {
  h: { name: "Top part height", min: 25, max: 80, hint: "% of the content height" },
  v: { name: "Left part width", min: 20, max: 80, hint: "% of the content width" },
  c: { name: "Caption strip height", min: 8, max: 40, hint: "% of the content height" },
};

export const defaultSlide = () => withLayout({ format: "16:9", headerCm: 3, footerCm: 1, layout: "over", splits: {}, regions: [] }, "over");

/** The dividers a layout uses, as percentages: its defaults, overridden by the slide's own (kept inside their ranges). */
export function splitsOf(s, layout = s.layout) {
  const L = LAYOUTS[layout];
  const out = { ...(L?.defaults ?? {}) };
  for (const k of L?.uses ?? []) { const v = Number(s.splits?.[k]); if (Number.isFinite(v)) out[k] = Math.min(SPLITS[k].max, Math.max(SPLITS[k].min, v)); }
  return out;
}

/** The slide with a layout's regions (replacing the regions it had). The slide's own dividers are kept; `reset` drops them for the layout's defaults. */
export function withLayout(s, layout, { reset = false } = {}) {
  const id = layout in LAYOUTS ? layout : "over", L = LAYOUTS[id];
  const base = { ...s, layout: id, splits: reset ? {} : (s.splits ?? {}) };
  return { ...base, regions: L.make(contentArea(base), splitsOf(base, id)) };
}

/** Change one divider (percent) and lay the layout out again. */
export const withSplit = (s, key, value) => withLayout({ ...s, splits: { ...(s.splits ?? {}), [key]: value } }, s.layout in LAYOUTS ? s.layout : "over");

const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);

/** A slide as saved, repaired: unknown values become the defaults; regions whole modules, inside the slide, at least 2 by 2. */
export function cleanSlide(raw) {
  const d = defaultSlide();
  if (!raw || typeof raw !== "object") return d;
  const s = { format: raw.format in FORMATS ? raw.format : d.format, headerCm: num(raw.headerCm, 0, 8, d.headerCm), footerCm: num(raw.footerCm, 0, 5, d.footerCm), layout: raw.layout in LAYOUTS ? raw.layout : "custom", splits: {} };
  for (const k of Object.keys(SPLITS)) if (Number.isFinite(+raw.splits?.[k])) s.splits[k] = num(raw.splits[k], SPLITS[k].min, SPLITS[k].max, 0);
  // W3: which outputs the truth table shows and which get a K-map (port ids; absent means every output)
  for (const k of ["tableOutputs", "kmapOutputs"]) if (Array.isArray(raw[k])) s[k] = raw[k].filter((x) => typeof x === "string" && /^[A-Za-z0-9_.\[\]$-]{1,60}$/.test(x)).slice(0, 32);
  const { w, h } = slideSize(s.format);
  const ids = new Set();
  s.regions = (Array.isArray(raw.regions) ? raw.regions : d.regions).filter((r) => r && r.kind in KINDS).slice(0, 12).map((r, i) => {
    let id = typeof r.id === "string" && /^[A-Za-z0-9_-]{1,20}$/.test(r.id) ? r.id : `r${i + 1}`;
    while (ids.has(id)) id += "x";
    ids.add(id);
    const rw = Math.round(num(r.w, 2, Math.floor(w), 10)), rh = Math.round(num(r.h, 2, Math.floor(h), 6));
    const out = { id, kind: r.kind, label: typeof r.label === "string" ? r.label.slice(0, 40) : KINDS[r.kind], x: Math.round(num(r.x, 0, Math.floor(w) - rw, 1)), y: Math.round(num(r.y, 0, Math.floor(h) - rh, 1)), w: rw, h: rh };
    if (r.kind === "schematic" && Number.isInteger(r.frame) && r.frame >= 0) out.frame = r.frame;
    return out;
  });
  return s;
}

/** The slide a document carries, or null if it has none. */
export const slideOf = (doc) => (doc.groups?.[KEY] ? cleanSlide(doc.groups[KEY]) : null);

/** The document with this slide saved in it (or removed, with null). */
export function withSlide(doc, s) {
  const d = structuredClone(doc), groups = { ...(d.groups ?? {}) };
  if (s) groups[KEY] = cleanSlide(s); else delete groups[KEY];
  if (Object.keys(groups).length) d.groups = groups; else delete d.groups;
  return d;
}

/** Move or resize a region by whole modules (dx, dy for a move; dw, dh for a resize), kept on the slide. */
export function nudgeRegion(s, id, { dx = 0, dy = 0, dw = 0, dh = 0 }) {
  return cleanSlide({ ...s, layout: "custom", regions: s.regions.map((r) => (r.id === id ? { ...r, x: r.x + dx, y: r.y + dy, w: r.w + dw, h: r.h + dh } : r)) });
}

const KEY = "slide";

/** A small picture of a layout for its button: the slide, its header and footer bands, and each region shaded by kind. */
export function layoutThumb(id, s, roles) {
  const { w, h } = slideSize(s.format), regions = withLayout(s, id).regions, a = contentArea(s);
  const fill = { schematic: roles.ink, timing: roles.accent, truth: roles.flow ?? roles.ink, kmap: roles.high ?? roles.accent, text: roles.muted ?? roles.ink };
  return `<svg viewBox="0 0 ${fmt(w)} ${fmt(h)}" aria-hidden="true" focusable="false">` +
    `<rect width="${fmt(w)}" height="${fmt(h)}" fill="none" stroke="currentColor" stroke-width="0.8"/>` +
    `<rect width="${fmt(w)}" height="${a.y}" fill="currentColor" fill-opacity="0.12"/>` +
    regions.map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${fill[r.kind]}" fill-opacity="${r.kind === "text" ? 0.15 : 0.35}"${r.kind === "text" ? ` stroke="${fill.text}" stroke-width="0.4" stroke-dasharray="1 0.8"` : ""}/>`).join("") +
    `</svg>`;
}
