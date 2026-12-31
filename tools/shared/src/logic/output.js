// EX1B: the current logic result in four lecture-ready formats, for the shared copy and export controls.
import { S, fill } from "./strings.js";
import { mountOutputActions } from "../output-actions.js";
import { pngOfPx } from "../svg-png.js";
import { blocksOf, blocksLatex, blocksMarkdown, blocksSvg, escapeLatex } from "./blocks.js";

const escapeMarkdown = (text) => String(text).replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
export function textFormats(text, { latex = null, markdown = null } = {}) {
  const source = String(text ?? "").trim();
  const tex = latex ?? `\\text{${escapeLatex(source)}}`;
  return {
    latex: `\\[${tex}\\]\n`,
    markdown: markdown ?? `\\(${tex}\\)\n`,
  };
}

export function tableFormats(rows, { latexCell = escapeLatex } = {}) {
  const grid = rows.map((row) => row.map(String));
  if (!grid.length) return { latex: "\\begin{tabular}{l}\\end{tabular}\n", markdown: "" };
  const width = Math.max(...grid.map((r) => r.length));
  const padded = grid.map((r) => [...r, ...Array(width - r.length).fill("")]);
  const markdown = [
    `| ${padded[0].map(escapeMarkdown).join(" | ")} |`,
    `| ${Array(width).fill("---").join(" | ")} |`,
    ...padded.slice(1).map((r) => `| ${r.map(escapeMarkdown).join(" | ")} |`),
  ].join("\n") + "\n";
  const cols = Array(width).fill("l").join("");
  const latex = [`\\begin{tabular}{${cols}}`, "\\hline", `${padded[0].map(latexCell).join(" & ")} \\\\`, "\\hline",
    ...padded.slice(1).map((r) => `${r.map(latexCell).join(" & ")} \\\\`), "\\hline", "\\end{tabular}", ""].join("\n");
  return { latex, markdown };
}

function inlineStyles(source, clone) {
  const sources = [source, ...source.querySelectorAll("*")], targets = [clone, ...clone.querySelectorAll("*")];
  for (const [i, from] of sources.entries()) {
    const to = targets[i];
    if (!to || from?.nodeType !== 1) continue;
    const style = getComputedStyle(from);
    const picked = ["color", "fill", "stroke", "stroke-width", "stroke-dasharray", "opacity", "fill-opacity", "background-color", "border-color", "border-style", "border-width", "font-family", "font-size", "font-style", "font-weight", "line-height", "text-align", "white-space", "padding", "margin"];
    const rules = picked.map((k) => `${k}:${style.getPropertyValue(k)}`).filter((x) => !x.endsWith(":"));
    to.setAttribute("style", rules.join(";"));
  }
}

/** MathJax's own record of what it typeset under `output`: container -> { tex, display }. */
function mathsOf(output) {
  const items = globalThis.MathJax?.startup?.document?.getMathItemsWithin?.([output]) ?? [];
  return new Map([...items].map((m) => [m.typesetRoot, { tex: m.math, display: m.display }]));
}

/**
 * Run `fn` (synchronous) with the page in its light look, then put it back, all before anything is painted. An exported
 * figure lands on a white slide or page, so a dark site must not colour it. The colours still come from themes/.
 */
export function inLight(doc, fn) {
  const cl = doc?.body?.classList;
  if (!cl?.contains("quarto-dark")) return fn();
  const root = doc.documentElement, names = ["data-bs-theme", "data-shell-theme", "data-canvas"];
  const kept = names.map((n) => root.getAttribute(n));
  const sheets = [...doc.querySelectorAll("link.quarto-color-alternate")].map((l) => l.sheet).filter((x) => x && !x.disabled);
  const still = doc.createElement("style");
  still.textContent = "*, *::before, *::after { transition: none !important; }";   // a transition would report the dark start colour
  doc.head.append(still);
  const look = (dark) => { cl.toggle("quarto-dark", dark); cl.toggle("quarto-light", !dark); for (const x of sheets) x.disabled = !dark; };
  try {
    look(false);
    for (const n of names) root.setAttribute(n, "light");
    return fn();
  } finally {
    look(true);
    names.forEach((n, i) => { if (kept[i] == null) root.removeAttribute(n); else root.setAttribute(n, kept[i]); });
    void doc.body.offsetWidth;   // settle the dark styles while transitions are still off
    still.remove();
  }
}

