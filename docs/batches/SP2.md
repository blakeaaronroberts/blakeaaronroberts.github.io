---
title: "Batch SP2"
doc-type: batch
repo: blakeaaronroberts.github.io
---

Goal: Slides draws `show: slide` figure refs (the M2.3 "Not done" item). Branch `sp2`.

- `tools/schematic-editor/src/slideopts.js` (DOM-free, new): `timingNames`, `slideTiming`: the timing options of a slide's timing region, extracted from `app.js` (`timingFor`, `slideNow`), which now call it. Exported from the Schematic Editor's `index.js`. No behaviour change in the page.
- `tools/figure-editor/src/figures.js`: `slidePart(options)` returns the circuit's own slide (`annotations["schematic-editor"].slide`, else the default) as cm SVG: schematic regions at the frame, timing from WaveDrom text, truth and K-maps from the slide's output choices. `drawPart("slide", ...)` returns `{ svg }`. Unreadable WaveDrom text throws (Slides shows it as an error).
- `tools/slides/src/figures.js`: the "cannot be drawn in Slides yet" message is gone; `slide` goes through `drawPart` and gets the WaveDrom text. Missing source and frame-out-of-range messages unchanged.
- Tests: figure-editor `figures.test.js` (3 added: default slide, saved slide with truth region, frames and errors), slides `figures.test.js` (slide at frames -1 and 0 draw; unit cm; no source; frame range; timing fills when attached). Figure-editor 134, schematic-editor 542, slides 93, shared 311, timing 177 pass; privacy scan clean.
- Card `skills/slides/figure-blocks` updated. README stub: figure-editor.
- Not done: no browser run (Haiku render check). Slide regions of kind text are empty. The Slides deck export (M2.7) still writes no `show: slide`; it could now.
- Unapproved UI strings: none new (one removed).
