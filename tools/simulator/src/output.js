// Copy and export formats for the simulator's generated outputs (EX1C): the log as shown at the playhead, and the
// stimulus grid. Each gives LaTeX, Markdown, SVG and PNG for the current stage. No DOM at import: the PNG step is the
// shared rasteriser, called only when a PNG is asked for.
//
//   logFormats(get, raster?, paint?)   get() -> { lines, label } | null     a `formats` map for mountOutputActions
//   gridFormats(get, raster?, paint?)  get() -> { scenario, label? } | null
//   waveFormats(get, raster?, paint?)  get() -> { lanes, view, cursor, label, file? } | null
//
// `get` runs at each click, so the formats follow the visible stage. An empty output (no circuit, no run) gives null,
// which the shared controls report as "not available". Word columns of the grid are included, as the pane shows them.
// `paint()` runs at each SVG export and returns resolved colours (paintFrom in wave.js): a saved SVG cannot use var().
// A PNG whose text would fall below 96 dpi (12 px) is refused with a message, not shrunk to a grey stripe: use SVG.
// The waveform is a drawing, so its LaTeX and Markdown are image references to the exported PNG (Blake, 2026-12-07);
// `file` is the label the shared control names that PNG from (the project stem and the output name).

import { outputFileName } from "../../shared/src/output-actions.js";
import { pngOfPx } from "../../shared/src/svg-png.js";
import { THEME_PAINT, waveSvg } from "./wave.js";
import { inputWords, showWord, wordText } from "./words.js";

const FONT = 12, CHAR = FONT * 0.6, LINE = 16, PAD = 8, MAX_PX = 16000;
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MONO = "font-family=\"'Fira Mono', ui-monospace, monospace\"";

/** The log lines as LaTeX: a verbatim block. A line that would close the block early gets a space. */
export const logLatex = (lines) => `\\begin{verbatim}\n${lines.map((l) => l.text.replace(/\\end\{verbatim\}/g, "\\end {verbatim}")).join("\n")}\n\\end{verbatim}\n`;

