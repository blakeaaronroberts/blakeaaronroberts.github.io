// The slide (F19), built on the F10 slide frame. No DOM.
//
// A slide has a size (16:9 or 4:3, PowerPoint's own), a header and a footer band where PowerPoint's own title and
// footer go, and regions in the content area between them. A region is a schematic, a timing diagram or a text
// placeholder; it sits on the module grid (0.5 cm), in modules from the slide's top-left corner. The slide is saved in
// the figure's `groups.slide`, so the circuit/0.2 file stays valid (the same place frames and net labels live).
//
// Content is fitted to its region and re-drawn at the region's size: the schematic's geometry is scaled to fit while
// every stroke keeps its drawn width, and the timing diagram is laid out again at the region's size (never stretched).
// Text placeholders show where PowerPoint text goes; they are never exported.

// M2.1: the layout geometry (formats, 73 layouts, dividers, content area, slide saving, layoutThumb) now lives in
// tools/shared/src/slide-layout.js; it is re-exported here so every importer is unchanged.

import { contentArea, slideSize, FORMATS, KINDS, LAYOUTS } from "../../shared/src/slide-layout.js";
import { applyFrame, exportSvg, framesOf, fmt, MODULE_CM } from "../../schematic-editor/src/index.js";
import { drawTiming } from "../../timing/src/index.js";
import { arrowHeadSizeOf, arrowLabelSizeOf, edgeLineWidthOf, edgeStylesFor, lineWidthOf, signalNameSizeOf, textSizeOf } from "../../timing/src/index.js";

export * from "../../shared/src/slide-layout.js";

// ---- drawing the slide --------------------------------------------------------------------------------------------

const PX_PER_MODULE = (MODULE_CM / 2.54) * 96;   // the timing diagram is laid out in CSS px at 96 dpi

/** The schematic fitted into a region: its geometry scaled, its strokes kept at their drawn width. */
function schematicIn(doc, pack, r, opts) {
  const text = exportSvg(doc, pack, { ...opts, scale: 1, frame: null, timing: null });
  const vb = /viewBox="([^"]+)"/.exec(text)[1].split(" ").map(Number);
  const inner = text.slice(text.indexOf("</metadata>") + "</metadata>".length, text.lastIndexOf("</svg>"));
  const s = Math.min(r.w / vb[2], r.h / vb[3], opts.maxScale ?? 4);
  const tx = r.x + (r.w - vb[2] * s) / 2 - vb[0] * s, ty = r.y + (r.h - vb[3] * s) / 2 - vb[1] * s;
  const kept = inner.replace(/stroke-width="([\d.]+)"/g, (_, v) => `stroke-width="${fmt(+v / s)}"`)   // re-drawn at the slot size: line weights as drawn
    // the round joints and junction dots are sized in line widths, so they keep the lines' size too (else a scaled
    // figure shows dots at its corners and pin connections, or notches where they are too small)
    .replace(/(<g fill="[^"]*" stroke="none">)((?:\s*<circle [^>]*\/>)+)(\s*<\/g>)/g, (_, open, body, close) => open + body.replace(/ r="([\d.]+)"/g, (__, v) => ` r="${fmt(+v / s)}"`) + close);
  return `  <g transform="translate(${fmt(tx)} ${fmt(ty)}) scale(${fmt(s)})">${kept}</g>`;
}

/** The timing diagram laid out at the region's size (px at 96 dpi), placed in modules. */
function timingIn(r, t, index) {
  if (!t?.source) return "";
  const targetW = r.w * PX_PER_MODULE, targetH = r.h * PX_PER_MODULE;
  const drawn = drawTiming(t.source, {
    centerTransitions: true, fitText: true, idPrefix: `slide-timing-${index}-`,
    width: r.w * PX_PER_MODULE, height: r.h * PX_PER_MODULE, ink: t.ink, accent: t.accent,
    marker: t.marker ?? null, levelColour: t.levelColour ?? null, dataFills: t.dataFills ?? [], levelFills: t.levelFills ?? {}, signalLineColour: t.signalLineColour ?? t.ink, paper: t.paper ?? null,
    fontSize: t.fontSize ?? textSizeOf(t.source), signalNameSize: t.signalNameSize ?? signalNameSizeOf(t.source), arrowLabelSize: t.arrowLabelSize ?? arrowLabelSizeOf(t.source),
    lineWidth: t.lineWidth ?? lineWidthOf(t.source), showNames: t.showNames ?? true, nameTypeset: t.nameTypeset ?? null, edgeLabelTypeset: t.edgeLabelTypeset ?? t.nameTypeset ?? null,
    edgeStyles: edgeStylesFor(t.source, t.accent), edgeLineWidth: edgeLineWidthOf(t.source), arrowHeadSize: arrowHeadSizeOf(t.source), arrowHeadMax: 32,
  });
  const svg = drawn.svg;
  const inner = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));
  const fit = Math.min(1, targetW / drawn.geometry.width, targetH / drawn.geometry.height);
  const tx = r.x + (targetW - drawn.geometry.width * fit) / (2 * PX_PER_MODULE), ty = r.y + (targetH - drawn.geometry.height * fit) / (2 * PX_PER_MODULE);
  return `  <g transform="translate(${fmt(tx)} ${fmt(ty)}) scale(${fmt(fit / PX_PER_MODULE)})">${inner}</g>`;
}

