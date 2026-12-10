# Shared editor core

Parts any editor can use. Imports nothing outside `tools/shared/`. Draft.

- `typeset.js`: TeX from label text (`texOf`), MathJax SVG to outlined path nodes (`parseTypeset`), the pinned MathJax
  loader (`loadMathJax`, browser only), `typesetAll(needed, cache)`, and `createTypesetQueue({ needed, cache, redraw })`
  (one run at a time, reruns if asked again). Moved from the Schematic Editor (EC1.1); its `labels.js` and `mathjax.js`
  re-export.
- `xml.js`: small XML reader and writer (`parseXml`, `attr`, `writeXml`, `walk`). No DOM.
- `camera.js`: `createCamera(svg, {onApply, scale, margin})` gives `cam` (centre, units per pixel), `applyCamera`, `toWorld(evt)`,
  `zoomAt(factor, evt)` (clamped 0.004 to 1), `panBy`, `fit(box, {cover})` (the cover element, such as a flyout, is passed in),
  `isFitted`, `refit`; `WHEEL_FACTOR` (1.15). World units are the tool's. Moved from the Schematic Editor `view.js` (EC1.3).

Run: `quarto run tools/shared/test/run.js` (`typeset.test.js`, `camera.test.js`).
