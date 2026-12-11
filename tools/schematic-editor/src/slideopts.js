// The timing options a slide's timing region draws with (M2.3 SP2): shared by the Schematic Editor's app.js (live diagram) and
// the Figure Editor's slidePart (text only). DOM-free. `sizes` is the timing module's { parseEdge, textSizeOf, signalNameSizeOf,
// arrowLabelSizeOf, lineWidthOf }, passed in because this tool does not import the timing tool.

/** Every name a WaveDrom source shows: signal names and edge labels. */
export function timingNames(source, parseEdge) {
  const names = new Set(), collect = (items) => {
    for (const item of items ?? []) {
      if (Array.isArray(item)) collect(typeof item[0] === "string" ? item.slice(1) : item);
      else if (typeof item?.name === "string" && item.name) names.add(item.name);
    }
  };
  collect(source.signal);
  for (const raw of source.edge ?? []) {
    const label = parseEdge(raw)?.label;
    if (label) names.add(label);
  }
  return [...names];
}

/**
 * The options of slideSvg's `timing` for a diagram. `pk` the export pack, `typesetOf(name)` the typeset result of a name (or
 * undefined), `step` the frame whose step is marked (0 or less: none), `marker` false for no marker, `colour` true for net colours.
 */
export function slideTiming({ source, pk, sizes, typesetOf, step = -1, marker = true, colour = false }) {
  const r = pk.theme.roles, lc = (l) => pk.levelColour(l) ?? r.ink;
  const nameTypeset = new Map(timingNames(source, sizes.parseEdge).map((n) => [n, typesetOf(n)]).filter(([, t]) => t));
  return {
    source, ink: r.ink, accent: r.accent, paper: r.background,
    dataFills: [lc("1"), lc("0"), r.accent, lc("X"), lc("Z"), r.muted ?? r.ink, r.ink],
    levelFills: { unknown: r.unknown, floating: r.floating },
    signalLineColour: source.config?.signalLineColour ?? r.ink,
    marker: marker && step > 0 ? step - 1 : null,
    levelColour: colour ? (l) => pk.levelColour(l) ?? null : null,
    fontSize: sizes.textSizeOf(source),
    signalNameSize: sizes.signalNameSizeOf(source),
    arrowLabelSize: sizes.arrowLabelSizeOf(source),
    lineWidth: sizes.lineWidthOf(source),
    showNames: source.config?.showNames !== false,
    nameTypeset, edgeLabelTypeset: nameTypeset,
  };
}
