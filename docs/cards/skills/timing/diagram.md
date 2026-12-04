---
id: skills/timing/diagram
kind: skill
owner: builder-editor
covers:
  - tools/timing/README.md
  - tools/timing/src
  - tools/timing/test
  - tools/timing-diagram/index.qmd
needs: [skills/checks]
verified: 3179310
---

# Timing Diagram

**What it is.** A timing diagram held as WaveDrom-format data, with a step editor and its own SVG drawing. One copy of the code serves the page `tools/timing-diagram/` and the section docked in the Figure Editor and Workbench.

**Architecture.** `src/model.js` the data and every edit; `wave.js` parse and tidy source (read as data, never evaluated); `draw.js` `drawTiming`; `fit.js` re-spaces to the window; `nodes.js` signals from a circuit's labels; `steplevels.js` levels from Frame 0; `hit.js`, `commands.js`, `canvas.js` the drawn-diagram editor; `index.js` `mount` (format `wavedrom`; `embedded: true` is the compact layout).

**Rules and gotchas.**
- Imports the Schematic Editor only through its `src/index.js`. The page also loads its `editor.css`.
- Saved under `timing-diagram/*`, shared by the page and the section.
- Undo is `tools/shared/src/history.js`: one step per gesture, a load clears it. The overlay is never in the SVG.
- Text keeps its size and lines their weight when the window changes.

**Tests.** `quarto run tools/timing/test/run.js`