export function svgForOutput(output, label = S.common.output) {
  return inLight(output?.ownerDocument, () => lightSvg(output, label));
}

function lightSvg(output, label) {
  const map = output.querySelector?.("svg.km-svg");
  if (map) return lightSvg(map, label);
  if (output?.matches?.("svg")) {
    const clone = output.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    if (!clone.hasAttribute("aria-label")) clone.setAttribute("aria-label", output.getAttribute("aria-label") || label);
    inlineStyles(output, clone);
    const view = clone.getAttribute("viewBox")?.trim().split(/[ ,]+/).map(Number), wide = parseFloat(clone.getAttribute("width"));
    if (view && wide && !clone.hasAttribute("height")) clone.setAttribute("height", String(wide * view[3] / view[2]));
    return new XMLSerializer().serializeToString(clone);
  }
  const style = getComputedStyle(output);
  return blocksSvg(blocksOf(output, mathsOf(output)), { label, color: style.color, font: style.fontFamily, size: parseFloat(style.fontSize) || 16 });
}

/** One format read from the output as drawn: every heading, paragraph, list, table and equation in it. */
function domFormat(output, label, kind) {
  if (kind === "svg") return svgForOutput(output, label);
  const blocks = blocksOf(output, mathsOf(output));
  return kind === "latex" ? blocksLatex(blocks) : blocksMarkdown(blocks);
}

/** Normalize SVG root dimensions for the pixel-size raster helper without changing the downloaded SVG. */
export function svgPngSize(svg) {
  const root = /<svg\b[^>]*>/i.exec(String(svg))?.[0];
  if (!root) throw new Error("SVG export has no root element.");
  const px = (raw) => {
    const m = /([\d.]+)(px|em|ex|pt|pc|mm|cm|in)?/i.exec(raw ?? "");
    if (!m) return null;
    const n = Number(m[1]), unit = (m[2] ?? "px").toLowerCase();
    return n * ({ px: 1, em: 16, ex: 8, pt: 96 / 72, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 }[unit]);
  };
  const attrs = Object.fromEntries([...root.matchAll(/\b(width|height)="([^"]+)"/gi)].map((m) => [m[1].toLowerCase(), m[2]]));
  const width = px(attrs.width), height = px(attrs.height);
  if (!width || !height) throw new Error("SVG export has no usable dimensions.");
  return String(svg).replace(root, root.replace(/\bwidth="[^"]+"/i, `width="${Math.ceil(width)}"`).replace(/\bheight="[^"]+"/i, `height="${Math.ceil(height)}"`));
}

/**
 * The shared controls' format map for a logic output. `formats` (an object, or a function returning one) gives what the
 * tool converts itself; the rest is read from the output as drawn, when the action is requested.
 */
export function logicFormats(output, label, formats = {}) {
  const pick = async (kind) => {
    const own = typeof formats === "function" ? await formats() : formats;
    return own?.[kind] ?? domFormat(output, label, kind);
  };
  return {
    latex: () => pick("latex"),
    markdown: () => pick("markdown"),
    svg: () => pick("svg"),
    png: async () => pngOfPx(svgPngSize(await pick("svg"))),
  };
}

/** "Save to slides" (SLIDES2 S2e): Slides cannot redraw logic outputs, so the SVG is stored, built at click time. */
export const slidesRecord = (name, formats) => async () => ({ name, unnamed: true, kind: "svg", svg: await formats.svg() });

/** The shared copy and export controls beside a logic output. `slides`, a figure name, adds "Save to slides". */
export function mountLogicOutput(output, { label = S.common.output, formats, slides } = {}) {
  const all = logicFormats(output, label, formats);
  return mountOutputActions(output, { label, formats: all, slides: slides && slidesRecord(slides, all) });
}

/** Add one control pair to every currently visible number-system step and answer. */
export function mountStepOutputActions(root, label) {
  [...root.querySelectorAll(".ns-step")].forEach((step, i) => mountLogicOutput(step, { label: fill(S.common.stepLabel, { label, n: i + 1 }) }));
  const answer = root.querySelector(".ns-strip");
  if (answer) mountLogicOutput(answer, { label: fill(S.common.answerLabel, { label }) });
}