/** A figure drawn in px (the truth table, a K-map: shared/src/logic/figures.js) fitted into a rectangle in modules, never more than 3 times its size. */
function figureIn(svgText, x, y, w, h) {
  if (!svgText) return "";
  const fw = +/width="([\d.]+)"/.exec(svgText)[1], fh = +/height="([\d.]+)"/.exec(svgText)[1];
  const k = Math.min((w * PX_PER_MODULE) / fw, (h * PX_PER_MODULE) / fh, 3) / PX_PER_MODULE;
  const inner = svgText.slice(svgText.indexOf(">") + 1, svgText.lastIndexOf("</svg>"));
  return `  <g transform="translate(${fmt(x + (w - fw * k) / 2)} ${fmt(y + (h - fh * k) / 2)}) scale(${fmt(k)})">${inner}</g>`;
}
/** The K-maps a region shows, side by side (or stacked in a tall region), one per output the slide lists. */
function kmapsIn(r, maps) {
  if (!maps?.length) return "";
  const n = maps.length, tall = r.h > r.w;
  const each = ((tall ? r.h : r.w) - (n - 1) * 0.5) / n;
  return maps.map((m, i) => (tall ? figureIn(m.svg, r.x, r.y + i * (each + 0.5), r.w, each) : figureIn(m.svg, r.x + i * (each + 0.5), r.y, each, r.h))).join("\n");
}

/**
 * The slide as an SVG file. Options: everything exportSvg takes (typeset, labelPt, levelTags), plus
 * `timing` ({source, ink, accent, marker, levelColour}: the diagram for timing regions), `frame` (a frame index: its
 * levels for schematic regions with no frame of their own), `only` (a region id: export just that part, at its slot
 * size) and `preview` (draw the header, footer and text placeholders, for the screen; never in a file).
 */
export function slideSvg(doc, pack, s, opts = {}) {
  const { w, h } = slideSize(s.format);
  const frames = framesOf(doc);
  const part = opts.only ? s.regions.find((r) => r.id === opts.only) : null;
  if (opts.only && !part) throw new Error(`no region ${opts.only}`);
  const [vx, vy, vw, vh] = part ? [part.x, part.y, part.w, part.h] : [0, 0, w, h];
  const out = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${fmt(vw * MODULE_CM)}cm" height="${fmt(vh * MODULE_CM)}cm" viewBox="${fmt(vx)} ${fmt(vy)} ${fmt(vw)} ${fmt(vh)}" overflow="hidden">`,
    `  <title>${String(doc.title ?? doc.id).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</title>`,
  ];
  const ink = pack.theme.roles.ink, accent = pack.theme.roles.accent, muted = pack.theme.roles.muted ?? ink;
  if (opts.preview) {
    const a = contentArea(s);
    out.push(`  <rect x="0" y="0" width="${fmt(w)}" height="${fmt(a.y)}" fill="${accent}" fill-opacity="0.06"/>`);
    out.push(`  <rect x="0" y="${fmt(a.y + a.h)}" width="${fmt(w)}" height="${fmt(h - a.y - a.h)}" fill="${accent}" fill-opacity="0.06"/>`);
  }
  for (const [index, r] of s.regions.entries()) {
    if (part && r !== part) continue;
    if (r.kind === "schematic") {
      const f = Number.isInteger(r.frame) ? r.frame : opts.frame;
      const at = Number.isInteger(f) && frames[f] ? applyFrame(doc, frames[f]) : doc;
      out.push(schematicIn(at, pack, r, opts));
    } else if (r.kind === "timing") out.push(timingIn(r, opts.timing ? { ...opts.timing, ink: opts.timing.ink ?? ink, accent: opts.timing.accent ?? accent } : null, index));
    else if ((r.kind === "truth" && opts.logic?.truth) || (r.kind === "kmap" && opts.logic?.kmaps?.length)) out.push(r.kind === "truth" ? figureIn(opts.logic.truth, r.x, r.y, r.w, r.h) : kmapsIn(r, opts.logic.kmaps));
    else if (opts.preview) out.push(`  <rect x="${fmt(r.x)}" y="${fmt(r.y)}" width="${fmt(r.w)}" height="${fmt(r.h)}" fill="${muted}" fill-opacity="0.08" stroke="${muted}" stroke-width="0.06" stroke-dasharray="0.3 0.2"/>`);
  }
  out.push("</svg>", "");
  return out.join("\n");
}
