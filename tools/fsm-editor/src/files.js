// Everything the Output pane and "Export all" write besides the figure (FSM2.10, FSM2.11): circuit, SystemVerilog, worked steps, the
// equations and tables as LaTeX, CSV and images, and the timing source. Text in, text out; no DOM. Each item is built on demand and
// throws a plain sentence when the machine cannot give it (an incomplete machine, a flip-flop with no circuit, ...).
import { esc } from "../../shared/src/editor/pane.js";
import { circuitOf } from "./circuit.js";
import { toEquations } from "./equations.js";
import { stepsMarkdown, stepsOf } from "./steps.js";
import { toSv } from "./sv.js";
import { cell, tablesLatex, tablesOf } from "./tables.js";
import { parseSequence, runSequence, timingData } from "./timing.js";
import { problems } from "./doc.js";
import { figureRole } from "../../shared/src/roles.js";

/** The ink of the images: the page's figure ink role; currentColor where there is no page. */
const inkRole = () => figureRole("ink") ?? "currentColor";
const FONT ="'STIX Two Text', 'STIX Two', serif", MONO = "ui-monospace, 'Cascadia Mono', Consolas, monospace";

const nameOf = (stem, what, ext) => `${stem}_fsm${what ? `_${what}` : ""}.${ext}`;
const csvCell = (s) => (/[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
const csvOf = (head, rows) => [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n") + "\n";

/** The circuit/0.2 text of the machine. */
export const circuitText = (doc) => `${JSON.stringify(circuitOf(doc), null, 2)}\n`;

/** [{ name, minimized }] for every next-state and output function. */
const equationRows = (doc) => { const eq = toEquations(doc); return [...eq.next, ...eq.output_functions].map((f) => ({ name: f.output, minimized: f.minimal.sop[0] })); };

/** The equations as LaTeX: one aligned block. */
export function equationsLatex(doc) {
  const rows = equationRows(doc);
  return `\\[\n\\begin{aligned}\n${rows.map((r) => `${cell(r.name)} &= ${r.minimized}`).join(" \\\\\n")}\n\\end{aligned}\n\\]\n`;
}

const CHAR = 8.4, PAD = 9, ROW = 22, FS = 14;
const svgOf = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" font-family="${MONO}">${body}</svg>`;

/** The tables as an SVG of ink lines and text (no TeX, no theme colour). */
export function tablesSvg(doc) {
  const INK = inkRole(), t = tablesOf(doc), tables = [["State encoding", t.codes], ["State transitions", t.transitions]];
  let y = PAD, width = 0;
  const parts = [];
  for (const [caption, { head, rows }] of tables) {
    const cols = head.map((h, i) => Math.max(String(h).length, ...rows.map((r) => String(r[i]).length)) * CHAR + 2 * PAD);
    const w = cols.reduce((a, b) => a + b, 0);
    width = Math.max(width, w + 2 * PAD);
    parts.push(`<text x="${PAD}" y="${y + 14}" font-family="${FONT}" font-size="16" fill="${INK}">${esc(caption)}</text>`);
    y += 26;
    const top = y;
    [head, ...rows].forEach((r, ri) => {
      let x = PAD;
      r.forEach((c, ci) => { parts.push(`<text x="${x + cols[ci] / 2}" y="${y + 15}" font-size="${FS}" text-anchor="middle" fill="${INK}">${esc(c)}</text>`); x += cols[ci]; });
      y += ROW;
      if (ri === 0) parts.push(`<line x1="${PAD}" y1="${y}" x2="${PAD + w}" y2="${y}" stroke="${INK}" stroke-width="0.75"/>`);
    });
    parts.push(`<line x1="${PAD}" y1="${top}" x2="${PAD + w}" y2="${top}" stroke="${INK}" stroke-width="0.75"/><line x1="${PAD}" y1="${y}" x2="${PAD + w}" y2="${y}" stroke="${INK}" stroke-width="0.75"/>`);
    y += 20;
  }
  return svgOf(width, y - 8 + PAD, parts.join(""));
}

/** The equations as an SVG of text lines. */
export function equationsSvg(doc) {
  const INK = inkRole(), rows = equationRows(doc), lines = rows.map((r) => `${r.name} = ${r.minimized}`);
  const w = Math.max(...lines.map((l) => l.length)) * CHAR + 2 * PAD;
  return svgOf(w, lines.length * ROW + 2 * PAD, lines.map((l, i) => `<text x="${PAD}" y="${PAD + i * ROW + 15}" font-size="${FS + 2}" fill="${INK}">${esc(l)}</text>`).join(""));
}

/** The state table and the transition table as CSV (codes bit by bit, as in the LaTeX tables). */
export const stateCsv = (doc) => { const t = tablesOf(doc).codes; return csvOf(t.head, t.rows); };
export const transitionCsv = (doc) => { const t = tablesOf(doc).transitions; return csvOf(t.head, t.rows); };

/** A WaveDrom source for the machine run on `sequence` (see parseSequence). Throws a sentence when the run cannot be made. */
export function timingWave(doc, sequence) {
  const m = doc.machine, cycles = parseSequence(sequence, m.inputs, m.reset_input ?? null);
  if (!cycles.length) throw new Error("Type an input sequence first, for example 1011.");
  const data = timingData(runSequence(doc, cycles), doc);
  const squash = (vals) => vals.map((v, i) => (i && v === vals[i - 1] ? "." : v)).join("");
  return {
    signal: data.signals.map((s) => {
      if (s.kind === "clock") return { name: s.name, wave: `${m.options?.clockEdge === "falling" ? "n" : "p"}${".".repeat(data.cycles - 1)}` };
      if (s.kind === "state") {
        const changed = s.values.map((v, i) => !i || v !== s.values[i - 1]);
        return { name: s.name, wave: changed.map((c) => (c ? "=" : ".")).join(""), data: s.values.filter((_, i) => changed[i]) };
      }
      return { name: s.name, wave: squash(s.values.map((v) => (v === "0" || v === "1" ? v : "x"))) };
    }),
  };
}
/** The WaveDrom text of a run on `sequence`. */
export const timingText = (doc, sequence) => `${JSON.stringify(timingWave(doc, sequence), null, 2)}\n`;

/**
 * The outputs, in the order the pane lists them: [{ id, label, name, type, image?, make() }]. `make()` returns the text or throws a
 * sentence. `image` items also come as PNG. options: { stem, sequence } (a sequence adds the timing file).
 */
export function exportItems(doc, { stem = "machine", sequence = "" } = {}) {
  const items = [
    { id: "circuit", label: "Circuit", name: nameOf(stem, "circuit", "json"), type: "application/json", make: () => circuitText(doc) },
    { id: "sv", label: "SystemVerilog", name: nameOf(stem, "", "sv"), type: "text/plain", make: () => toSv(doc) },
    { id: "steps", label: "Worked steps", name: nameOf(stem, "steps", "md"), type: "text/markdown", make: () => stepsMarkdown(stepsOf(doc)) },
    { id: "eq-tex", label: "Equations, LaTeX", name: nameOf(stem, "equations", "tex"), type: "application/x-tex", make: () => equationsLatex(doc) },
    { id: "tab-tex", label: "Tables, LaTeX", name: nameOf(stem, "tables", "tex"), type: "application/x-tex", make: () => tablesLatex(doc) },
    { id: "csv-state", label: "State table, CSV", name: nameOf(stem, "state_table", "csv"), type: "text/csv", make: () => stateCsv(doc) },
    { id: "csv-trans", label: "Transition table, CSV", name: nameOf(stem, "transition_table", "csv"), type: "text/csv", make: () => transitionCsv(doc) },
    { id: "eq-svg", label: "Equations, image", name: nameOf(stem, "equations", "svg"), type: "image/svg+xml", image: true, make: () => equationsSvg(doc) },
    { id: "tab-svg", label: "Tables, image", name: nameOf(stem, "tables", "svg"), type: "image/svg+xml", image: true, make: () => tablesSvg(doc) },
  ];
  if (String(sequence).trim()) items.push({ id: "timing", label: "Timing", name: nameOf(stem, "timing", "json"), type: "application/json", make: () => timingText(doc, sequence) });
  return items;
}

/** The files Export all adds to the project: every output the machine can give (a complete machine only), the rest left out. */
export function extraFiles(doc, { stem = "machine" } = {}) {
  if (problems(doc).length) return [];
  const files = [];
  for (const item of exportItems(doc, { stem })) {
    try { files.push({ path: item.name, role: "derived", data: item.make() }); } catch { /* this machine cannot give it: the pane says why */ }
  }
  return files;
}
