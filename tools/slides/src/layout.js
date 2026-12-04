// Slide layouts in Slides (M2.4). No DOM. A `layout` directive names one of the shared slide layouts
// (tools/shared/src/slide-layout.js); this file turns it into pixel boxes, says which of a slide's blocks go to which
// region, and reports what does not fit. The geometry is the shared one: a module is 0.5 cm, and 1 cm is 37.8 px at 96 dpi,
// so a module is 18.9 px and the slides are 1280 x 720 (16:9) and 960 x 720 (4:3).

import { defaultSlide, FORMATS, LAYOUTS, MODULE_CM, withLayout } from "../../shared/src/slide-layout.js";

export const PX_PER_CM = 37.8;
export const PX_PER_MODULE = MODULE_CM * PX_PER_CM;   // 18.9
const px = (v) => Math.round(v * 1e5) / 1e5;
const whole = Math.round;

/** The slide format a Marp `size` directive names ("4:3"), else 16:9. */
export const formatOf = (size) => (size in FORMATS ? size : "16:9");

/** The slide's size, and its header and footer bands, in px. */
export function slidePx(format) {
  const s = defaultSlide(), f = formatOf(format);
  return { w: whole(FORMATS[f].widthCm * PX_PER_CM), h: whole(FORMATS[f].heightCm * PX_PER_CM), header: px(s.headerCm * PX_PER_CM), footer: px(s.footerCm * PX_PER_CM) };
}

/** Region boxes of a layout in px (the shared geometry x 18.9), or null for an unknown layout. */
export function regionBoxes(layout, format = "16:9") {
  if (!Object.hasOwn(LAYOUTS, layout)) return null;
  const s = withLayout({ ...defaultSlide(), format: formatOf(format) }, layout);
  return s.regions.map((r) => ({ id: r.id, kind: r.kind, label: r.label, ...(r.frame !== undefined ? { frame: r.frame } : {}), x: px(r.x * PX_PER_MODULE), y: px(r.y * PX_PER_MODULE), w: px(r.w * PX_PER_MODULE), h: px(r.h * PX_PER_MODULE) }));
}

/** The kind a figure's view fills. */
export const KIND_OF_VIEW = { circuit: "schematic", timing: "timing", truth: "truth", kmap: "kmap" };

/**
 * Which block goes where. `units`: [{ type: "heading" | "figure" | "text", view? }] in slide order. Returns
 * { regions: [{ id, text: boolean, figure: index of a unit | null }], problems: [string] }. A figure takes the first free
 * region of its kind, else the first free picture region; text goes to the first text region. Headings stay in the header band.
 */
export function plan(boxes, units) {
  const regions = boxes.map((b) => ({ id: b.id, text: false, figure: null }));
  const problems = [];
  const pictures = boxes.map((b, i) => [b, i]).filter(([b]) => b.kind !== "text");
  const figures = units.map((u, i) => [u, i]).filter(([u]) => u.type === "figure");
  for (const [u, i] of figures) {
    const free = pictures.filter(([, r]) => regions[r].figure === null);
    const hit = free.find(([b]) => b.kind === KIND_OF_VIEW[u.view]) ?? free[0];
    if (hit) regions[hit[1]].figure = i;
  }
  if (figures.length > pictures.length) problems.push(`This layout has ${pictures.length} figure regions; the slide has ${figures.length} figures.`);
  const textRegion = boxes.findIndex((b) => b.kind === "text");
  if (units.some((u) => u.type === "text")) {
    if (textRegion < 0) problems.push("This layout has no text region.");
    else regions[textRegion].text = true;
  }
  return { regions, problems };
}

/**
 * What does not fit. `elements`: [{ slide, id, label, scrollHeight, clientHeight, scrollWidth, clientWidth }] measured on the
 * drawn page (Marp's auto-scaling script does not run in the preview, so text is reported, not shrunk). Returns
 * [{ slide, id, label, overBy }] in px, for each region whose content is larger than its box (a pixel of rounding is allowed).
 */
export function overflowOf(elements) {
  const out = [];
  for (const e of elements) {
    const overBy = Math.max(e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth);
    if (overBy > 1) out.push({ slide: e.slide, id: e.id, label: e.label, overBy });
  }
  return out;
}

/** The measurements of every region in a drawn deck (a Document, or any object with querySelectorAll over `section`). */
export function measureRegions(doc) {
  const out = [];
  [...doc.querySelectorAll("div.marpit > svg")].forEach((svg, slide) => {
    for (const el of svg.querySelectorAll("[data-region]")) out.push({ slide: slide + 1, id: el.getAttribute("data-region"), label: el.getAttribute("data-label"), scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
  });
  return out;
}

/** One line per problem, for the status line. */
export const describeOverflow = (list) => list.map((o) => `Slide ${o.slide}: the ${String(o.label).toLowerCase()} region is ${Math.ceil(o.overBy)} px too small for its content.`);
