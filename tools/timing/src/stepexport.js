// T2.3: per-step export of a timing diagram. DOM-free: the file plan, the frame caption and the typeset check.
// One SVG and one PNG per step, numbered (stem-01.svg, stem-01.png, stem-02.svg, ...), step order, SVG before PNG.
// A step that has a schematic frame (frame i = step i) carries that frame's name as the figure's title and caption text.

const pad = (i, n) => String(i).padStart(Math.max(2, String(n).length), "0");

/** The files to write: `{ step, frame, format, name }`, step by step. `frames` are names (or null); extras beyond the steps are ignored. */
export function stepExportPlan({ stem = "timing-diagram", steps = 0, frames = [] } = {}) {
  const out = [];
  for (let i = 0; i < steps; i++) {
    const frame = typeof frames?.[i] === "string" && frames[i] ? frames[i] : null;
    for (const format of ["svg", "png"]) out.push({ step: i, frame, format, name: `${stem}-${pad(i + 1, steps)}.${format}` });
  }
  return out;
}

const escapeXml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** IEEE caption text for a step: "Fig. 3. Timing diagram, step 3 of 8 (frame name)." */
export function stepCaption({ step, steps, frame = null, figure = step + 1 }) {
  return `Fig. ${figure}. Timing diagram, step ${step + 1} of ${steps}${frame ? ` (${frame})` : ""}.`;
}

/** The SVG with its caption as <title> (first child) and a visible-to-readers <desc>; the frame name is included when there is one. */
export function withStepCaption(svg, caption, frame = null) {
  const at = svg.indexOf(">", svg.indexOf("<svg"));
  if (at < 0) return svg;
  const extra = `<title>${escapeXml(caption)}</title>` + (frame ? `<desc class="td-frame">${escapeXml(frame)}</desc>` : "");
  return svg.slice(0, at + 1) + extra + svg.slice(at + 1);
}

/** Labels that need typesetting (signal names and arrow labels in $...$) and have no good typeset result yet. */
export function untypesetLabels(labels, typesets) {
  return [...new Set((labels ?? []).filter((l) => typeof l === "string" && /\$[^$]+\$/.test(l) && !typesets?.get(l)?.ok))];
}
