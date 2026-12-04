// Export file names (NB1, Blake's note): every export names what it holds after the figure id, so the files sort
// together and a slide is never mistaken for its schematic: <id>_schematic.svg, <id>_slide.png, <id>_timing_03.svg.
// `kind` is one of schematic, slide, timing, truth_table, frames_slide; `part` (a frame number, a region id) comes last.
// No DOM.

/** "half_adder", "slide", "png", "region_a" -> "half_adder_slide_region_a.png". */
export function exportName(id, kind, ext, part = "") {
  return `${id}_${kind}${part ? `_${part}` : ""}.${ext}`;
}
