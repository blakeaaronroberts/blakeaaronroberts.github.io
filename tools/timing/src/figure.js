// A WaveDrom text as a standalone SVG, with no page: what the Timing Diagram's SVG export gives when it is docked in the
// Workbench (light figure roles, natural size, the extra features on). DOM-free. app.js keeps its own copy of this drawing for
// the screen (roles from CSS, size from its window); the Figure Editor's figures test compares the two.

import { parseSource } from "./wave.js";
import { drawTiming, naturalSize } from "./draw.js";
import { framesIn } from "./nodes.js";
import { arrowHeadColourOf, arrowHeadSizeOf, arrowLabelSizeOf, dataColoursOf, edgeLineColourOf, edgeLineWidthOf, edgeStylesFor, edgesOf, fromWaveDrom, lineWidthOf, resetTimingLook, showNamesOf, signalLineColourOf, signalNameSizeOf, textSizeOf, toWaveDrom } from "./model.js";

/** The names a diagram draws as labels: its signals' names and its arrows' labels. */
export function labelsOf(source) {
  const r = parseSource(source);
  if (!r.ok) return [];
  const value = resetTimingLook(fromWaveDrom(r.value));
  return [...new Set([...value.signal.map((s) => s?.name), ...edgesOf(value).map((e) => e.label)].filter(Boolean))];
}

/**
 * `source`: WaveDrom text. `roles`: the figure roles as the page's --fig-* properties give them (ink, accent, background, and
 * the data colours high, flow, highlight, shade, muted, rule, unknown, floating); one left out gets the drawing's default.
 * `typesets`: label -> typeset result. `circuit`: the circuit's text, whose frames the step marker follows (drawn only for a
 * step that is one of them); `step`: the step to mark. Returns the SVG text as the export saves it, or null if unreadable.
 */
export function timingSvg({ source, roles = {}, typesets = new Map(), circuit = null, step = -1 }) {
  const r = parseSource(source);
  if (!r.ok) return null;
  const value = resetTimingLook(fromWaveDrom(r.value));
  const frames = circuit ? framesIn(circuit).length : 0;
  const wave = toWaveDrom(value);
  const common = { nameTypeset: typesets, edgeLabelTypeset: typesets, showNames: showNamesOf(value), fontSize: textSizeOf(value), signalNameSize: signalNameSizeOf(value), arrowLabelSize: arrowLabelSizeOf(value), fitText: true };
  const natural = naturalSize(wave, Number(value.config?.hscale) || 1, common);
  const ink = roles.ink, accent = roles.accent;
  const { svg } = drawTiming(wave, {
    width: natural.w, height: natural.h, ink, accent,
    dataFills: dataColoursOf(value, [roles.high, roles.flow, roles.accent, roles.highlight, roles.shade, roles.muted, roles.rule]),
    paper: roles.background, marker: step >= 0 && step < frames ? step : null,
    centerTransitions: true, ...common, lineWidth: lineWidthOf(value), signalLineColour: signalLineColourOf(value, ink),
    levelFills: { unknown: roles.unknown, floating: roles.floating },
    edgeStyles: edgeStylesFor(value, accent),
    edgeLineWidth: edgeLineWidthOf(value), edgeLineColour: edgeLineColourOf(value, ink),
    arrowHeadSize: arrowHeadSizeOf(value), arrowHeadMax: 32, arrowHeadColour: arrowHeadColourOf(value, ink),
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`;
}
