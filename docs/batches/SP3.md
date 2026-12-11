---
title: "Batch SP3"
doc-type: batch
repo: blakeaaronroberts.github.io
---

Goal: the Schematic Editor's deck export writes `show: slide` for custom layouts. Branch `sp3`.

- `tools/schematic-editor/src/slidedeck.js`: a custom layout gives one `show: slide` block per slide (with `frame` per frame slide), no `_layout` comment, no region blocks, no note. The "regions moved by hand" note is gone.
- Test: `slidedeck.test.js` custom-layout test rewritten (ref, no comment, no note, one ref per frame).
- Card `skills/slides/deck-export` and `tools/slides/README.md` (two stale lines) updated.
- Tests: schematic-editor 542, slides 93, shared 311 pass; privacy scan clean.
- Not done: no browser run. The export relies on the serialized circuit carrying the slide in `annotations["schematic-editor"].slide`; not checked in app.js.
