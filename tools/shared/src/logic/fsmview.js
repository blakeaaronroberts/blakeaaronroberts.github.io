// WB1.3: a laid-out state diagram (fsmdiagram.js) as SVG text. Colours are the figure roles only (VISION.md section 7):
//   --fig-ink strokes and labels, --fig-background fill, --fig-muted codes, --fig-highlight a state stepped to (later).
// The start state is a double circle and the entry arrow leads to it, so the start is shape, not colour.
// Two renderings of the one layout:
//   "page"  the labels are TeX in HTML boxes, `\( ... \)`, which the page's MathJax typesets (STIX Two); colours are var(--fig-*).
//   "file"  the download: self-contained SVG, colours resolved from the page's roles, labels as <text> in the figure font.
// Every string from the machine goes through esc(). No DOM here, so tests run in Deno.

import { S, fill } from "./strings.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const R2 = (n) => Math.round(n * 100) / 100;
const FONT = "STIX Two Text, serif";

/** The role of figure colour `name` as a CSS value in the page, or the colour a download resolved for it. */
const paintFor = (mode, roles) => (name) => (mode === "page" ? `var(--fig-${name})` : roles?.[name] ?? (name === "background" ? "none" : "currentColor"));

/** The state diagram as SVG text. options: { mode: "page" | "file", roles: { ink, muted, background, font }, title } */
export function diagramSvg(layout, { mode = "page", roles = {}, title = S.common.stateDiagram } = {}) {
  const paint = paintFor(mode, roles), ink = paint("ink"), muted = paint("muted"), bg = paint("background");
  const font = mode === "page" ? "var(--fig-font, serif)" : roles.font ?? FONT, em = layout.em, sw = 1.5;
  const out = [];
  const stroke = `fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round"`;
  const arrow = (a) => `<polygon points="${a.map((p) => p.join(",")).join(" ")}" fill="${ink}"/>`;
  const label = (box, lines, cls) => {
    if (mode === "page") {
      const rows = lines.map((l) => `<div data-line="${l.transition ?? ""}">\\(${esc(l.tex)}\\)</div>`).join("");
      return `<foreignObject x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" class="${cls}"><div xmlns="http://www.w3.org/1999/xhtml" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;font-size:${em}px;line-height:${layout.lineH}px;color:${ink};white-space:nowrap">${rows}</div></foreignObject>`;
    }
    return lines.map((l, i) => `<text x="${R2(box.x + box.w / 2)}" y="${R2(box.y + (i + 0.5) * layout.lineH + em * 0.32)}" text-anchor="middle" font-family="${esc(font)}" font-style="italic" font-size="${em}" fill="${ink}" data-line="${l.transition ?? ""}">${esc(l.plain)}</text>`).join("");
  };

  // Arrows first, so the states sit over their ends.
  for (const e of layout.edges) {
    out.push(`<g class="fsm-edge" data-from="${esc(e.from)}" data-to="${esc(e.to)}" data-transitions="${e.lines.map((l) => l.transition).join(" ")}"><path d="${e.path}" ${stroke}/>${arrow(e.arrow)}${label(e.label, e.lines, "fsm-label")}</g>`);
  }
  out.push(`<g class="fsm-entry"><path d="${layout.entry.path}" ${stroke}/>${arrow(layout.entry.arrow)}`
    + (layout.entry.label ? label(layout.entry.label, [{ tex: "\\mathrm{reset}", plain: "reset" }], "fsm-label") : "") + "</g>");
  for (const s of layout.states) {
    const lines = s.lines, top = s.y - (lines.length * layout.lineH) / 2;
    let body = `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${bg}" stroke="${ink}" stroke-width="${sw}"/>`;
    if (s.start) body += `<circle cx="${s.x}" cy="${s.y}" r="${s.r - 4.5}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
    if (mode === "page") {
      const rows = lines.map((l) => `<div style="color:${l.role === "name" ? ink : muted}">\\(${esc(l.tex)}\\)</div>`).join("");
      body += `<foreignObject x="${R2(s.x - s.r)}" y="${R2(s.y - s.r)}" width="${s.r * 2}" height="${s.r * 2}"><div xmlns="http://www.w3.org/1999/xhtml" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;font-size:${em}px;line-height:${layout.lineH}px;white-space:nowrap">${rows}</div></foreignObject>`;
    } else {
      body += lines.map((l, i) => `<text x="${s.x}" y="${R2(top + (i + 0.5) * layout.lineH + em * 0.32)}" text-anchor="middle" font-family="${esc(font)}" font-size="${em}" fill="${l.role === "name" ? ink : muted}">${esc(l.text)}</text>`).join("");
    }
    out.push(`<g class="fsm-state${s.start ? " fsm-start" : ""}" data-state="${esc(s.id)}">${s.title ? `<title>${esc(s.title)}</title>` : ""}${body}</g>`);
  }
  const W = layout.width, H = layout.height;
  const attrs = mode === "page" ? `class="fsm-svg" style="width:100%;max-width:${W}px;height:auto;display:block;margin:0 auto" ` : `width="${W}" height="${H}" `;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${mode === "file" && bg !== "none" ? `<rect width="${W}" height="${H}" fill="${bg}"/>` : ""}${out.join("")}</svg>`;
}

/** The legend under the diagram: what the output digits stand for. "" when the machine has no outputs. */
export function outputLegend(fsm, names) {
  if (!fsm.outputs.length) return "";
  const shown = fsm.outputs.map((o) => names?.[o]?.text || o).join(", ");
  return fsm.kind === "moore" ? fill(S.fsm.moore, { shown }) : fill(S.fsm.mealy, { shown });
}

/** The file name of the download. */
export const diagramFileName = (fsm) => `${String(fsm.id || "state_machine").replace(/[^A-Za-z0-9_-]/g, "_")}.state-diagram.svg`;
