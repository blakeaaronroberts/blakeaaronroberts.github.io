---
id: skills/slides/figure-blocks
kind: skill
owner: builder-slides
covers:
  - tools/slides/src/figures.js
  - tools/slides/src/layout.js
  - tools/slides/src/insert.js
  - tools/slides/src/edit.js
  - tools/shared/src/figure-ref.js
  - tools/shared/src/slide-layout.js
needs: [skills/slides/marp, skills/checks]
verified: 229276cf
---

# Slide figure blocks and layouts

**What it is.** A `figure` block (source, show, frame) draws a part of a circuit or example with the Workbench's own code; `layout: <id>` places blocks in regions. Slides carry sources, not redrawn pictures.

**Architecture.** `figure-ref.js` the block grammar (shared). `slide-layout.js` the 73 layouts, region geometry in 0.5 cm modules. `figures.js` draws through the Figure Editor's `parts.figures`. `layout.js` region boxes and overflow report. `insert.js` caret edits as `{ from, to, insert }`. `edit.js` the Edit figure drawer (storage prefix `slides/edit/`).

**Rules and gotchas.**
- `show`: `circuit`, `timing` (needs a WaveDrom file of the same name), `truth`, `kmap <output>`. `slide` draws the circuit's own slide (`figures.slidePart`, SP2): its regions at the frame, timing from the same-name WaveDrom file.
- A figure goes to the first free region of its kind, so block order follows region order; never shrunk, overflow is reported.
- Inserts never land inside a fence or front matter.
- Not done: dividers, per-slide band heights, two text regions fed separately.
- Captions: `Fig. n. <view>, <source>.`

**Tests.** `quarto run tools/slides/test/run.js`; `quarto run tools/shared/test/run.js` (`figure-ref`, `slide-layout`)
