// SHELL1.5: a slide frame for a core tool's figure: the figure's SVG placed, scaled to fit, in the content area of a slide
// (slide-layout.js: PowerPoint sizes, header and footer bands), as an SVG sized in cm. No DOM, no theme colour: the figure's own
// ink is all there is, and the slide has no backdrop.

import { FORMATS, MODULE_CM, contentArea, fmt } from "../../slide-layout.js";

const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

/** The figure's size and viewBox as numbers, from its root element: viewBox first, else width and height (px). */
export function figureBox(svg) {
  const tag = /<svg\b[^>]*>/.exec(svg)?.[0];
  if (!tag) throw new Error("not an SVG");
  const vb = attr(tag, "viewBox")?.trim().split(/[\s,]+/).map(Number);
  if (vb?.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) return { tag, viewBox: vb };
  const w = parseFloat(attr(tag, "width")), h = parseFloat(attr(tag, "height"));
  if (!(w > 0 && h > 0)) throw new Error("the figure has no size");
  return { tag, viewBox: [0, 0, w, h] };
}

/**
 * @param {string} svg  the figure
 * @param {{ format?: "16:9" | "4:3", headerCm?: number, footerCm?: number }} [slide]
 * @returns {string} the slide, width and height in cm, the figure centred in the content area and as large as fits
 */
export function slideFrame(svg, { format = "16:9", headerCm = 3, footerCm = 1 } = {}) {
  const f = FORMATS[format];
  if (!f) throw new Error(`unknown slide format "${format}"`);
  const { tag, viewBox } = figureBox(svg), a = contentArea({ format, headerCm, footerCm });
  const box = { x: a.x * MODULE_CM, y: a.y * MODULE_CM, w: a.w * MODULE_CM, h: a.h * MODULE_CM };
  const k = Math.min(box.w / viewBox[2], box.h / viewBox[3]), w = viewBox[2] * k, h = viewBox[3] * k;
  const x = box.x + (box.w - w) / 2, y = box.y + (box.h - h) / 2;
  const inner = svg.replace(tag, tag
    .replace(/\s(width|height|x|y|viewBox|preserveAspectRatio)="[^"]*"/g, "")
    .replace(/<svg\b/, `<svg x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" viewBox="${viewBox.join(" ")}" preserveAspectRatio="xMidYMid meet"`));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(f.widthCm)}cm" height="${fmt(f.heightCm)}cm" viewBox="0 0 ${fmt(f.widthCm)} ${fmt(f.heightCm)}">${inner.replace(/\sxmlns="[^"]*"/, "")}</svg>`;
}
