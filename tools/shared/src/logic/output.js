// EX1B: copy and export the current logic result in four lecture-ready formats.
import { iconSvg } from "../icons.js";
import { el, fileName, download, copyText } from "./ui.js";
import { pngOfPx } from "../svg-png.js";

const FORMATS = ["latex", "markdown", "svg", "png"];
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
    ...padded.slice(1).map((r) => `${r.map(latexCell).join(" & ")} \\\\"), "\\hline", "\\end{tabular}", ""].join("\n");
  return { latex, markdown };
}

function replaceControls(clone) {
  clone.querySelectorAll("[data-output-actions]").forEach((n) => n.remove());
  clone.querySelectorAll("button, input, select, textarea").forEach((n) => {
    if (!n.matches("button.tt-cell")) { n.remove(); return; }
    const span = document.createElement("span");
    span.textContent = n.value || n.textContent || "";
    n.replaceWith(span);
  });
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
    clone.querySelectorAll("[data-output-actions]").forEach((n) => n.remove());
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    if (!clone.hasAttribute("aria-label")) clone.setAttribute("aria-label", output.getAttribute("aria-label") || label);
    inlineStyles(output, clone);
    return new XMLSerializer().serializeToString(clone);
  }
  const table = output.matches?.("table") ? output : output.querySelector?.("table");
  if (table) return tableSvg(table, label);
  const box = output.getBoundingClientRect(), style = getComputedStyle(output);
  const lines = (output.innerText || output.textContent || label).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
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
  const text = semantic ?? output.textContent.trim();
  return { ...textFormats(text), svg: svgForOutput(output, label) };
}

async function resolveOutput(output, label, formats) {
  const values = typeof formats === "function" ? await formats() : { ...(formats ?? {}) };
  const missing = FORMATS.filter((k) => values[k] == null);
  const derived = missing.length ? domFormats(output, label) : {};
  const resolved = { ...derived, ...values };
  if (resolved.png == null) resolved.png = await pngOfPx(svgPngSize(resolved.svg));
  return resolved;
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

const toBlob = (value, mime) => value instanceof Blob ? value : new Blob([value], { type: mime });

/** Add the two low-profile icon menus beside an output; format providers are read at action time. */
export function mountOutputActions(output, { label = "Output", formats = {} } = {}) {
  const bar = el("div", { className: "logic-output-actions" });
  bar.dataset.outputActions = "";
  const makeMenu = (kind, icon, name, options) => {
    const details = el("details", { className: "logic-output-menu" });
    const summary = el("summary", { className: "logic-output-trigger", ariaLabel: `${name} ${label}`, title: `${name} ${label}` });
    summary.innerHTML = iconSvg(icon);
    details.append(summary);
    const menu = el("div", { className: "logic-output-options", role: "group", ariaLabel: `${name} ${label}` });
    for (const [format, title] of options) {
      const action = el("button", { type: "button", className: "logic-output-option", textContent: title });
      action.addEventListener("click", async () => {
        try {
          const data = await resolveOutput(output, label, formats);
          const value = data[format];
          if (value == null) throw new Error(`${title} is unavailable for this output.`);
          if (kind === "copy") copyText(String(value), action);
          else {
            const mime = format === "svg" ? "image/svg+xml" : "image/png";
            const blob = format === "png" && value instanceof Blob ? value : toBlob(value, mime);
            const a = el("a", { href: URL.createObjectURL(blob), download: `${fileName(label)}.${format}` });
            document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }
          details.open = false;
        } catch (error) { action.textContent = String(error?.message ?? error); }
      });
      menu.append(action);
    }
    details.append(menu);
    return details;
  };
  bar.append(makeMenu("copy", "copy", "Copy", [["latex", "LaTeX"], ["markdown", "Markdown"]]), makeMenu("export", "export", "Export", [["svg", "SVG"], ["png", "PNG"]]));
  if (output.matches?.("li, section, article")) output.append(bar);
  else output.after(bar);
  return { element: bar, destroy: () => bar.remove() };
}

/** Add one export control pair to every currently visible number-system step and answer. */
export function mountStepOutputActions(root, label) {
  [...root.querySelectorAll(".ns-step")].forEach((step, i) => {
    if (!step.querySelector(":scope > [data-output-actions]")) mountOutputActions(step, { label: `${label}, step ${i + 1}` });
  });
  const answer = root.querySelector(".ns-strip");
  if (answer && !answer.nextElementSibling?.matches("[data-output-actions]")) mountOutputActions(answer, { label: `${label}, answer` });
}
