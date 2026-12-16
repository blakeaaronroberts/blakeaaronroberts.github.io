// Figures for a deck (M2.3): a `figure` reference drawn from the attached circuit text (and WaveDrom text) by the Workbench's
// own drawing, which the Figure Editor's index.js exports as parts.figures. No page: a caller gives the pack and the typeset
// cache (or lets MathJax load). Nothing here sets a colour: the pictures take the pack's theme roles, the timing diagram the
// --fig-* roles the caller reads.
//
//   const r = await drawFigure(ref, { circuit, wavedrom, pack, figures: (await loadFigures()) })
//   r is { svg }, { error } (the source is missing or unreadable) or { cannot: { view, code, message } }

import { framesOf } from "../../schematic-editor/src/index.js";

/** The figure roles the timing diagram reads, by their --fig-<name> properties. */
export const FIGURE_ROLE_NAMES = ["ink", "accent", "background", "high", "flow", "highlight", "shade", "muted", "rule", "unknown", "floating"];

/** { ink, accent, ... } from a reader of custom properties (getPropertyValue of the page's root style). Unset roles are left out. */
export function figureRolesOf(read) {
  const out = {};
  for (const name of FIGURE_ROLE_NAMES) { const v = String(read(`--fig-${name}`) ?? "").trim(); if (v) out[name] = v; }
  return out;
}

/** The Workbench's drawing, loaded when first needed (the Figure Editor's exports stay DOM-free to import). */
export async function loadFigures() {
  const { parts } = await import("../../figure-editor/src/index.js");
  return parts.figures;
}

/** What a JSON file attached to a deck is: a WaveDrom diagram (a `signal` list), or otherwise a circuit. null if it is not JSON. */
export function kindOfJson(text) {
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && Array.isArray(v.signal) ? "wavedrom" : "circuit";
  } catch { return null; }
}

/** The names an attached file answers to: with and without .json. */
export const namesOf = (fileName) => [...new Set([fileName, fileName.replace(/\.json$/i, "")])];

/** SL1: the source text a figure shows when it is set `as: code`: the WaveDrom text for timing, the circuit JSON for circuit and slide views. */
export function codeOf(ref, circuit, wavedrom) {
  const { view } = ref.show;
  const text = view === "timing" ? wavedrom : view === "circuit" || view === "slide" ? circuit : null;
  if (text === null) return { cannot: { view, code: "no-code", message: `The ${view} view has no source code to show.` } };
  if (typeof text !== "string") return view === "timing" ? { cannot: { view, code: "no-wavedrom", message: `No timing diagram is attached for ${ref.source}.` } } : { error: `Source not found: ${ref.source}` };
  let pretty = text;
  try { pretty = JSON.stringify(JSON.parse(text), null, 2); } catch { /* shown as it came */ }
  return { code: pretty, lang: view === "timing" ? "wavedrom" : "json" };
}

/** A code block of the text, for the slide. */
export const figureCode = (code, lang) => `<pre class="slide-code" data-lang="${lang}"><code>${code.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])}</code></pre>`;

/**
 * Draw one reference. `ctx`: { circuit, wavedrom, pack, figures (loadFigures()), typeset, typesetAll, figureRoles }. `circuit` is
 * the source's circuit text (undefined if none is attached), `wavedrom` the WaveDrom text of the same name, if any.
 */
export async function drawFigure(ref, ctx) {
  const { circuit, wavedrom, pack, figures, typeset, typesetAll, figureRoles } = ctx;
  if (typeof circuit !== "string") return { error: `Source not found: ${ref.source}` };
  const { view, arg } = ref.show;
  if (ref.as === "code") return codeOf(ref, circuit, wavedrom);
  try {
    if (Number.isInteger(ref.frame)) {
      const n = framesOf(figures.designOf(circuit, pack)).length;
      if (ref.frame >= n) return { cannot: { view, code: "no-frame", message: `No frame ${ref.frame}: this circuit has ${n}.` } };
    }
    const part = arg ? `${view} ${arg}` : view;   // "slide" is drawn by figures.slidePart (SP2): the circuit's own slide
    const r = await figures.drawPart(part, { circuit, wavedrom: view === "timing" || view === "slide" ? wavedrom ?? null : null, pack, frame: Number.isInteger(ref.frame) ? ref.frame : -1, typeset, typesetAll, figureRoles });
    if (r.cannot && r.cannot.code === "no-wavedrom") return { cannot: { ...r.cannot, message: `No timing diagram is attached for ${ref.source}.` } };
    return r;
  } catch (e) { return { error: String(e?.message ?? e) }; }
}

/** An <img> of the SVG, so nothing in it can act in the page. */
export const figureImg = (svg, ref) => `<img alt="${[ref.source, ref.show.view, ref.show.arg].filter(Boolean).join(" ").replace(/[&<>"]/g, "")}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`;

/** The file stem for a reference's downloads. */
export const stemOf = (ref) => [ref.source, ref.show.view, ref.show.arg, Number.isInteger(ref.frame) ? `f${ref.frame}` : null].filter(Boolean).concat(ref.as === "code" ? ["code"] : []).join("-").replace(/[^A-Za-z0-9_.-]+/g, "_");

/** The size unit an SVG is written in: the circuit is in cm, the rest in px. */
export const unitOf = (svg) => (/width="[\d.]+cm"/.test(svg) ? "cm" : "px");
