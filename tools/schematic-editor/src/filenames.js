// Export file names (NB1, Blake's note): every export names what it holds after the figure id, so the files sort
// together and a slide is never mistaken for its schematic: <id>_schematic.svg, <id>_slide.png, <id>_timing_03.svg.
// `kind` is one of schematic, slide, timing, truth_table, frames_slide; `part` (a frame number, a region id) comes last.
// No DOM. SHELL1.5: the function lives in the shared shell helpers (the core tools name files the same way).
export { exportName } from "../../shared/src/editor/shell/export-helpers.js";
