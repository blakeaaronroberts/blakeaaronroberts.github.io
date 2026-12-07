// EX1B: the current logic result in four lecture-ready formats, for the shared copy and export controls.
import { mountOutputActions } from "../output-actions.js";
import { pngOfPx } from "../svg-png.js";

const escapeLatex = (text) => String(text).replace(/[\\{}#$%&_]/g, "\\$&").replace(/~/g, "\\textasciitilde{}").replace(/\^/g, "\\textasciicircum{}");
const escapeMarkdown = (text) => String(text).replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
const xml = (text) => String(text).replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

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

/** The output's own text: controls mounted inside a section or step are left out. */
function visibleText(output) {
  const bars = [...(output.querySelectorAll?.(".fe-output-actions") ?? [])];
  bars.forEach((n) => { n.hidden = true; });
  const text = output.innerText || output.textContent || "";
  bars.forEach((n) => { n.hidden = false; });
  return text.trim();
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

export function svgForOutput(output, label = "Output") {
  const glyph = output.querySelector?.("mjx-container svg") ?? output.querySelector?.("svg.km-svg");
  if (glyph) return svgForOutput(glyph, label);
  if (output?.matches?.("svg")) {
    const clone = output.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    if (!clone.hasAttribute("aria-label")) clone.setAttribute("aria-label", output.getAttribute("aria-label") || label);
    inlineStyles(output, clone);
    const view = clone.getAttribute("viewBox")?.trim().split(/[ ,]+/).map(Number), wide = parseFloat(clone.getAttribute("width"));
    if (view && wide && !clone.hasAttribute("height")) clone.setAttribute("height", String(wide * view[3] / view[2]));
    return new XMLSerializer().serializeToString(clone);
  }
  const table = output.matches?.("table") ? output : output.querySelector?.("table");
  if (table) return tableSvg(table, label);
  const box = output.getBoundingClientRect(), style = getComputedStyle(output);
  const lines = (visibleText(output) || label).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const fontSize = parseFloat(style.fontSize) || 16, lineHeight = parseFloat(style.lineHeight) || fontSize * 1.35;
  const width = Math.max(1, Math.ceil(box.width), Math.ceil(Math.max(...lines.map((s) => s.length), 1) * fontSize * 0.65));
  const height = Math.max(1, Math.ceil(Math.max(box.height, lineHeight * lines.length)));
  const nodes = lines.map((line, i) => `<text x="0" y="${Math.ceil(fontSize + i * lineHeight)}">${xml(line)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xml(label)}"><g fill="${xml(style.color)}" font-family="${xml(style.fontFamily)}" font-size="${fontSize}">${nodes}</g></svg>`;
}

function tableSvg(table, label) {
  const rows = [...table.rows].map((row) => [...row.cells].map((cell) => cell.textContent.trim()));
  const count = Math.max(1, ...rows.map((r) => r.length));
  const style = getComputedStyle(table), fontSize = parseFloat(style.fontSize) || 14, pad = fontSize * 1.3, rowHeight = fontSize * 2.1;
  const widths = Array.from({ length: count }, (_, c) => Math.max(fontSize * 2.5, ...rows.map((r) => (r[c] ?? "").length * fontSize * 0.65)) + pad * 2);
  const x = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b, 0));
  const width = Math.ceil(widths.reduce((a, b) => a + b, 0)), height = Math.ceil(rowHeight * rows.length + 2);
  const headerCount = table.tHead?.rows.length ?? 1;
  const nodes = rows.flatMap((row, ri) => row.map((value, ci) => {
    const cell = table.rows[ri].cells[ci], cellStyle = getComputedStyle(cell), anchor = cellStyle.textAlign === "right" ? "end" : cellStyle.textAlign === "left" ? "start" : "middle";
    const tx = x[ci] + (anchor === "start" ? pad : anchor === "end" ? widths[ci] - pad : widths[ci] / 2);
    return `<text x="${tx}" y="${Math.ceil(fontSize + ri * rowHeight)}" text-anchor="${anchor}" font-weight="${ri < headerCount ? 550 : 400}">${xml(value)}</text>`;
  })).join("");
  const ink = xml(style.color), rules = `<path d="M0 1H${width} M0 ${Math.ceil(headerCount * rowHeight)}H${width} M0 ${height - 1}H${width}" fill="none" stroke="${ink}" stroke-width="1"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xml(label)}"><g fill="${ink}" font-family="${xml(style.fontFamily)}" font-size="${fontSize}">${rules}${nodes}</g></svg>`;
}

function domFormats(output, label) {
  const table = output.matches?.("table") ? output : output.querySelector?.("table");
  if (table) {
    const rows = [...table.rows].map((r) => [...r.cells].map((c) => c.textContent.trim()));
    const tex = tableFormats(rows);
    return { ...tex, svg: svgForOutput(table.closest(".an-table-wrap") ?? table, label) };
  }
  const math = output.querySelector?.("mjx-container[aria-label]");
  const semantic = math?.getAttribute("aria-label");
  const text = semantic ?? visibleText(output);
  return { ...textFormats(text), svg: svgForOutput(output, label) };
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
    return own?.[kind] ?? domFormats(output, label)[kind];
  };
  return {
    latex: () => pick("latex"),
    markdown: () => pick("markdown"),
    svg: () => pick("svg"),
    png: async () => pngOfPx(svgPngSize(await pick("svg"))),
  };
}

/** The shared copy and export controls beside a logic output. */
export const mountLogicOutput = (output, { label = "Output", formats } = {}) =>
  mountOutputActions(output, { label, formats: logicFormats(output, label, formats) });

/** Add one control pair to every currently visible number-system step and answer. */
export function mountStepOutputActions(root, label) {
  [...root.querySelectorAll(".ns-step")].forEach((step, i) => mountLogicOutput(step, { label: `${label}, step ${i + 1}` }));
  const answer = root.querySelector(".ns-strip");
  if (answer) mountLogicOutput(answer, { label: `${label}, answer` });
}