/** The log lines as Markdown: a fenced block, its fence longer than any run of backticks inside. */
export function logMarkdown(lines) {
  const body = lines.map((l) => l.text).join("\n");
  const run = Math.max(2, ...(body.match(/`+/g) ?? []).map((r) => r.length));
  const fence = "`".repeat(run + 1);
  return `${fence}text\n${body}\n${fence}\n`;
}

const size = (svg) => [+/width="([\d.]+)"/.exec(svg)[1], +/height="([\d.]+)"/.exec(svg)[1]];
/** A pixel scale for PNG: 300 dpi, less when the image would pass the canvas limit. The SVG's width and height are px. */
export function pngScale(svg) {
  const [w, h] = size(svg);
  return Math.min(300 / 96, MAX_PX / Math.max(w, h, 1));
}

/** The SVG, if its PNG keeps at least 96 dpi (12 px text); else an error that says why and points to SVG. */
export function readableForPng(svg) {
  if (pngScale(svg) >= 1) return svg;
  const [w, h] = size(svg);
  throw new Error(`at ${Math.round(w)} x ${Math.round(h)} px it is too large for a readable PNG. Export SVG instead.`);
}

const frame = (w, h, title, desc, inner, paint) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d">` +
  `<title id="t">${xml(title)}</title><desc id="d">${xml(desc)}</desc><rect width="${w}" height="${h}" fill="${paint.background}"/>${inner}</svg>\n`;

/** The log lines as an SVG of monospaced text, one text element per line. `paint` gives the colours (see paintFrom). */
export function logSvg(lines, label = "Simulation log", paint = THEME_PAINT) {
  const widest = Math.max(1, ...lines.map((l) => l.text.length));
  const w = Math.ceil(widest * CHAR + PAD * 2), h = lines.length * LINE + PAD * 2;
  const rows = lines.map((l, i) => `<text x="${PAD}" y="${PAD + FONT + i * LINE}" xml:space="preserve">${xml(l.text)}</text>`).join("");
  return frame(w, h, label, lines.map((l) => l.text).join("\n"), `<g ${MONO} font-size="${FONT}" fill="${paint.ink}">${rows}</g>`, paint);
}

const needed = (value) => value ?? null;
const make = (build, get, raster) => {
  const text = (fn) => () => { const s = get(); return s ? fn(s) : null; };
  return {
    latex: text(build.latex), markdown: text(build.markdown), svg: text(build.svg),
    png: async () => { const s = get(); return s ? raster(readableForPng(build.svg(s))) : null; },
  };
};
const defaultRaster = (svg) => pngOfPx(svg, pngScale(svg));

const NO_PAINT = () => { throw new Error("export: the figure paint is not given"); };

export const logFormats = (get, raster = defaultRaster, paint = NO_PAINT) => make({
  latex: (s) => logLatex(s.lines), markdown: (s) => logMarkdown(s.lines), svg: (s) => logSvg(s.lines, s.label, paint()),
}, () => { const s = get(); return s?.lines?.length ? s : needed(null); }, raster);

/** The stimulus grid as rows of text: step, label, duration, then each input's level (carried down), and each word. */
export function gridTable(scenario) {
  const words = inputWords(scenario.inputs), after = new Map(words.map((w) => [w.last, w]));
  const head = ["#", "Label", "Dur"], cells = {}, rows = [];
  scenario.inputs.forEach((n, k) => { head.push(n); if (after.has(k)) head.push(after.get(k).label); });
  scenario.steps.forEach((st, i) => {
    for (const n of scenario.inputs) if (Object.hasOwn(st.values ?? {}, n)) cells[n] = st.values[n];
    const row = [String(i), st.label ?? "", String(st.duration)];
    scenario.inputs.forEach((n, k) => { row.push(cells[n] ?? "0"); if (after.has(k)) row.push(showWord(wordText(after.get(k).bits.map((b) => cells[b] ?? "0")))); });
    rows.push(row);
  });
  return { head, rows };
}

const texCell = (s) => String(s).replace(/[\\{}&%$#_~^]/g, (c) => ({ "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" })[c] ?? `\\${c}`);
/** A Markdown table cell that shows its text as typed: no emphasis, code, link, strike-through or HTML. */
const mdCell = (s) => String(s).replace(/\r?\n/g, " ").replace(/[\\|*_`[\]<>~]/g, (c) => `\\${c}`);

export function gridLatex({ head, rows }) {
  const line = (r) => `${r.map(texCell).join(" & ")} \\\\`;
  return `\\begin{tabular}{${"l".repeat(head.length)}}\n\\hline\n${line(head)}\n\\hline\n${rows.map(line).join("\n")}\n\\hline\n\\end{tabular}\n`;
}
export function gridMarkdown({ head, rows }) {
  const line = (r) => `| ${r.map(mdCell).join(" | ")} |`;
  return [line(head), line(head.map(() => "---")), ...rows.map(line)].join("\n") + "\n";
}
export function gridSvg({ head, rows }, label = "Stimulus grid", paint = THEME_PAINT) {
  const widths = head.map((h, c) => Math.ceil(Math.max(h.length, ...rows.map((r) => r[c].length), 1) * CHAR + PAD * 2));
  const xs = widths.reduce((a, w) => [...a, a[a.length - 1] + w], [0]), RH = 20;
  const all = [head, ...rows], w = xs[xs.length - 1], h = all.length * RH;
  const cell = (r, c, i) => `<rect x="${xs[c]}" y="${i * RH}" width="${widths[c]}" height="${RH}" fill="none" stroke="${paint.ink}" stroke-width="0.5"/>` +
    `<text x="${xs[c] + widths[c] / 2}" y="${i * RH + 14}" text-anchor="middle"${i === 0 ? ' font-weight="bold"' : ""}>${xml(r[c])}</text>`;
  const body = all.flatMap((r, i) => r.map((_, c) => cell(r, c, i))).join("");
  return frame(w, h, label, all.map((r) => r.join(" | ")).join("\n"), `<g ${MONO} font-size="${FONT}" fill="${paint.ink}">${body}</g>`, paint);
}

export const gridFormats = (get, raster = defaultRaster, paint = NO_PAINT) => make({
  latex: (s) => gridLatex(gridTable(s.scenario)), markdown: (s) => gridMarkdown(gridTable(s.scenario)),
  svg: (s) => gridSvg(gridTable(s.scenario), s.label, paint()),
}, () => { const s = get(); return s?.scenario ? s : needed(null); }, raster);

/** The log source for the controls: every line of the run, whatever the playhead has reached (Blake, EX1C). */
export const wholeRun = (lines, label) => ({ lines, label });

const WAVE_W = 800, LABEL_MIN = 110, LABEL_CHAR = 6.6;   // 11 px label text: about 0.6 em a character
/** The label column an export needs so the longest signal name is not cut off (the live view keeps 110 px). */
export const waveLabelWidth = (lanes) => Math.max(LABEL_MIN, Math.ceil(Math.max(0, ...lanes.map((l) => String(l.label).length)) * LABEL_CHAR) + 12);

/** The waveform view (WAVE2): SVG and PNG in the figure tokens' colours, the whole signal list as shown, the cursor
 *  included; LaTeX and Markdown as image references that name the PNG the Export menu saves. */
export const waveFormats = (get, raster = defaultRaster, paint = NO_PAINT) => {
  const png = (s) => outputFileName(s.file ?? s.label, "png");
  return make({
    svg: (s) => {
      const labelWidth = waveLabelWidth(s.lanes);
      return waveSvg(s.lanes, s.view, { cursor: s.cursor, width: WAVE_W - LABEL_MIN + labelWidth, labelWidth, paint: paint(), title: s.label });
    },
    latex: (s) => `\\includegraphics{${png(s).replace(/\.png$/, "")}}\n`,
    markdown: (s) => `![${String(s.label).replace(/[\\[\]]/g, (c) => `\\${c}`)}](${png(s)})\n`,
  }, () => { const s = get(); return s?.lanes?.length ? s : needed(null); }, raster);
};
